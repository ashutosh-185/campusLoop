import crypto from 'node:crypto';
import type { IncomingMessage, Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { getDb } from '../config/database.ts';
import { verifyAuthToken } from './authService.ts';
import type { ChatMessage, ListingRequest, RequestStatus } from '../../src/types/index.ts';
import {
  canAccessRequestChat,
  canSendRequestChatMessage,
  validateChatMessage,
} from '../../src/utils/marketplaceLogic.ts';

interface AuthedSocket extends WebSocket {
  userId?: string;
  userName?: string;
  joinedRooms?: Set<string>;
}

interface DbRequestAuthRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: RequestStatus;
}

const rooms = new Map<string, Set<AuthedSocket>>();
const userSockets = new Map<string, Set<AuthedSocket>>();

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function extractWsToken(req: IncomingMessage): string | null {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.campusloop_token) {
    return cookies.campusloop_token;
  }
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      const token = parsed.searchParams.get('token');
      if (token) return token;
    } catch {
      return null;
    }
  }
  return null;
}

function sendJson(socket: WebSocket, payload: unknown): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

export function fetchMessagesForRequest(requestId: string): ChatMessage[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        m.id,
        m.request_id,
        m.sender_id,
        p.full_name AS sender_name,
        m.body,
        m.created_at
      FROM messages m
      JOIN profiles p ON p.id = m.sender_id
      WHERE m.request_id = ?
      ORDER BY m.created_at ASC, m.rowid ASC`,
    )
    .all(requestId) as unknown as ChatMessage[];
  return rows;
}

function getAuthorizedRequest(requestId: string, userId: string): DbRequestAuthRow | null {
  const db = getDb();
  const row = db
    .prepare('SELECT id, sender_id, receiver_id, status FROM requests WHERE id = ?')
    .get(requestId) as DbRequestAuthRow | undefined;
  if (!row) return null;
  if (row.sender_id !== userId && row.receiver_id !== userId) {
    return null;
  }
  return row;
}

function joinRoom(socket: AuthedSocket, requestId: string): void {
  let set = rooms.get(requestId);
  if (!set) {
    set = new Set();
    rooms.set(requestId, set);
  }
  set.add(socket);
  socket.joinedRooms?.add(requestId);
}

function leaveRoom(socket: AuthedSocket, requestId: string): void {
  const set = rooms.get(requestId);
  if (set) {
    set.delete(socket);
    if (set.size === 0) {
      rooms.delete(requestId);
    }
  }
  socket.joinedRooms?.delete(requestId);
}

export function broadcastMessageCreated(
  requestId: string,
  message: ChatMessage,
  participantIds: string[],
  clientMsgId?: string,
): void {
  const targets = new Set<AuthedSocket>();
  const roomSet = rooms.get(requestId);
  if (roomSet) {
    for (const sock of roomSet) targets.add(sock);
  }
  for (const uid of participantIds) {
    const uSet = userSockets.get(uid);
    if (uSet) {
      for (const sock of uSet) targets.add(sock);
    }
  }

  const payload = {
    type: 'message:created',
    requestId,
    clientMsgId,
    message,
  };
  for (const sock of targets) {
    sendJson(sock, payload);
  }
}

export function broadcastRequestUpdated(request: ListingRequest): void {
  const targets = new Set<AuthedSocket>();
  for (const uid of [request.sender_id, request.receiver_id]) {
    const uSet = userSockets.get(uid);
    if (uSet) {
      for (const sock of uSet) targets.add(sock);
    }
  }
  const payload = {
    type: 'request:updated',
    request,
  };
  for (const sock of targets) {
    sendJson(sock, payload);
  }
}

export function initChatWebSocket(httpServer: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/chat' });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const socket = ws as AuthedSocket;
    const token = extractWsToken(req);
    const payload = token ? verifyAuthToken(token) : null;

    if (!payload) {
      socket.close(4001, 'Authentication required');
      return;
    }

    const db = getDb();
    const profile = db
      .prepare('SELECT id, full_name, is_suspended FROM profiles WHERE id = ?')
      .get(payload.sub) as { id: string; full_name: string; is_suspended: number } | undefined;

    if (!profile || profile.is_suspended) {
      socket.close(4003, 'Account unavailable');
      return;
    }

    socket.userId = profile.id;
    socket.userName = profile.full_name;
    socket.joinedRooms = new Set();

    let uSet = userSockets.get(profile.id);
    if (!uSet) {
      uSet = new Set();
      userSockets.set(profile.id, uSet);
    }
    uSet.add(socket);

    socket.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        sendJson(socket, { type: 'error', error: 'Invalid JSON payload.' });
        return;
      }

      const type = String(data.type || '');
      const requestId = String(data.requestId || '').trim();
      const userId = socket.userId;
      if (!userId || !requestId) return;

      if (type === 'join') {
        const authReq = getAuthorizedRequest(requestId, userId);
        if (!authReq) {
          sendJson(socket, {
            type: 'error',
            requestId,
            error: 'Request not found or access denied.',
          });
          return;
        }
        if (!canAccessRequestChat(authReq.status)) {
          sendJson(socket, {
            type: 'error',
            requestId,
            error: 'Chat unlocks once the seller accepts this request.',
          });
          return;
        }

        joinRoom(socket, requestId);
        const messages = fetchMessagesForRequest(requestId);
        sendJson(socket, {
          type: 'chat:init',
          requestId,
          status: authReq.status,
          messages,
        });
        return;
      }

      if (type === 'leave') {
        leaveRoom(socket, requestId);
        return;
      }

      if (type === 'typing') {
        const roomSet = rooms.get(requestId);
        if (!roomSet || !socket.joinedRooms?.has(requestId)) return;
        const isTyping = Boolean(data.isTyping);
        for (const peer of roomSet) {
          if (peer !== socket) {
            sendJson(peer, {
              type: 'chat:typing',
              requestId,
              userId,
              userName: socket.userName || 'Student',
              isTyping,
            });
          }
        }
        return;
      }

      if (type === 'message:send') {
        const authReq = getAuthorizedRequest(requestId, userId);
        if (!authReq) {
          sendJson(socket, {
            type: 'error',
            requestId,
            error: 'Request not found or access denied.',
          });
          return;
        }
        if (!canSendRequestChatMessage(authReq.status)) {
          sendJson(socket, {
            type: 'error',
            requestId,
            error:
              authReq.status === 'completed'
                ? 'This deal is completed and the chat is archived.'
                : 'Chat is only active after the seller accepts the request.',
          });
          return;
        }

        const validation = validateChatMessage(String(data.body || ''));
        if (!validation.valid) {
          sendJson(socket, {
            type: 'error',
            requestId,
            error: validation.error || 'Invalid message.',
          });
          return;
        }

        const messageId = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        db.prepare(
          'INSERT INTO messages (id, request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
        ).run(messageId, requestId, userId, validation.cleaned, createdAt);

        const message: ChatMessage = {
          id: messageId,
          request_id: requestId,
          sender_id: userId,
          sender_name: socket.userName || 'Student',
          body: validation.cleaned,
          created_at: createdAt,
        };

        const clientMsgId =
          typeof data.clientMsgId === 'string' ? data.clientMsgId : undefined;
        broadcastMessageCreated(
          requestId,
          message,
          [authReq.sender_id, authReq.receiver_id],
          clientMsgId,
        );
      }
    });

    socket.on('close', () => {
      if (socket.joinedRooms) {
        for (const roomId of [...socket.joinedRooms]) {
          leaveRoom(socket, roomId);
        }
      }
      if (socket.userId) {
        const set = userSockets.get(socket.userId);
        if (set) {
          set.delete(socket);
          if (set.size === 0) {
            userSockets.delete(socket.userId);
          }
        }
      }
    });
  });

  return wss;
}
