import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface PuliKuttyCanvasProps {
  reducedMotion: boolean;
  onError: () => void;
  onLoaded: () => void;
}

export default function PuliKuttyCanvas({
  reducedMotion,
  onError,
  onLoaded,
}: PuliKuttyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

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
    let rafId = 0;
    let isVisible = true;
    let disposed = false;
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
          const action = mixer.clipAction(gltf.animations[0]);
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
            if (mixer) mixer.update(delta);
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
