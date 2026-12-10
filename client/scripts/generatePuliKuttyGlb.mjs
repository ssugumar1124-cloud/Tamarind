import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal FileReader polyfill so GLTFExporter({ binary: true }) runs cleanly in Node.js
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (typeof this.onloadend === 'function') this.onloadend();
          if (typeof this.onload === 'function') this.onload({ target: { result: buf } });
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err);
        });
    }
  };
}

/**
 * Builds a plump, curved 3-lobe tamarind pod geometry along a gentle C-curve.
 */
function createTamarindPodGeometry(tubularSegments = 56, radialSegments = 28) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.78, 0.04),
    new THREE.Vector3(0.06, -0.35, 0.02),
    new THREE.Vector3(0.09, 0.12, 0.0),
    new THREE.Vector3(-0.04, 0.58, 0.02),
    new THREE.Vector3(-0.14, 0.86, 0.05),
  ]);

  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth rounded end caps + 3 plump tamarind pod lobes
    const endTaper = Math.sin(Math.PI * t);
    const lobes = 0.78 + 0.24 * Math.pow(Math.abs(Math.sin(Math.PI * 2.65 * t + 0.15)), 0.7);
    const radius = 0.44 * Math.pow(Math.max(endTaper, 0.0001), 0.48) * lobes;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      // Slightly plumper front-to-back oval cross-section
      const rx = radius * 1.04;
      const rz = radius * 0.92;

      const vx = center.x + rx * (cos * N.x + sin * B.x);
      const vy = center.y + radius * (cos * N.y + sin * B.y);
      const vz = center.z + rz * (cos * N.z + sin * B.z);

      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createCartoonArm(skinMat, handMat, isRightViewerSide) {
  const armPivot = new THREE.Group();
  armPivot.name = isRightViewerSide ? 'WaveArmPivot' : 'PointArmPivot';

  const dir = isRightViewerSide ? 1 : -1;
  const upperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.085, 0.24, 8, 14),
    skinMat,
  );
  upperArm.position.set(dir * 0.16, -0.1, 0);
  upperArm.rotation.z = dir * 0.72;
  armPivot.add(upperArm);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), handMat);
  hand.position.set(dir * 0.3, -0.24, 0.03);
  hand.scale.set(1.05, 0.92, 0.95);
  armPivot.add(hand);

  return armPivot;
}

function createEye(name, scleraMat, pupilMat, highlightMat) {
  const eyeGroup = new THREE.Group();
  eyeGroup.name = name;

  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 16), scleraMat);
  sclera.scale.set(0.95, 1.12, 0.65);
  eyeGroup.add(sclera);

  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 14), pupilMat);
  pupil.position.set(0, -0.005, 0.055);
  pupil.scale.set(1, 1.08, 0.65);
  eyeGroup.add(pupil);

  const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), highlightMat);
  sparkle.position.set(0.028, 0.035, 0.098);
  eyeGroup.add(sparkle);

  const sparkleSmall = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), highlightMat);
  sparkleSmall.position.set(-0.025, -0.025, 0.095);
  eyeGroup.add(sparkleSmall);

  return eyeGroup;
}

