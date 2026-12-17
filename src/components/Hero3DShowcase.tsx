import { useCallback, useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { motion, useReducedMotion } from 'motion/react';
import { RefreshCw, Sparkles } from 'lucide-react';
import {
  CAMPUS_3D_ITEMS,
  createCampus3DModel,
  disposeObject3D,
  type Campus3DItemId,
  type Campus3DItemMeta,
} from '../three/campusModels';
import {
  SketchCategoryIcon,
  type SketchCategorySlug,
} from './SketchPrimitives';
import { MOTION_SPRINGS } from './MotionPrimitives';

/**
 * Distinct organic motion signatures for each 3D campus object so swapping items
 * shifts weight, float frequency, tilt rhythm, and rotational momentum.
 */
const ITEM_MOTION_PROFILES: Record<
  Campus3DItemId,
  { bobAmp: number; bobFreq: number; spinRate: number; tiltAmp: number; baseTiltX: number }
> = {
  headphones: { bobAmp: 0.1, bobFreq: 2.0, spinRate: 0.56, tiltAmp: 0.06, baseTiltX: 0.06 },
  backpack: { bobAmp: 0.085, bobFreq: 1.65, spinRate: 0.44, tiltAmp: 0.045, baseTiltX: 0.04 },
  books: { bobAmp: 0.075, bobFreq: 1.5, spinRate: 0.38, tiltAmp: 0.035, baseTiltX: 0.1 },
  laptop: { bobAmp: 0.085, bobFreq: 1.75, spinRate: 0.42, tiltAmp: 0.04, baseTiltX: 0.08 },
  sneakers: { bobAmp: 0.115, bobFreq: 2.25, spinRate: 0.6, tiltAmp: 0.075, baseTiltX: 0.06 },
  watch: { bobAmp: 0.095, bobFreq: 2.1, spinRate: 0.66, tiltAmp: 0.055, baseTiltX: 0.12 },
  accessories: { bobAmp: 0.105, bobFreq: 1.9, spinRate: 0.52, tiltAmp: 0.065, baseTiltX: 0.08 },
};

function toSketchSlug(category: string): SketchCategorySlug {
  switch (category.toLowerCase()) {
    case 'electronics':
      return 'electronics';
    case 'books':
      return 'books';
    case 'fashion':
      return 'fashion';
    case 'sports':
      return 'sports';
    case 'accessories':
      return 'accessories';
    default:
      return 'essentials';
  }
}

interface Hero3DShowcaseProps {
  initialItem?: Campus3DItemId;
  activeItem?: Campus3DItemId;
  onSelectItem?: (item: Campus3DItemMeta) => void;
  heightClass?: string;
  showControls?: boolean;
  labelBadge?: string;
}

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return { supported: false, isSoftwareGl: false };

    let rendererName = '';
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      rendererName = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
    } else {
      rendererName = String(gl.getParameter(gl.RENDERER) || '');
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = /SwiftShader|llvmpipe|Softpipe|Mesa|Microsoft Basic Render Driver/i.test(
      rendererName,
    );
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

export function Hero3DShowcase({
  initialItem = 'headphones',
  activeItem: controlledItem,
  onSelectItem,
  heightClass = 'h-[440px] sm:h-[500px]',
  showControls = true,
  labelBadge = 'Interactive 3D Studio',
}: Hero3DShowcaseProps) {
  const prefersReducedMotionUi = useReducedMotion();
  const tabScopeId = useId();
  const [internalItem, setInternalItem] = useState<Campus3DItemId>(initialItem);
  const currentId = controlledItem ?? internalItem;
  const activeMeta =
    CAMPUS_3D_ITEMS.find((item) => item.id === currentId) || CAMPUS_3D_ITEMS[0];

  const mountRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [bounceSignal, setBounceSignal] = useState(0);

  // Refs shared cleanly with Three.js loop without recreating renderer on swap
  const activeIdRef = useRef<Campus3DItemId>(currentId);
  const targetPointer = useRef({ x: 0, y: 0 });
  const dragOffset = useRef({ x: 0, y: 0, dragging: false, lastX: 0, lastY: 0, moved: false });
  const popVelocity = useRef(0);
  const landingOffset = useRef(0);
  const scrollDepthRef = useRef(0);
  const swapRequestRef = useRef<((id: Campus3DItemId) => void) | null>(null);
  const onSelectItemRef = useRef(onSelectItem);
  onSelectItemRef.current = onSelectItem;

  const selectItem = useCallback(
    (id: Campus3DItemId) => {
      activeIdRef.current = id;
      if (controlledItem === undefined) {
        setInternalItem(id);
      }
      const meta = CAMPUS_3D_ITEMS.find((item) => item.id === id) || CAMPUS_3D_ITEMS[0];
      onSelectItemRef.current?.(meta);
      popVelocity.current = 0.24;
      landingOffset.current = 0.34;
      setBounceSignal((v) => v + 1);
      swapRequestRef.current?.(id);
    },
    [controlledItem],
  );

  const cycleNext = useCallback(() => {
    const idx = CAMPUS_3D_ITEMS.findIndex((i) => i.id === activeIdRef.current);
    const next = CAMPUS_3D_ITEMS[(idx + 1) % CAMPUS_3D_ITEMS.length];
    selectItem(next.id);
  }, [selectItem]);

  useEffect(() => {
    activeIdRef.current = currentId;
    popVelocity.current = 0.22;
    landingOffset.current = 0.28;
    swapRequestRef.current?.(currentId);
  }, [currentId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setWebglReady(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    envScene.dispose();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 300);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.35, 5.55);
    camera.lookAt(0, -0.45, 0);
    renderer.setSize(width, height, false);

    // Three-point + hemisphere studio rig
    const hemi = new THREE.HemisphereLight('#FFFDF7', '#202020', 0.58);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF6E5', 2.1);
    keyLight.position.set(3.8, 5.2, 4.4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#B8DCFF', 0.92);
    fillLight.position.set(-4.2, 2.2, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FF719C', 1.15);
    rimLight.position.set(0, 3.2, -4.6);
    scene.add(rimLight);

    // Dual-layer studio shadow underneath floating object:
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = 128;
    contactCanvas.height = 128;
    const cctx = contactCanvas.getContext('2d');
    if (cctx) {
      const grad = cctx.createRadialGradient(64, 64, 4, 64, 64, 58);
      grad.addColorStop(0, 'rgba(32, 32, 32, 0.36)');
      grad.addColorStop(0.45, 'rgba(32, 32, 32, 0.16)');
      grad.addColorStop(1, 'rgba(32, 32, 32, 0)');
      cctx.fillStyle = grad;
      cctx.fillRect(0, 0, 128, 128);
    }
    const contactTex = new THREE.CanvasTexture(contactCanvas);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
    });
    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 2.05),
      contactMat,
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.set(0.08, -1.04, 0.06);
    scene.add(contactShadowPlane);

    const ambientCanvas = document.createElement('canvas');
    ambientCanvas.width = 128;
    ambientCanvas.height = 128;
    const actx = ambientCanvas.getContext('2d');
    if (actx) {
      const grad = actx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(32, 32, 32, 0.2)');
      grad.addColorStop(0.6, 'rgba(32, 32, 32, 0.08)');
      grad.addColorStop(1, 'rgba(32, 32, 32, 0)');
      actx.fillStyle = grad;
      actx.fillRect(0, 0, 128, 128);
    }
    const ambientTex = new THREE.CanvasTexture(ambientCanvas);
    const ambientMat = new THREE.MeshBasicMaterial({
      map: ambientTex,
      transparent: true,
      depthWrite: false,
    });
    const ambientShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 3.05),
      ambientMat,
    );
    ambientShadowPlane.rotation.x = -Math.PI / 2;
    ambientShadowPlane.position.set(0.18, -1.06, 0.14);
    scene.add(ambientShadowPlane);

    const pivot = new THREE.Group();
    pivot.position.y = 0.24;
    scene.add(pivot);

    let currentModel: THREE.Group | null = null;
    let currentScale = 0.86;
    const swapModel = (id: Campus3DItemId) => {
      if (currentModel) {
        pivot.remove(currentModel);
        disposeObject3D(currentModel);
      }
      currentModel = createCampus3DModel(id);
      pivot.add(currentModel);
      currentScale = 0.82;
      pivot.scale.setScalar(currentScale);
    };

    swapModel(activeIdRef.current);
    swapRequestRef.current = swapModel;

    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    let lastFrameTime = performance.now();
    let rafId = 0;
    let swTimerId: number | null = null;
    let disposed = false;
    let elapsed = 0;
    let isInViewport = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let loopRunning = false;

    const onWindowScroll = () => {
      if (prefersReducedMotion) return;
      scrollDepthRef.current = THREE.MathUtils.clamp(window.scrollY / 650, 0, 1);
    };
    onWindowScroll();
    window.addEventListener('scroll', onWindowScroll, { passive: true });

    const scheduleNext = (fn: () => void) => {
      if (disposed || prefersReducedMotion || !isInViewport || !isTabVisible) {
        loopRunning = false;
        return;
      }
      loopRunning = true;
      if (isSoftwareGl) {
        swTimerId = window.setTimeout(() => {
          if (!disposed) fn();
        }, 64);
      } else {
        rafId = window.requestAnimationFrame(fn);
      }
    };

    const renderFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      elapsed += dt;

      const profile = ITEM_MOTION_PROFILES[activeIdRef.current] || ITEM_MOTION_PROFILES.headphones;

      // Frame-rate-independent exponential decay for swap pop & drop settle
      popVelocity.current = THREE.MathUtils.damp(popVelocity.current, 0, 9.5, dt);
      landingOffset.current = THREE.MathUtils.damp(landingOffset.current, 0, 8.5, dt);
      if (popVelocity.current < 0.001) popVelocity.current = 0;
      if (landingOffset.current < 0.001) landingOffset.current = 0;

      const targetScale = 1 + popVelocity.current;
      currentScale = THREE.MathUtils.damp(currentScale, targetScale, 11, dt);
      pivot.scale.setScalar(currentScale);

      const bob = prefersReducedMotion
        ? 0
        : Math.sin(elapsed * profile.bobFreq) * profile.bobAmp;
      const secondaryBob = prefersReducedMotion
        ? 0
        : Math.cos(elapsed * (profile.bobFreq * 0.6)) * (profile.bobAmp * 0.25);
      const scrollFloat = prefersReducedMotion ? 0 : scrollDepthRef.current * 0.26;
      const totalLift = bob + secondaryBob + landingOffset.current + scrollFloat;
      pivot.position.y = 0.24 + totalLift;

      // Dual-layer shadows dynamically follow object elevation & pointer/key direction
      const contactScale = Math.max(0.66, 1 - totalLift * 0.82);
      const ambientScale = Math.max(0.84, 1 + totalLift * 0.52);
      contactShadowPlane.scale.set(contactScale, contactScale, 1);
      contactShadowPlane.position.x = 0.08 + targetPointer.current.x * 0.08;
      contactMat.opacity = Math.max(0.42, 0.95 - totalLift * 1.1);

      ambientShadowPlane.scale.set(ambientScale, ambientScale, 1);
      ambientShadowPlane.position.x = 0.18 + targetPointer.current.x * 0.14;
      ambientMat.opacity = Math.max(0.38, 0.88 - totalLift * 0.6);

      // Subtle camera depth tilt tied smoothly to page scroll
      const targetCamY = 0.35 + scrollDepthRef.current * 0.28;
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 6, dt);
      camera.lookAt(0, -0.45 + scrollDepthRef.current * 0.12, 0);

      // Organic idle spin + tilt wobble + cursor parallax + drag offset
      const idleSpin = prefersReducedMotion ? 0 : elapsed * profile.spinRate;
      const organicWobble = prefersReducedMotion
        ? 0
        : Math.sin(elapsed * (profile.bobFreq * 0.72)) * profile.tiltAmp;

      const desiredRotY =
        idleSpin + dragOffset.current.x + targetPointer.current.x * 0.45 + scrollDepthRef.current * 0.3;
      const desiredRotX =
        profile.baseTiltX + dragOffset.current.y + targetPointer.current.y * 0.24 + organicWobble;
      const desiredRotZ = prefersReducedMotion
        ? 0
        : Math.cos(elapsed * (profile.bobFreq * 0.5)) * (profile.tiltAmp * 0.55) -
          targetPointer.current.x * 0.08;

      pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, desiredRotY, 8.5, dt);
      pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, desiredRotX, 8.5, dt);
      pivot.rotation.z = THREE.MathUtils.damp(pivot.rotation.z, desiredRotZ, 7, dt);

      renderer.render(scene, camera);
      scheduleNext(renderFrame);
    };

    const resumeIfNeeded = () => {
      if (disposed || prefersReducedMotion || loopRunning) return;
      if (isInViewport && isTabVisible) {
        lastFrameTime = performance.now();
        scheduleNext(renderFrame);
      }
    };

    // Draw initial crisp frame immediately
    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      scheduleNext(renderFrame);
    }

    // Pause WebGL RAF cleanly when canvas leaves viewport or browser tab is hidden
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInViewport = entry ? entry.isIntersecting : true;
        if (isInViewport) {
          resumeIfNeeded();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        resumeIfNeeded();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetPointer.current = { x: nx, y: -ny * 0.55 };

      if (dragOffset.current.dragging) {
        const dx = e.clientX - dragOffset.current.lastX;
        const dy = e.clientY - dragOffset.current.lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          dragOffset.current.moved = true;
        }
        dragOffset.current.x += dx * 0.012;
        dragOffset.current.y = THREE.MathUtils.clamp(dragOffset.current.y + dy * 0.008, -0.55, 0.55);
        dragOffset.current.lastX = e.clientX;
        dragOffset.current.lastY = e.clientY;
        if (prefersReducedMotion) renderer.render(scene, camera);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragOffset.current.dragging = true;
      dragOffset.current.moved = false;
      dragOffset.current.lastX = e.clientX;
      dragOffset.current.lastY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = !dragOffset.current.moved;
      dragOffset.current.dragging = false;
      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      ndcPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObjects(pivot.children, true);
      if (hits.length > 0) {
        cycleNext();
      }
    };

    const onPointerLeave = () => {
      dragOffset.current.dragging = false;
      targetPointer.current = { x: 0, y: 0 };
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglReady(false);
    };

    const onContextRestored = () => {
      setWebglReady(true);
      renderer.render(scene, camera);
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointerleave', onPointerLeave);
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    return () => {
      disposed = true;
      swapRequestRef.current = null;
      window.cancelAnimationFrame(rafId);
      if (swTimerId !== null) window.clearTimeout(swTimerId);
      io.disconnect();
      resizeObs.disconnect();
      window.removeEventListener('scroll', onWindowScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointerleave', onPointerLeave);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      if (currentModel) {
        pivot.remove(currentModel);
        disposeObject3D(currentModel);
      }
      contactShadowPlane.geometry.dispose();
      contactMat.dispose();
      contactTex.dispose();
      ambientShadowPlane.geometry.dispose();
      ambientMat.dispose();
      ambientTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [cycleNext]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-3xl paper-stack`}
      data-active-3d={activeMeta.id}
      data-bounce-count={bounceSignal}
    >
      <div
        className="relative z-0 w-full h-full rounded-3xl border border-white/85 paper-shadow-ink liquid-iridescent-edge overflow-hidden transition-colors duration-500"
        style={{
          background: `linear-gradient(145deg, ${activeMeta.bgHex}cc 0%, rgba(255,255,255,0.48) 52%, ${activeMeta.accentHex}55 100%)`,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        }}
      >
        {/* Subtle specular corner highlights & architectural sketch frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_2px_18px_rgba(255,255,255,0.65),inset_0_-6px_18px_rgba(32,32,32,0.08)] overflow-hidden"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 border border-dashed border-[#202020]/20 rounded-2xl"
        />

        {/* Top floating frosted glass HUD bar */}
        <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8F5ED]/82 backdrop-blur-md border border-white/90 text-[#202020] text-xs font-bold paper-shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#202020]" />
            <span>{labelBadge}</span>
          </div>

          <motion.button
            type="button"
            onClick={cycleNext}
            whileHover={prefersReducedMotionUi ? undefined : { scale: 1.03 }}
            whileTap={prefersReducedMotionUi ? undefined : { scale: 0.94 }}
            transition={MOTION_SPRINGS.tactile}
            aria-label="Swap 3D campus object"
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F5ED]/85 backdrop-blur-md border border-white/90 text-[#202020] text-xs font-bold hover:bg-[#FFD83D]/90 transition-colors paper-shadow-sm cursor-pointer liquid-sheen"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Swap 3D</span>
          </motion.button>
        </div>

        {/* Live WebGL Mount OR Accessible Vector Sketchbook Fallback */}
        {webglReady ? (
          <div
            ref={mountRef}
            aria-label={`Interactive 3D ${activeMeta.label} preview. Drag to rotate or click to swap.`}
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <div className="w-28 h-28 rounded-2xl glass-panel flex items-center justify-center mb-4">
              <SketchCategoryIcon slug={toSketchSlug(activeMeta.category)} className="w-16 h-16" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#202020]">
              {activeMeta.label}
            </p>
            <p className="font-hand text-xl text-[#202020]/85">{activeMeta.tagline}</p>
          </div>
        )}

        {/* Bottom floating frosted glass object selector bar */}
        {showControls && (
          <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#F8F5ED]/82 backdrop-blur-md border border-white/90 paper-shadow-sm">
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-extrabold text-[#202020] leading-tight truncate">
                  {activeMeta.label}
                </p>
                <p className="font-hand text-sm sm:text-base text-[#555555] leading-tight truncate">
                  {activeMeta.tagline} · Drag or click object
                </p>
              </div>
              <span
                className="shrink-0 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase border border-white/85 rounded-lg text-[#202020] transition-colors duration-300"
                style={{ backgroundColor: `${activeMeta.accentHex}cc` }}
              >
                {activeMeta.category}
              </span>
            </div>

            <div
              className="flex flex-wrap items-center gap-1"
              role="tablist"
              aria-label="Choose 3D campus object"
            >
              {CAMPUS_3D_ITEMS.map((item) => {
                const selected = item.id === activeMeta.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => selectItem(item.id)}
                    className={`relative shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'text-[#F8F5ED]'
                        : 'bg-[#F8F5ED]/82 backdrop-blur-sm border border-white/85 text-[#202020] hover:bg-[#FFD83D]/85'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId={`hero-3d-tab-${tabScopeId}`}
                        transition={MOTION_SPRINGS.snappy}
                        className="absolute inset-0 rounded-xl glass-button-ink"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
