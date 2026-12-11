import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface PuliKuttyCanvasProps {
  reducedMotion: boolean;
  isMoving: boolean;
  moveDirection: -1 | 0 | 1;
  tapTrigger: number;
  onError: () => void;
  onLoaded: () => void;
}

export default function PuliKuttyCanvas({
  reducedMotion,
  isMoving,
  moveDirection,
  tapTrigger,
  onError,
  onLoaded,
}: PuliKuttyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isMovingRef = useRef(isMoving);
  const moveDirectionRef = useRef(moveDirection);
  const tapStateRef = useRef({ lastTrigger: tapTrigger, spinRemaining: 0, jumpPos: 0, jumpVel: 0 });

  useEffect(() => {
    isMovingRef.current = isMoving;
  }, [isMoving]);

  useEffect(() => {
    moveDirectionRef.current = moveDirection;
  }, [moveDirection]);

  useEffect(() => {
    if (tapTrigger !== tapStateRef.current.lastTrigger) {
      tapStateRef.current.lastTrigger = tapTrigger;
      tapStateRef.current.spinRemaining = Math.PI * 2;
      tapStateRef.current.jumpVel = 2.8;
    }
  }, [tapTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onError();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const width = container.clientWidth || 200;
    const height = container.clientHeight || 240;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 25);
    camera.position.set(0.06, 1.08, 3.65);
    camera.lookAt(0, 0.96, 0);

    // Warm, soft 3D animated-film lighting
    const hemiLight = new THREE.HemisphereLight('#FFF8EE', '#8C5A3C', 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3DC', 2.2);
    keyLight.position.set(2.4, 3.8, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#F4B24E', 1.25);
    rimLight.position.set(-2.5, 2.2, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#FFE5D0', 0.75);
    fillLight.position.set(-2.0, 0.8, 2.4);
    scene.add(fillLight);

    let mixer: THREE.AnimationMixer | null = null;
    let action: THREE.AnimationAction | null = null;
    let rafId = 0;
    let isVisible = true;
    let disposed = false;
    let elapsed = 0;
    let walkPhase = 0;
    let currentYaw = 0;
    let currentY = 0.02;
    let currentRoll = 0;
    let currentScaleY = 1;
    const clock = new THREE.Clock();

    const loader = new GLTFLoader();
    loader.load(
      '/models/puli-kutty.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.position.set(0, 0.02, 0);
        scene.add(model);

        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          action = mixer.clipAction(gltf.animations[0]);
          action.play();
          if (reducedMotion) {
            mixer.update(0.4);
          }
        }

        renderer.render(scene, camera);
        onLoaded();

        if (!reducedMotion) {
          const animate = () => {
            if (disposed) return;
            rafId = requestAnimationFrame(animate);
            if (!isVisible) return;
            const delta = Math.min(clock.getDelta(), 0.05);
            elapsed += delta;

            const moving = isMovingRef.current;
            const dir = moveDirectionRef.current;
            const tap = tapStateRef.current;

            if (action) {
              action.timeScale = moving ? 1.5 : 1.0;
            }
            if (mixer) mixer.update(delta);

            // Tap 3D jump & 360-degree spin physics
            if (tap.jumpPos > 0 || tap.jumpVel > 0) {
              tap.jumpPos += tap.jumpVel * delta;
              tap.jumpVel -= 10.5 * delta;
              if (tap.jumpPos <= 0) {
                tap.jumpPos = 0;
                tap.jumpVel = 0;
              }
            }
            let spinDelta = 0;
            if (tap.spinRemaining > 0.01) {
              spinDelta = Math.min(tap.spinRemaining, delta * 11);
              tap.spinRemaining -= spinDelta;
            } else {
              tap.spinRemaining = 0;
            }

            let targetY = 0.02;
            let targetYaw = 0;
            let targetRoll = 0;
            let targetScaleY = 1;

            if (moving) {
              walkPhase += delta * 11;
              targetY = 0.02 + Math.abs(Math.sin(walkPhase)) * 0.16;
              targetYaw = dir * 0.55;
              targetRoll = Math.sin(walkPhase) * 0.12;
              targetScaleY = 1 + Math.sin(walkPhase * 2) * 0.045;
            } else {
              targetY = 0.02 + Math.sin(elapsed * 2.2) * 0.055;
              targetYaw = Math.sin(elapsed * 0.95) * 0.24;
              targetRoll = Math.sin(elapsed * 1.5) * 0.045;
              targetScaleY = 1 + Math.sin(elapsed * 2.2) * 0.02;
            }

            const smooth = Math.min(1, delta * 9);
            currentY += (targetY - currentY) * smooth;
            currentYaw += (targetYaw - currentYaw) * smooth;
            currentRoll += (targetRoll - currentRoll) * smooth;
            currentScaleY += (targetScaleY - currentScaleY) * smooth;

            model.position.y = currentY + tap.jumpPos;
            model.rotation.y = currentYaw + (Math.PI * 2 - tap.spinRemaining);
            model.rotation.z = currentRoll;
            model.scale.set(1 + (1 - currentScaleY) * 0.5, currentScaleY, 1 + (1 - currentScaleY) * 0.5);

            renderer.render(scene, camera);
          };
          animate();
        }
      },
      undefined,
      () => {
        if (!disposed) onError();
      },
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth || 200;
      const h = container.clientHeight || 240;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) clock.getDelta();
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      if (mixer) mixer.stopAllAction();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, onError, onLoaded]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Puli Kutty 3D tamarind mascot"
    />
  );
}
