import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  AdminStats,
  BarterMatchResult,
  ChatMessage,
  Listing,
  ListingCategory,
  ListingCondition,
  ListingReport,
  ListingRequest,
  ListingStatus,
  ListingType,
  PublicSellerInfo,
  ReportStatus,
  RequestStatus,
  RequestType,
  StudyYear,
  UserProfile,
} from '../types/index';
import {
  findSmartBarterMatches,
  LISTING_CATEGORIES,
  LISTING_CONDITIONS,
  LISTING_TYPES,
  STUDY_YEARS,
  validateChatMessage,
  validateListingInput,
} from '../utils/marketplaceLogic';

const DEMO_SAMPLE_ITEMS: Array<{
  slug: string;
  title: string;
  description: string;
  category: ListingCategory;
  price: number;
  original_price: number;
  condition: ListingCondition;
  exchange_preferences: string;
  image_urls: string[];
}> = [
  {
    slug: 'demo-casio-fx991ex',
    title: 'Casio FX-991EX ClassWiz Scientific Calculator',
    description:
      'Used for two semesters in Electronics labs. Includes original hard slide-on cover, crisp high-res natural textbook display, and fresh solar/battery backup. Allowed in all university semester exams.',
    category: 'Calculators & Electronics',
    price: 850,
    original_price: 1450,
    condition: 'Like New',
    exchange_preferences: 'Open to swapping for Arduino starter kit or 4th-year embedded systems books',
    image_urls: ['/src/assets/images/product_calculator_1794645501155.jpg'],
  },
  {
    slug: 'demo-drawing-kit-labcoat',
    title: 'Precision Engineering Drawing Kit & White Lab Coat (Size M)',
    description:
      'Complete first-year Mechanical & Civil workshop bundle: velvet-lined brass drafting compass set, divider, scale, plus freshly laundered cotton lab coat with zero stains.',
    category: 'Lab & Drawing Kits',
    price: 600,
    original_price: 1300,
    condition: 'Like New',
    exchange_preferences: 'Pickup near Mechanical Engineering Block',
    image_urls: ['/src/assets/images/product_labcoat_kit_1794645501919.jpg'],
  },
  {
    slug: 'demo-cormen-textbooks',
    title: 'Cormen Algorithms + Digital Systems Textbook Bundle (3 Books)',
    description:
      'Clean hardcover copies of Introduction to Algorithms, Digital Systems Engineering, and Electrical Engineering Principles. Minimal pencil highlights, tight bindings.',
    category: 'Textbooks & Notes',
    price: 1100,
    original_price: 2800,
    condition: 'Good',
    exchange_preferences: 'Pickup near Central Library Steps',
    image_urls: ['/src/assets/images/product_textbooks_1794645499572.jpg'],
  },
  {
    slug: 'demo-hybrid-bicycle',
    title: 'Campus Commuter Hybrid Bicycle (7-Speed Matte Teal)',
    description:
      'Lightweight aluminum frame commuter bicycle ideal for riding between Hostel Block C and the Academic Complex. Recently serviced brakes, rear rack, and combo U-lock included.',
    category: 'Bicycles & Mobility',
    price: 4200,
    original_price: 11500,
    condition: 'Good',
    exchange_preferences: 'Available for inspection near Hostel Block C cycle stand',
    image_urls: ['/src/assets/images/product_bicycle_1794645502025.jpg'],
  },
  {
    slug: 'demo-led-study-lamp',
    title: 'Articulated Matte Navy LED Hostel Study Lamp',
    description:
      'Three-stage warm-to-daylight eye-care LED desk lamp with aluminum arm. Great for late-night exam prep without disturbing roommates.',
    category: 'Hostel & Study Gear',
    price: 520,
    original_price: 1100,
    condition: 'Like New',
    exchange_preferences: 'Pickup at Hostel Block A reception',
    image_urls: ['/src/assets/images/product_desk_lamp_1794645500799.jpg'],
  },
  {
    slug: 'demo-physics-calculus-pack',
    title: '1st Year Engineering Physics & Calculus Reference Pack',
    description:
      'Clean Stewart Calculus study guide, laminated formula sheets, and Engineering Mechanics solved question bank for incoming first-year students.',
    category: 'Textbooks & Notes',
    price: 250,
    original_price: 950,
    condition: 'Good',
    exchange_preferences: 'Pickup near Library Gate',
    image_urls: ['/src/assets/images/hero_campus_essentials_1794645500107.jpg'],
  },
];

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: unknown }).toDate === 'function') {
    return ((val as { toDate: () => Date }).toDate()).toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

function clampStr(value: unknown, max: number, fallback = ''): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, max);
}

function ensureMinLen(value: string, min: number, fallback: string, max: number): string {
  const clean = value.trim().slice(0, max);
  return clean.length >= min ? clean : fallback.slice(0, max);
}

function normalizeStudyYear(raw: unknown): StudyYear {
  return (STUDY_YEARS as readonly string[]).includes(String(raw))
    ? (String(raw) as StudyYear)
    : '1st Year';
}