function buildPuliKuttyScene() {
  const scene = new THREE.Scene();
  scene.name = 'PuliKuttyScene';

  // Warm glossy animated-film materials
  const podSkinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8D4B24'),
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.58,
    clearcoatRoughness: 0.24,
  });

  const podHighlightMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A35B2E'),
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
  });

  const footMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#693317'),
    roughness: 0.42,
    clearcoat: 0.35,
  });

  const leafMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3F824D'),
    roughness: 0.38,
    clearcoat: 0.32,
  });

  const stemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#32663D'),
    roughness: 0.55,
  });

  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFDF8'),
    roughness: 0.14,
    clearcoat: 0.8,
  });

  const pupilMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#21100A'),
    roughness: 0.08,
    clearcoat: 1.0,
  });

  const highlightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.45,
    roughness: 0.05,
  });

  const cheekMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E27D60'),
    roughness: 0.65,
  });

  const smileMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2B140C'),
    roughness: 0.35,
  });

  const root = new THREE.Group();
  root.name = 'PuliKuttyRoot';
  scene.add(root);

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'BodyBouncePivot';
  bodyPivot.position.set(0, 0.95, 0);
  root.add(bodyPivot);

  // Plump curved tamarind pod body
  const podBody = new THREE.Mesh(createTamarindPodGeometry(), podSkinMat);
  podBody.name = 'PodBody';
  bodyPivot.add(podBody);

  // Face group positioned on the upper-middle plump lobe
  const faceGroup = new THREE.Group();
  faceGroup.name = 'FaceGroup';
  faceGroup.position.set(0.05, 0.18, 0.35);
  bodyPivot.add(faceGroup);

  const leftEye = createEye('LeftEye', scleraMat, pupilMat, highlightMat);
  leftEye.position.set(-0.155, 0.08, 0.02);
  faceGroup.add(leftEye);

  const rightEye = createEye('RightEye', scleraMat, pupilMat, highlightMat);
  rightEye.position.set(0.155, 0.08, 0.02);
  faceGroup.add(rightEye);

  // Rosy cheeks
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), cheekMat);
  leftCheek.position.set(-0.23, -0.05, -0.01);
  leftCheek.scale.set(1.2, 0.75, 0.5);
  faceGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), cheekMat);
  rightCheek.position.set(0.23, -0.05, -0.01);
  rightCheek.scale.set(1.2, 0.75, 0.5);
  faceGroup.add(rightCheek);

  // Friendly curved smile (static, non-talking)
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, -0.06, 0.045),
    new THREE.Vector3(0, -0.125, 0.068),
    new THREE.Vector3(0.12, -0.06, 0.045),
  ]);
  const smileMesh = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 20, 0.022, 10, false), smileMat);
  smileMesh.name = 'FriendlySmile';
  faceGroup.add(smileMesh);

  // Cute green tamarind leaf sprig on top
  const leafGroup = new THREE.Group();
  leafGroup.name = 'LeafCrown';
  leafGroup.position.set(-0.13, 0.84, 0.05);
  bodyPivot.add(leafGroup);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(-0.04, 0.14, 0.02),
    new THREE.Vector3(-0.1, 0.28, 0.03),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.024, 8, false), stemMat);
  leafGroup.add(stem);

  const leafletConfigs = [
    { pos: [-0.14, 0.24, 0.03], rot: [0.2, 0.2, 0.85], scale: [1.1, 0.55, 0.22] },
    { pos: [0.06, 0.21, 0.04], rot: [0.15, -0.2, -0.65], scale: [1.05, 0.52, 0.22] },
    { pos: [-0.05, 0.34, 0.04], rot: [-0.15, 0.1, 0.2], scale: [0.95, 0.48, 0.22] },
  ];
  for (const cfg of leafletConfigs) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), leafMat);
    leaf.position.set(...cfg.pos);
    leaf.rotation.set(...cfg.rot);
    leaf.scale.set(...cfg.scale);
    leafGroup.add(leaf);
  }

  // Cartoon Arms:
  // Viewer-left arm points toward the product pouch & pack choices
  const pointArm = createCartoonArm(podSkinMat, podHighlightMat, false);
  pointArm.position.set(-0.36, 0.14, 0.05);
  bodyPivot.add(pointArm);

  // Viewer-right arm performs friendly wave
  const waveArm = createCartoonArm(podSkinMat, podHighlightMat, true);
  waveArm.position.set(0.41, 0.14, 0.05);
  bodyPivot.add(waveArm);

  // Cute grounded feet
  const leftFoot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), footMat);
  leftFoot.name = 'LeftFoot';
  leftFoot.position.set(-0.19, 0.11, 0.08);
  leftFoot.scale.set(1.0, 0.68, 1.32);
  root.add(leftFoot);

  const rightFoot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), footMat);
  rightFoot.name = 'RightFoot';
  rightFoot.position.set(0.14, 0.11, 0.08);
  rightFoot.scale.set(1.0, 0.68, 1.32);
  root.add(rightFoot);

  // Smooth 6.4s looping AnimationClip:
  // 1) Gentle idle bounce (continuous)
  // 2) Occasional eye blink (1.2s & 4.6s)
  // 3) Friendly wave (1.8s - 3.6s)
  // 4) Point toward tamarind pouch & pack choices (3.6s - 5.6s)
  const zQuatValues = (angles) =>
    angles.flatMap((a) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a));
      return [q.x, q.y, q.z, q.w];
    });

  const timesBounce = [0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6, 6.4];
  const yBounce = [0.95, 1.01, 0.95, 1.01, 0.95, 1.01, 0.95, 1.0, 0.95];
  const bounceTrack = new THREE.VectorKeyframeTrack(
    'BodyBouncePivot.position',
    timesBounce,
    yBounce.flatMap((y) => [0, y, 0]),
  );

  const leanTrack = new THREE.QuaternionKeyframeTrack(
    'BodyBouncePivot.quaternion',
    [0, 1.6, 2.6, 3.6, 4.5, 5.5, 6.4],
    zQuatValues([0, 0.03, -0.04, 0.02, 0.12, 0.09, 0]),
  );

  const blinkTimes = [0, 1.15, 1.26, 1.37, 4.55, 4.66, 4.77, 6.4];
  const blinkScales = [1, 1, 0.08, 1, 1, 0.08, 1, 1].flatMap((sy) => [1, sy, 1]);
  const leftBlinkTrack = new THREE.VectorKeyframeTrack('LeftEye.scale', blinkTimes, blinkScales);
  const rightBlinkTrack = new THREE.VectorKeyframeTrack('RightEye.scale', blinkTimes, blinkScales);

  // Friendly wave on viewer-right arm
  const waveTimes = [0, 1.7, 2.05, 2.35, 2.65, 2.95, 3.25, 3.6, 6.4];
  const waveAngles = [0, 0, 1.85, 1.4, 1.95, 1.4, 1.8, 0, 0];
  const waveTrack = new THREE.QuaternionKeyframeTrack(
    'WaveArmPivot.quaternion',
    waveTimes,
    zQuatValues(waveAngles),
  );

  // Point toward the product pouch (viewer-left) & pack choices below
  const pointTimes = [0, 3.5, 3.95, 4.7, 5.4, 5.9, 6.4];
  const pointAngles = [0, 0, -0.95, -0.78, -0.92, 0, 0];
  const pointTrack = new THREE.QuaternionKeyframeTrack(
    'PointArmPivot.quaternion',
    pointTimes,
    zQuatValues(pointAngles),
  );

  // Leaf crown cheerful bob
  const leafTrack = new THREE.QuaternionKeyframeTrack(
    'LeafCrown.quaternion',
    [0, 1.0, 2.2, 3.4, 4.6, 5.8, 6.4],
    zQuatValues([0, 0.07, -0.06, 0.06, -0.08, 0.04, 0]),
  );

  const clip = new THREE.AnimationClip('PuliKuttyLoop', 6.4, [
    bounceTrack,
    leanTrack,
    leftBlinkTrack,
    rightBlinkTrack,
    waveTrack,
    pointTrack,
    leafTrack,
  ]);

  return { scene, animations: [clip] };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../public/models/puli-kutty.glb');
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const { scene, animations } = buildPuliKuttyScene();
const exporter = new GLTFExporter();

exporter.parse(
  scene,
  (result) => {
    if (result instanceof ArrayBuffer) {
      fs.writeFileSync(outPath, Buffer.from(result));
      console.log(`Generated ${outPath} (${(result.byteLength / 1024).toFixed(1)} KB)`);
    } else {
      throw new Error('Expected binary GLB ArrayBuffer');
    }
  },
  (err) => {
    console.error('GLB export failed:', err);
    process.exit(1);
  },
  { binary: true, animations },
);