function normalizeCategory(raw: unknown): ListingCategory {
  return LISTING_CATEGORIES.includes(raw as ListingCategory)
    ? (raw as ListingCategory)
    : 'Textbooks & Notes';
}

function normalizeCondition(raw: unknown): ListingCondition {
  return LISTING_CONDITIONS.includes(raw as ListingCondition)
    ? (raw as ListingCondition)
    : 'Good';
}

function normalizeListingType(raw: unknown): ListingType {
  return LISTING_TYPES.includes(raw as ListingType) ? (raw as ListingType) : 'Sell';
}

function buildPublicSeller(profile: Pick<UserProfile, 'id' | 'full_name' | 'college_name' | 'department' | 'study_year'>): PublicSellerInfo {
  return {
    id: profile.id,
    full_name: ensureMinLen(profile.full_name, 2, 'Campus Student', 80),
    college_name: ensureMinLen(profile.college_name, 2, 'National Institute of Engineering', 140),
    department: ensureMinLen(profile.department, 2, 'General Engineering', 100),
    study_year: normalizeStudyYear(profile.study_year),
  };
}

function mapUserDoc(id: string, data: Record<string, unknown>): UserProfile {
  return {
    id,
    full_name: clampStr(data.full_name, 80, 'Campus Student'),
    email: clampStr(data.email, 160),
    college_name: clampStr(data.college_name, 140, 'National Institute of Engineering'),
    department: clampStr(data.department, 100, 'General Engineering'),
    study_year: normalizeStudyYear(data.study_year),
    role: data.role === 'admin' ? 'admin' : 'student',
    is_suspended: Boolean(data.is_suspended),
    created_at: toIsoString(data.created_at),
  };
}

function mapListingDoc(id: string, data: Record<string, unknown>, favSet?: Set<string>): Listing {
  const sellerObj = (data.seller && typeof data.seller === 'object'
    ? data.seller
    : {}) as Record<string, unknown>;
  const sellerId = clampStr(data.seller_id, 128);
  return {
    id,
    seller_id: sellerId,
    title: clampStr(data.title, 120),
    description: clampStr(data.description, 2000),
    category: normalizeCategory(data.category),
    price: Number(data.price ?? 0),
    original_price:
      data.original_price !== null && data.original_price !== undefined
        ? Number(data.original_price)
        : null,
    condition: normalizeCondition(data.condition),
    listing_type: normalizeListingType(data.listing_type),
    exchange_preferences: clampStr(data.exchange_preferences, 300),
    image_urls: Array.isArray(data.image_urls)
      ? data.image_urls.filter((u): u is string => typeof u === 'string' && u.length > 0).slice(0, 5)
      : [],
    status: (data.status as ListingStatus) || 'active',
    is_demo: Boolean(data.is_demo),
    created_at: toIsoString(data.created_at),
    is_favourited: favSet ? favSet.has(id) : false,
    seller: {
      id: clampStr(sellerObj.id, 128, sellerId),
      full_name: clampStr(sellerObj.full_name, 80, 'Campus Student'),
      college_name: clampStr(sellerObj.college_name, 140, 'Campus'),
      department: clampStr(sellerObj.department, 100, 'Student'),
      study_year: normalizeStudyYear(sellerObj.study_year),
    },
  };
}

function mapRequestDoc(id: string, data: Record<string, unknown>): ListingRequest {
  return {
    id,
    listing_id: clampStr(data.listing_id, 128),
    sender_id: clampStr(data.sender_id, 128),
    receiver_id: clampStr(data.receiver_id, 128),
    request_type: (data.request_type as RequestType) || 'purchase',
    offered_listing_id:
      typeof data.offered_listing_id === 'string' ? data.offered_listing_id : null,
    message: clampStr(data.message, 500),
    status: (data.status as RequestStatus) || 'pending',
    created_at: toIsoString(data.created_at),
    listing_title: clampStr(data.listing_title, 120),
    listing_price: Number(data.listing_price ?? 0),
    listing_image: clampStr(data.listing_image, 1000),
    listing_type: normalizeListingType(data.listing_type),
    offered_listing_title:
      typeof data.offered_listing_title === 'string' ? data.offered_listing_title : null,
    offered_listing_image:
      typeof data.offered_listing_image === 'string' ? data.offered_listing_image : null,
    sender_name: clampStr(data.sender_name, 80),
    sender_department: clampStr(data.sender_department, 100),
    sender_study_year: clampStr(data.sender_study_year, 40),
    receiver_name: clampStr(data.receiver_name, 80),
    receiver_department: clampStr(data.receiver_department, 100),
    message_count: Number(data.message_count ?? 0),
    last_message: typeof data.last_message === 'string' ? data.last_message : null,
    last_message_at: data.last_message_at ? toIsoString(data.last_message_at) : null,
  };
}

function mapMessageDoc(id: string, data: Record<string, unknown>): ChatMessage {
  return {
    id,
    request_id: clampStr(data.request_id, 128),
    sender_id: clampStr(data.sender_id, 128),
    sender_name: clampStr(data.sender_name, 80, 'Student'),
    body: clampStr(data.body, 1000),
    created_at: toIsoString(data.created_at),
  };
}

function mapReportDoc(id: string, data: Record<string, unknown>): ListingReport {
  return {
    id,
    reporter_id: clampStr(data.reporter_id, 128),
    listing_id: clampStr(data.listing_id, 128),
    reason: clampStr(data.reason, 120),
    description: clampStr(data.description, 1000),
    status: (data.status as ReportStatus) || 'open',
    created_at: toIsoString(data.created_at),
    listing_title: clampStr(data.listing_title, 120),
    listing_status: (data.listing_status as ListingStatus) || 'active',
    reporter_name: clampStr(data.reporter_name, 80),
    seller_name: clampStr(data.seller_name, 80),
  };
}

async function getCurrentUserProfileStrict(): Promise<UserProfile> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('Please sign in with Google to continue.');
  }
  const path = `users/${current.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', current.uid));
    if (!snap.exists()) {
      return await syncSignedInUserProfile(current);
    }
    return mapUserDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

async function getUserFavouriteIds(uid: string | undefined): Promise<Set<string>> {
  if (!uid) return new Set();
  const path = `users/${uid}/favourites`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return new Set(snap.docs.map((d) => d.id));
  } catch {
    return new Set();
  }
}

export async function syncSignedInUserProfile(
  fbUser: FirebaseUser,
  campusDefaults?: {
    full_name?: string;
    college_name?: string;
    department?: string;
    study_year?: string;
  },
): Promise<UserProfile> {
  const userPath = `users/${fbUser.uid}`;
  const userRef = doc(db, 'users', fbUser.uid);
  const publicRef = doc(db, 'publicProfiles', fbUser.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let isAdminAccount =
    fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    fbUser.emailVerified;

  if (!isAdminAccount) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
      if (adminSnap.exists()) isAdminAccount = true;
    } catch {
      // Non-admin user does not have an admin record
    }
  }

  if (existingSnap.exists()) {
    const mapped = mapUserDoc(existingSnap.id, existingSnap.data() as Record<string, unknown>);
    if (mapped.is_suspended) {
      throw new Error('Your account has been suspended by campus moderation.');
    }
    // Ensure public profile doc exists in sync
    try {
      const pubSnap = await getDoc(publicRef);
      if (!pubSnap.exists()) {
        await setDoc(publicRef, {
          ...buildPublicSeller(mapped),
          updated_at: serverTimestamp(),
        });
      }
    } catch {
      // ignore non-critical sync
    }
    return isAdminAccount ? { ...mapped, role: 'admin' } : mapped;
  }

  const email = clampStr(fbUser.email, 160);
  if (!email) {
    throw new Error('Google account email is required to create your profile.');
  }

  const fullName = ensureMinLen(
    campusDefaults?.full_name || fbUser.displayName || email.split('@')[0],
    2,
    'Campus Student',
    80,
  );
  const collegeName = ensureMinLen(
    campusDefaults?.college_name || 'National Institute of Engineering',
    2,
    'National Institute of Engineering',
    140,
  );
  const department = ensureMinLen(
    campusDefaults?.department || 'Computer Science & Engineering',
    2,
    'Computer Science & Engineering',
    100,
  );
  const studyYear = normalizeStudyYear(campusDefaults?.study_year || '1st Year');
  const role: 'student' | 'admin' = isAdminAccount ? 'admin' : 'student';

  try {
    const batch = writeBatch(db);
    batch.set(userRef, {
      id: fbUser.uid,
      full_name: fullName,
      email,
      college_name: collegeName,
      department,
      study_year: studyYear,
      role,
      is_suspended: false,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    batch.set(publicRef, {
      id: fbUser.uid,
      full_name: fullName,
      college_name: collegeName,
      department,
      study_year: studyYear,
      updated_at: serverTimestamp(),
    });
    if (isAdminAccount) {
      batch.set(doc(db, 'admins', fbUser.uid), {
        uid: fbUser.uid,
        email,
        created_at: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  return {
    id: fbUser.uid,
    full_name: fullName,
    email,
    college_name: collegeName,
    department,
    study_year: studyYear,
    role,
    is_suspended: false,
    created_at: new Date().toISOString(),
  };
}

export const api = {
  // Profile
  updateProfile: async (payload: {
    full_name: string;
    college_name: string;
    department: string;
    study_year: string;
  }): Promise<{ user: UserProfile }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Please sign in first.');

    const fullName = ensureMinLen(payload.full_name, 2, 'Campus Student', 80);
    const collegeName = ensureMinLen(payload.college_name, 2, 'National Institute of Engineering', 140);
    const department = ensureMinLen(payload.department, 2, 'General Engineering', 100);
    const studyYear = normalizeStudyYear(payload.study_year);

    const userPath = `users/${current.uid}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', current.uid), {
        full_name: fullName,
        college_name: collegeName,
        department,
        study_year: studyYear,
        updated_at: serverTimestamp(),
      });
      batch.set(
        doc(db, 'publicProfiles', current.uid),
        {
          id: current.uid,
          full_name: fullName,
          college_name: collegeName,
          department,
          study_year: studyYear,
          updated_at: serverTimestamp(),
        },
        { merge: true },
      );
      await batch.commit();

      const updated = await getCurrentUserProfileStrict();
      return { user: updated };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  },

  // Listings
  getListings: async (
    params: Record<string, string | number | undefined> = {},
  ): Promise<{ listings: Listing[] }> => {
    const {
      search = '',
      category = '',
      condition = '',
      listingType = '',
      minPrice = '',
      maxPrice = '',
      sort = 'newest',
      sellerId = '',
      status = 'active',
    } = params;

    const uid = auth.currentUser?.uid;
    const path = 'listings';
    try {
      let q;
      if (sellerId) {
        q = query(collection(db, path), where('seller_id', '==', String(sellerId)), limit(50));
      } else if (status === 'all') {
        q = query(collection(db, path), orderBy('created_at', 'desc'), limit(100));
      } else {
        const targetStatus = status && status !== 'All' ? String(status) : 'active';
        q = query(collection(db, path), where('status', '==', targetStatus), limit(60));
      }

      const [snap, favSet] = await Promise.all([getDocs(q), getUserFavouriteIds(uid)]);
      let items = snap.docs.map((d) =>
        mapListingDoc(d.id, d.data() as Record<string, unknown>, favSet),
      );

      // Filter secondary criteria in memory (zero custom composite index needed)
      if (sellerId && status && status !== 'all' && status !== 'All') {
        items = items.filter((l) => l.status === status);
      } else if (status === 'all') {
        items = items.filter((l) => l.status !== 'removed' || l.seller_id === uid);
      }

      if (search) {
        const term = String(search).trim().toLowerCase();
        items = items.filter(
          (l) =>
            l.title.toLowerCase().includes(term) ||
            l.description.toLowerCase().includes(term) ||
            l.category.toLowerCase().includes(term),
        );
      }

      if (category && category !== 'All') {
        items = items.filter((l) => l.category === category);
      }

      if (condition && condition !== 'All') {
        items = items.filter((l) => l.condition === condition);
      }

      if (listingType && listingType !== 'All') {
        items = items.filter((l) => l.listing_type === listingType);
      }

      if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        items = items.filter((l) => l.price >= Number(minPrice));
      }

      if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        items = items.filter((l) => l.price <= Number(maxPrice));
      }

      items.sort((a, b) => {
        if (sort === 'price_asc') return a.price - b.price || b.created_at.localeCompare(a.created_at);
        if (sort === 'price_desc') return b.price - a.price || b.created_at.localeCompare(a.created_at);
        return b.created_at.localeCompare(a.created_at);
      });

      return { listings: items };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  getListingById: async (
    id: string,
  ): Promise<{ listing: Listing; barterMatches: BarterMatchResult[] }> => {
    const path = `listings/${id}`;
    try {
      const [snap, favSet] = await Promise.all([
        getDoc(doc(db, 'listings', id)),
        getUserFavouriteIds(auth.currentUser?.uid),
      ]);

      if (!snap.exists()) {
        throw new Error('Listing not found.');
      }

      const listing = mapListingDoc(snap.id, snap.data() as Record<string, unknown>, favSet);

      let barterMatches: BarterMatchResult[] = [];
      try {
        const activeSnap = await getDocs(
          query(collection(db, 'listings'), where('status', '==', 'active'), limit(30)),
        );
        const candidates = activeSnap.docs
          .filter((d) => d.id !== id)
          .map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>));
        barterMatches = findSmartBarterMatches(listing, candidates, 3);
      } catch {
        barterMatches = [];
      }

      return { listing, barterMatches };
    } catch (err) {
      if (err instanceof Error && err.message === 'Listing not found.') {
        throw err;
      }
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  createListing: async (payload: Partial<Listing>): Promise<{ listing: Listing }> => {
    const profile = await getCurrentUserProfileStrict();
    const listingType = normalizeListingType(payload.listing_type);
    const normalizedPrice =
      listingType === 'Donate'
        ? 0
        : Math.min(500000, Math.max(0, Number(payload.price ?? 0)));

    const validation = validateListingInput({
      title: payload.title,
      description: payload.description,
      category: payload.category,
      price: normalizedPrice,
      condition: payload.condition,
      listing_type: listingType,
    });

    if (!validation.valid) {
      throw new Error(Object.values(validation.errors)[0]);
    }

    const cleanImages = Array.isArray(payload.image_urls)
      ? payload.image_urls
          .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
          .map((u) => u.trim().slice(0, 1000))
          .slice(0, 5)
      : [];

    const parsedOriginal =
      payload.original_price !== undefined &&
      payload.original_price !== null &&
      Number(payload.original_price) >= 0
        ? Math.min(1000000, Number(payload.original_price))
        : null;

    const newRef = doc(collection(db, 'listings'));
    const path = `listings/${newRef.id}`;
    const sellerSnapshot = buildPublicSeller(profile);

    const docData = {
      id: newRef.id,
      seller_id: profile.id,
      title: clampStr(payload.title, 120),
      description: clampStr(payload.description, 2000),
      category: normalizeCategory(payload.category),
      price: normalizedPrice,
      original_price: parsedOriginal,
      condition: normalizeCondition(payload.condition),
      listing_type: listingType,
      exchange_preferences: clampStr(payload.exchange_preferences, 300),
      image_urls: cleanImages,
      status: 'active' as ListingStatus,
      is_demo: false,
      seller: sellerSnapshot,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };

    try {
      await setDoc(newRef, docData);
      return {
        listing: {
          ...docData,
          created_at: new Date().toISOString(),
          is_favourited: false,
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updateListing: async (
    id: string,
    payload: Partial<Listing>,
  ): Promise<{ listing: Listing }> => {
    const profile = await getCurrentUserProfileStrict();
    const ref = doc(db, 'listings', id);
    const path = `listings/${id}`;

    try {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        throw new Error('Listing not found.');
      }
      const existing = mapListingDoc(
        existingSnap.id,
        existingSnap.data() as Record<string, unknown>,
      );

      const listingType = normalizeListingType(payload.listing_type ?? existing.listing_type);
      const rawPrice = payload.price !== undefined ? payload.price : existing.price;
      const normalizedPrice =
        listingType === 'Donate' ? 0 : Math.min(500000, Math.max(0, Number(rawPrice ?? 0)));

      const title = clampStr(payload.title ?? existing.title, 120);
      const description = clampStr(payload.description ?? existing.description, 2000);
      const category = normalizeCategory(payload.category ?? existing.category);
      const condition = normalizeCondition(payload.condition ?? existing.condition);

      const validation = validateListingInput({
        title,
        description,
        category,
        price: normalizedPrice,
        condition,
        listing_type: listingType,
      });

      if (!validation.valid) {
        throw new Error(Object.values(validation.errors)[0]);
      }

      const cleanImages = Array.isArray(payload.image_urls)
        ? payload.image_urls
            .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
            .map((u) => u.trim().slice(0, 1000))
            .slice(0, 5)
        : existing.image_urls;

      const parsedOriginal =
        payload.original_price !== undefined
          ? payload.original_price !== null && Number(payload.original_price) >= 0
            ? Math.min(1000000, Number(payload.original_price))
            : null
          : existing.original_price;

      const allowedStatuses: ListingStatus[] = ['active', 'sold', 'exchanged', 'rented'];
      const nextStatus: ListingStatus =
        payload.status &&
        (allowedStatuses.includes(payload.status) ||
          (profile.role === 'admin' && payload.status === 'removed'))
          ? payload.status
          : existing.status;

      const sellerSnapshot =
        profile.id === existing.seller_id
          ? buildPublicSeller(profile)
          : existing.seller || buildPublicSeller({
              id: existing.seller_id,
              full_name: 'Campus Student',
              college_name: 'National Institute of Engineering',
              department: 'General Engineering',
              study_year: '1st Year',
            });

      const updateFields = {
        title,
        description,
        category,
        price: normalizedPrice,
        original_price: parsedOriginal,
        condition,
        listing_type: listingType,
        exchange_preferences: clampStr(
          payload.exchange_preferences ?? existing.exchange_preferences,
          300,
        ),
        image_urls: cleanImages,
        status: nextStatus,
        seller: sellerSnapshot,
        updated_at: serverTimestamp(),
      };

      await updateDoc(ref, updateFields);

      return {
        listing: {
          ...existing,
          ...updateFields,
          created_at: existing.created_at,
        },
      };
    } catch (err) {
      if (err instanceof Error && !err.message.includes('permission') && !err.message.includes('Firestore')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  deleteListing: async (id: string): Promise<{ message: string }> => {
    const path = `listings/${id}`;
    try {
      await deleteDoc(doc(db, 'listings', id));
      return { message: 'Listing deleted successfully.' };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // Product photo upload to Express /api/upload verified by Firebase ID token
  uploadImages: async (files: File[]): Promise<{ urls: string[] }> => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Please sign in with Google before uploading product photos.');
    }
    const idToken = await current.getIdToken();
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: formData,
    });

    const data = (await res.json().catch(() => ({}))) as { urls?: unknown; error?: string };
    if (!res.ok) {
      throw new Error(data.error || `Image upload failed (${res.status}).`);
    }
    if (!Array.isArray(data.urls)) {
      throw new Error('Image upload did not return valid image URLs.');
    }
    return {
      urls: data.urls.filter((u): u is string => typeof u === 'string' && u.length > 0),
    };
  },

  // Guarded One-Time Sample Catalog Seeding (explicit user action only)
  hasSeededDemoListings: async (): Promise<boolean> => {
    if (!auth.currentUser) return true;
    try {
      const snap = await getDoc(doc(db, 'meta', 'demo_seed'));
      return snap.exists();
    } catch {
      return false;
    }
  },

  seedSampleListings: async (): Promise<{ seeded: boolean; count: number }> => {
    const profile = await getCurrentUserProfileStrict();
    const metaRef = doc(db, 'meta', 'demo_seed');
    const path = 'meta/demo_seed';

    try {
      const existingMeta = await getDoc(metaRef);
      if (existingMeta.exists()) {
        return { seeded: false, count: 0 };
      }

      const sellerSnapshot = buildPublicSeller(profile);
      const batch = writeBatch(db);

      for (const sample of DEMO_SAMPLE_ITEMS) {
        const listingRef = doc(collection(db, 'listings'));
        batch.set(listingRef, {
          id: listingRef.id,
          seller_id: profile.id,
          title: sample.title,
          description: sample.description,
          category: sample.category,
          price: sample.price,
          original_price: sample.original_price,
          condition: sample.condition,
          listing_type: 'Sell',
          exchange_preferences: sample.exchange_preferences,
          image_urls: sample.image_urls,
          status: 'active',
          is_demo: true,
          seller: sellerSnapshot,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }

      batch.set(metaRef, {
        seeded_by: profile.id,
        item_count: DEMO_SAMPLE_ITEMS.length,
        created_at: serverTimestamp(),
      });

      await batch.commit();
      return { seeded: true, count: DEMO_SAMPLE_ITEMS.length };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // Favourites (subcollection under /users/{uid}/favourites)
  getFavourites: async (): Promise<{ favourites: Listing[] }> => {
    const current = auth.currentUser;
    if (!current) return { favourites: [] };
    const favPath = `users/${current.uid}/favourites`;
    try {
      const favSnap = await getDocs(query(collection(db, favPath), limit(50)));
      const listingIds = favSnap.docs.map((d) => d.id);
      if (listingIds.length === 0) return { favourites: [] };

      const results: Listing[] = [];
      for (let i = 0; i < listingIds.length; i += 30) {
        const chunk = listingIds.slice(i, i + 30);
        const listSnap = await getDocs(
          query(collection(db, 'listings'), where(documentId(), 'in', chunk)),
        );
        for (const d of listSnap.docs) {
          const mapped = mapListingDoc(d.id, d.data() as Record<string, unknown>);
          if (mapped.status !== 'removed' || mapped.seller_id === current.uid) {
            results.push({ ...mapped, is_favourited: true });
          }
        }
      }
      return { favourites: results };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, favPath);
    }
  },

  addFavourite: async (listingId: string): Promise<{ message: string }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Please sign in to save favourites.');
    const path = `users/${current.uid}/favourites/${listingId}`;
    try {
      await setDoc(doc(db, 'users', current.uid, 'favourites', listingId), {
        listing_id: listingId,
        user_id: current.uid,
        created_at: serverTimestamp(),
      });
      return { message: 'Saved to favourites.' };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  removeFavourite: async (listingId: string): Promise<{ message: string }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Please sign in to manage favourites.');
    const path = `users/${current.uid}/favourites/${listingId}`;
    try {
      await deleteDoc(doc(db, 'users', current.uid, 'favourites', listingId));
      return { message: 'Removed from favourites.' };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // Requests & Real-Time Deal Chat
  getRequests: async (type?: RequestType): Promise<{ requests: ListingRequest[] }> => {
    const current = auth.currentUser;
    if (!current) return { requests: [] };
    const path = 'requests';
    try {
      const snap = await getDocs(
        query(collection(db, path), where('participants', 'array-contains', current.uid), limit(50)),
      );
      let items = snap.docs.map((d) => mapRequestDoc(d.id, d.data() as Record<string, unknown>));
      if (type) {
        items = items.filter((r) => r.request_type === type);
      }
      items.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return { requests: items };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  subscribeToUserRequests: (
    uid: string,
    onUpdate: (requests: ListingRequest[]) => void,
    onError?: (err: unknown) => void,
  ): Unsubscribe => {
    const path = 'requests';
    const q = query(collection(db, path), where('participants', 'array-contains', uid), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => mapRequestDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.created_at.localeCompare(a.created_at));
        onUpdate(items);
      },
      (err) => {
        if (onError) onError(err);
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
  },

  createRequest: async (payload: {
    listing_id: string;
    request_type: RequestType;
    offered_listing_id?: string | null;
    message?: string;
  }): Promise<{ request: ListingRequest }> => {
    const sender = await getCurrentUserProfileStrict();
    const listingSnap = await getDoc(doc(db, 'listings', payload.listing_id));
    if (!listingSnap.exists()) {
      throw new Error('Listing not found.');
    }
    const targetListing = mapListingDoc(
      listingSnap.id,
      listingSnap.data() as Record<string, unknown>,
    );

    if (targetListing.seller_id === sender.id) {
      throw new Error('You cannot send a request on your own listing.');
    }
    if (targetListing.status !== 'active') {
      throw new Error('This listing is no longer active.');
    }

    let offeredListing: Listing | null = null;
    if (payload.request_type === 'exchange') {
      if (!payload.offered_listing_id) {
        throw new Error('Select one of your active listings to propose an exchange.');
      }
      const offeredSnap = await getDoc(doc(db, 'listings', payload.offered_listing_id));
      if (!offeredSnap.exists()) {
        throw new Error('Offered exchange listing was not found.');
      }
      offeredListing = mapListingDoc(
        offeredSnap.id,
        offeredSnap.data() as Record<string, unknown>,
      );
      if (offeredListing.seller_id !== sender.id) {
        throw new Error('You can only offer your own listing in an exchange.');
      }
    }

    const reqRef = doc(collection(db, 'requests'));
    const path = `requests/${reqRef.id}`;
    const docData = {
      id: reqRef.id,
      listing_id: targetListing.id,
      sender_id: sender.id,
      receiver_id: targetListing.seller_id,
      participants: [sender.id, targetListing.seller_id],
      request_type: payload.request_type,
      offered_listing_id: offeredListing ? offeredListing.id : null,
      message: clampStr(payload.message, 500),
      status: 'pending' as RequestStatus,
      listing_title: clampStr(targetListing.title, 120, 'Campus Item'),
      listing_price: Number(targetListing.price ?? 0),
      listing_image: clampStr(targetListing.image_urls[0] || '', 1000),
      listing_type: targetListing.listing_type,
      offered_listing_title: offeredListing ? clampStr(offeredListing.title, 120) : null,
      offered_listing_image: offeredListing
        ? clampStr(offeredListing.image_urls[0] || '', 1000)
        : null,
      sender_name: clampStr(sender.full_name, 80, 'Buyer'),
      sender_department: clampStr(sender.department, 100),
      sender_study_year: clampStr(sender.study_year, 40),
      receiver_name: clampStr(targetListing.seller?.full_name || 'Seller', 80, 'Seller'),
      receiver_department: clampStr(targetListing.seller?.department || '', 100),
      message_count: 0,
      last_message: null,
      last_message_at: null,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };

    try {
      await setDoc(reqRef, docData);
      return {
        request: {
          ...docData,
          created_at: new Date().toISOString(),
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updateRequestStatus: async (
    id: string,
    status: RequestStatus,
  ): Promise<{ request: ListingRequest }> => {
    const profile = await getCurrentUserProfileStrict();
    const ref = doc(db, 'requests', id);
    const path = `requests/${id}`;
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        throw new Error('Request not found.');
      }
      const existing = mapRequestDoc(snap.id, snap.data() as Record<string, unknown>);

      if (existing.status === 'completed' || existing.status === 'rejected') {
        throw new Error('This request is already finalized.');
      }

      await updateDoc(ref, {
        status,
        updated_at: serverTimestamp(),
      });

      // If marked completed and current user owns the listing, mark listing status accordingly
      if (status === 'completed') {
        try {
          const listingSnap = await getDoc(doc(db, 'listings', existing.listing_id));
          if (listingSnap.exists()) {
            const listingData = listingSnap.data() as Record<string, unknown>;
            if (listingData.seller_id === profile.id || profile.role === 'admin') {
              const targetStatus: ListingStatus =
                existing.request_type === 'exchange'
                  ? 'exchanged'
                  : existing.request_type === 'rental'
                    ? 'rented'
                    : 'sold';
              await updateDoc(doc(db, 'listings', existing.listing_id), {
                status: targetStatus,
                updated_at: serverTimestamp(),
              });
            }
          }
        } catch {
          // Buyer marking deal completed doesn't mutate seller's listing directly if not owner
        }
      }

      return { request: { ...existing, status } };
    } catch (err) {
      if (err instanceof Error && !err.message.includes('permission') && !err.message.includes('Firestore')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  getRequestMessages: async (
    requestId: string,
  ): Promise<{ messages: ChatMessage[]; requestStatus: RequestStatus }> => {
    const path = `requests/${requestId}/messages`;
    try {
      const [reqSnap, msgSnap] = await Promise.all([
        getDoc(doc(db, 'requests', requestId)),
        getDocs(query(collection(db, path), orderBy('created_at', 'asc'), limit(100))),
      ]);
      const requestStatus = reqSnap.exists()
        ? ((reqSnap.data() as Record<string, unknown>).status as RequestStatus)
        : 'pending';
      return {
        messages: msgSnap.docs.map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>)),
        requestStatus,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  subscribeToRequestMessages: (
    requestId: string,
    onMessages: (messages: ChatMessage[]) => void,
    onError?: (err: unknown) => void,
  ): Unsubscribe => {
    const path = `requests/${requestId}/messages`;
    const q = query(collection(db, path), orderBy('created_at', 'asc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>));
        onMessages(list);
      },
      (err) => {
        if (onError) onError(err);
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
  },

  sendRequestMessage: async (
    requestId: string,
    body: string,
  ): Promise<{ message: ChatMessage }> => {
    const sender = await getCurrentUserProfileStrict();
    const validation = validateChatMessage(body);
    if (!validation.valid) {
      throw new Error(validation.error || 'Please enter a valid message.');
    }

    const msgRef = doc(collection(db, 'requests', requestId, 'messages'));
    const path = `requests/${requestId}/messages/${msgRef.id}`;

    try {
      const batch = writeBatch(db);
      batch.set(msgRef, {
        id: msgRef.id,
        request_id: requestId,
        sender_id: sender.id,
        sender_name: clampStr(sender.full_name, 80, 'Student'),
        body: validation.cleaned,
        created_at: serverTimestamp(),
      });
      batch.update(doc(db, 'requests', requestId), {
        message_count: increment(1),
        last_message: validation.cleaned,
        last_message_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await batch.commit();

      return {
        message: {
          id: msgRef.id,
          request_id: requestId,
          sender_id: sender.id,
          sender_name: clampStr(sender.full_name, 80, 'Student'),
          body: validation.cleaned,
          created_at: new Date().toISOString(),
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  // Reports
  createReport: async (payload: {
    listing_id: string;
    reason: string;
    description?: string;
  }): Promise<{ message: string; reportId: string }> => {
    const reporter = await getCurrentUserProfileStrict();
    const listingSnap = await getDoc(doc(db, 'listings', payload.listing_id));
    if (!listingSnap.exists()) {
      throw new Error('Listing not found.');
    }
    const listing = mapListingDoc(listingSnap.id, listingSnap.data() as Record<string, unknown>);

    const reportRef = doc(collection(db, 'reports'));
    const path = `reports/${reportRef.id}`;
    try {
      await setDoc(reportRef, {
        id: reportRef.id,
        reporter_id: reporter.id,
        listing_id: listing.id,
        reason: clampStr(payload.reason, 120, 'Inappropriate content'),
        description: clampStr(payload.description, 1000),
        status: 'open' as ReportStatus,
        listing_title: clampStr(listing.title, 120, 'Campus Item'),
        listing_status: listing.status,
        reporter_name: clampStr(reporter.full_name, 80, 'Student'),
        seller_name: clampStr(listing.seller?.full_name || 'Seller', 80, 'Seller'),
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      return { message: 'Report submitted for moderation review.', reportId: reportRef.id };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  // Admin Console
  getAdminStats: async (): Promise<{ stats: AdminStats }> => {
    try {
      const [
        usersCountSnap,
        suspendedSnap,
        listingsSnap,
        openReportsSnap,
        totalRequestsSnap,
        completedReqSnap,
      ] = await Promise.all([
        getCountFromServer(collection(db, 'users')),
        getCountFromServer(query(collection(db, 'users'), where('is_suspended', '==', true))),
        getDocs(query(collection(db, 'listings'), limit(200))),
        getCountFromServer(query(collection(db, 'reports'), where('status', '==', 'open'))),
        getCountFromServer(collection(db, 'requests')),
        getCountFromServer(query(collection(db, 'requests'), where('status', '==', 'completed'))),
      ]);

      const categoryCounts = new Map<string, number>();
      let activeListings = 0;
      for (const d of listingsSnap.docs) {
        const data = d.data() as Record<string, unknown>;
        if (data.status === 'active') activeListings += 1;
        const cat = String(data.category || 'Other');
        categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
      }

      return {
        stats: {
          totalUsers: usersCountSnap.data().count,
          suspendedUsers: suspendedSnap.data().count,
          totalListings: listingsSnap.size,
          activeListings,
          completedTransactions: completedReqSnap.data().count,
          openReports: openReportsSnap.data().count,
          totalRequests: totalRequestsSnap.data().count,
          categoryBreakdown: Array.from(categoryCounts.entries()).map(([category, count]) => ({
            category,
            count,
          })),
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin/stats');
    }
  },

  getAdminUsers: async (): Promise<{ users: UserProfile[] }> => {
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(db, path), orderBy('created_at', 'desc'), limit(100)));
      return {
        users: snap.docs.map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>)),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  toggleUserSuspension: async (
    id: string,
    is_suspended: boolean,
  ): Promise<{ message: string; is_suspended: boolean }> => {
    const path = `users/${id}`;
    try {
      await updateDoc(doc(db, 'users', id), {
        is_suspended,
        updated_at: serverTimestamp(),
      });
      return {
        message: is_suspended ? 'User suspended.' : 'User reinstated.',
        is_suspended,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  getAdminListings: async (): Promise<{ listings: Listing[] }> => {
    return api.getListings({ status: 'all' });
  },

  moderateListing: async (
    id: string,
    status: 'active' | 'removed',
  ): Promise<{ message: string; status: string }> => {
    const path = `listings/${id}`;
    try {
      await updateDoc(doc(db, 'listings', id), {
        status,
        updated_at: serverTimestamp(),
      });
      return {
        message: status === 'removed' ? 'Listing removed.' : 'Listing restored.',
        status,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  getAdminReports: async (): Promise<{ reports: ListingReport[] }> => {
    const path = 'reports';
    try {
      const snap = await getDocs(query(collection(db, path), orderBy('created_at', 'desc'), limit(100)));
      return {
        reports: snap.docs.map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>)),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  resolveReport: async (
    id: string,
    status: 'resolved' | 'dismissed',
    remove_listing = false,
  ): Promise<{ message: string }> => {
    const path = `reports/${id}`;
    try {
      const reportSnap = await getDoc(doc(db, 'reports', id));
      if (!reportSnap.exists()) {
        throw new Error('Report not found.');
      }
      const report = mapReportDoc(reportSnap.id, reportSnap.data() as Record<string, unknown>);

      const batch = writeBatch(db);
      batch.update(doc(db, 'reports', id), {
        status,
        listing_status: remove_listing ? 'removed' : report.listing_status || 'active',
        updated_at: serverTimestamp(),
      });
      if (remove_listing) {
        batch.update(doc(db, 'listings', report.listing_id), {
          status: 'removed',
          updated_at: serverTimestamp(),
        });
      }
      await batch.commit();
      return { message: 'Report updated.' };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
};
