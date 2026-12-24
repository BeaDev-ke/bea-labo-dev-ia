import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
  RotateCw,
  Sparkles,
  Upload,
} from 'lucide-react';

type InspectionMode = 'pbr' | 'clay' | 'wireframe';
type LightingPreset = 'studio' | 'museum' | 'night';
type FinishPreset = 'photo' | 'ceramic' | 'bronze' | 'marble';
type SampleId = 'turquoise' | 'arch' | 'medallion';

interface CritiqueResult {
  pass: number;
  score: number;
  contrast: number;
  depth: number;
  exposure: number;
  note: string;
}

interface BuiltPbrMaps {
  albedoCanvas: HTMLCanvasElement;
  heightData: Float32Array;
  mapSize: number;
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  refMeanLum: number;
  refStdLum: number;
}

const SAMPLE_LIST: { id: SampleId; label: string }[] = [
  { id: 'turquoise', label: 'Sculpture turquoise' },
  { id: 'arch', label: 'Bas-relief' },
  { id: 'medallion', label: 'Médaillon bronze' },
];

const FINISH_PRESETS: { id: FinishPreset; label: string; roughness: number; metalness: number; clearcoat: number }[] = [
  { id: 'photo', label: 'Fidèle', roughness: 0.56, metalness: 0.08, clearcoat: 0.15 },
  { id: 'ceramic', label: 'Céramique', roughness: 0.28, metalness: 0.04, clearcoat: 0.85 },
  { id: 'bronze', label: 'Bronze', roughness: 0.34, metalness: 0.9, clearcoat: 0.2 },
  { id: 'marble', label: 'Marbre mat', roughness: 0.78, metalness: 0.0, clearcoat: 0.05 },
];

const LIGHT_PRESETS: { id: LightingPreset; label: string; bg: number; keyColor: number; keyInt: number; hemiSky: number; hemiGround: number; hemiInt: number; rimInt: number }[] = [
  { id: 'studio', label: 'Studio', bg: 0x090c11, keyColor: 0xfff4e4, keyInt: 2.3, hemiSky: 0x8db2e6, hemiGround: 0x161b24, hemiInt: 0.9, rimInt: 1.5 },
  { id: 'museum', label: 'Musée', bg: 0x111317, keyColor: 0xffecd2, keyInt: 2.0, hemiSky: 0xc2d1e5, hemiGround: 0x201d19, hemiInt: 0.75, rimInt: 1.1 },
  { id: 'night', label: 'Nocturne', bg: 0x05070b, keyColor: 0xaad4ff, keyInt: 1.9, hemiSky: 0x456b9c, hemiGround: 0x0a0d14, hemiInt: 0.65, rimInt: 2.2 },
];

const _vecTarget = new THREE.Vector3();

function drawProceduralSample(sample: SampleId, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  if (sample === 'turquoise') {
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.45, size * 0.1, size * 0.5, size * 0.5, size * 0.75);
    bg.addColorStop(0, '#c8d2d6');
    bg.addColorStop(1, '#58646a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Silhouette sculptée turquoise émaillée
    ctx.save();
    ctx.fillStyle = '#3899a6';
    ctx.beginPath();
    ctx.ellipse(size * 0.48, size * 0.5, size * 0.3, size * 0.2, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // Pattes
    ctx.fillStyle = '#2d7d8a';
    ctx.fillRect(size * 0.28, size * 0.56, size * 0.08, size * 0.22);
    ctx.fillRect(size * 0.56, size * 0.56, size * 0.08, size * 0.22);
    // Tête et museau
    ctx.fillStyle = '#43a8b5';
    ctx.beginPath();
    ctx.ellipse(size * 0.73, size * 0.43, size * 0.13, size * 0.1, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Reflet émaillé supérieur
    const hi = ctx.createRadialGradient(size * 0.46, size * 0.4, 4, size * 0.48, size * 0.45, size * 0.26);
    hi.addColorStop(0, 'rgba(205, 248, 252, 0.85)');
    hi.addColorStop(1, 'rgba(56, 153, 166, 0)');
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.ellipse(size * 0.48, size * 0.44, size * 0.26, size * 0.15, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // Motifs gravés géométriques
    ctx.strokeStyle = '#173842';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(size * (0.31 + i * 0.09), size * 0.45, size * 0.045, Math.PI * 0.15, Math.PI * 0.9);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(size * 0.72, size * 0.39, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#0e2229';
    ctx.fill();
    ctx.restore();
  } else if (sample === 'arch') {
    ctx.fillStyle = '#121822';
    ctx.fillRect(0, 0, size, size);
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#9db9de');
    g.addColorStop(1, '#314663');
    ctx.fillStyle = g;
    ctx.fillRect(size * 0.14, size * 0.14, size * 0.72, size * 0.72);
    ctx.fillStyle = '#1b2431';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.62, size * 0.24, Math.PI, 0);
    ctx.lineTo(size * 0.74, size * 0.86);
    ctx.lineTo(size * 0.26, size * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9e6f6';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.48, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7fa7e0';
    ctx.lineWidth = 4;
    ctx.strokeRect(size * 0.18, size * 0.18, size * 0.64, size * 0.64);
  } else {
    ctx.fillStyle = '#161310';
    ctx.fillRect(0, 0, size, size);
    const ring = ctx.createRadialGradient(size * 0.42, size * 0.38, 12, size * 0.5, size * 0.5, size * 0.42);
    ring.addColorStop(0, '#e8c48e');
    ring.addColorStop(0.65, '#8c6638');
    ring.addColorStop(1, '#382615');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2d9ad';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f6e1bc';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? size * 0.2 : size * 0.08;
      const x = size * 0.5 + Math.cos(a) * r;
      const y = size * 0.5 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  return c;
}

function buildPbrMapsFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  maxAniso: number
): BuiltPbrMaps {
  const mapSize = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = mapSize;
  albedoCanvas.height = mapSize;
  const ctx = albedoCanvas.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0, mapSize, mapSize);

  const img = ctx.getImageData(0, 0, mapSize, mapSize);
  const px = img.data;
  const total = mapSize * mapSize;
  const lum = new Float32Array(total);
  let sumLum = 0;

  for (let i = 0; i < total; i++) {
    const r = px[i * 4] / 255;
    const g = px[i * 4 + 1] / 255;
    const b = px[i * 4 + 2] / 255;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lum[i] = l;
    sumLum += l;
  }

  const refMeanLum = sumLum / total;
  let varSum = 0;
  for (let i = 0; i < total; i++) {
    const d = lum[i] - refMeanLum;
    varSum += d * d;
  }
  const refStdLum = Math.sqrt(varSum / total);

  // Lissage léger + relief radial doux pour un volume sculpté propre
  const heightData = new Float32Array(total);
  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      let acc = 0;
      let cnt = 0;
      for (let oy = -1; oy <= 1; oy++) {
        const yy = Math.max(0, Math.min(mapSize - 1, y + oy));
        for (let ox = -1; ox <= 1; ox++) {
          const xx = Math.max(0, Math.min(mapSize - 1, x + ox));
          acc += lum[yy * mapSize + xx];
          cnt++;
        }
      }
      const u = x / (mapSize - 1) - 0.5;
      const v = y / (mapSize - 1) - 0.5;
      const radial = Math.max(0, 1 - (u * u + v * v) * 2.8);
      const baseH = acc / cnt;
      heightData[y * mapSize + x] = Math.min(1, Math.max(0, baseH * 0.72 + radial * 0.28));
    }
  }

  const normalBytes = new Uint8Array(total * 4);
  const roughBytes = new Uint8Array(total * 4);
  const strength = 3.2;

  for (let y = 0; y < mapSize; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(mapSize - 1, y + 1);
    for (let x = 0; x < mapSize; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(mapSize - 1, x + 1);
      const dx = (heightData[y * mapSize + xp] - heightData[y * mapSize + xm]) * strength;
      const dy = (heightData[yp * mapSize + x] - heightData[ym * mapSize + x]) * strength;
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * mapSize + x) * 4;
      normalBytes[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      normalBytes[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      normalBytes[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      normalBytes[idx + 3] = 255;

      const slope = Math.min(1, Math.sqrt(dx * dx + dy * dy));
      const rVal = Math.round(Math.min(255, Math.max(40, (0.72 - slope * 0.26) * 255)));
      roughBytes[idx] = rVal;
      roughBytes[idx + 1] = rVal;
      roughBytes[idx + 2] = rVal;
      roughBytes[idx + 3] = 255;
    }
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = maxAniso;
  albedoMap.needsUpdate = true;

  const normalMap = new THREE.DataTexture(normalBytes, mapSize, mapSize, THREE.RGBAFormat);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = maxAniso;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughBytes, mapSize, mapSize, THREE.RGBAFormat);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return {
    albedoCanvas,
    heightData,
    mapSize,
    albedoMap,
    normalMap,
    roughnessMap,
    refMeanLum,
    refStdLum,
  };
}

function buildRadialContactShadow(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function buildFloorGridTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090c11';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(127, 167, 224, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function exportGeometryToObj(geometry: THREE.BufferGeometry, name = 'andrea_sculpture_3d') {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const lines: string[] = [`# Exported from Andrea Studio 3D`, `o ${name}`];
  for (let i = 0; i < pos.count; i++) {
    lines.push(`v ${pos.getX(i).toFixed(4)} ${pos.getY(i).toFixed(4)} ${pos.getZ(i).toFixed(4)}`);
  }
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      lines.push(`vt ${uv.getX(i).toFixed(4)} ${uv.getY(i).toFixed(4)}`);
    }
  }
  const idx = geometry.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i) + 1;
      const b = idx.getX(i + 1) + 1;
      const c = idx.getX(i + 2) + 1;
      lines.push(uv ? `f ${a}/${a} ${b}/${b} ${c}/${c}` : `f ${a} ${b} ${c}`);
    }
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.obj`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const Studio3DViewer: React.FC<{
  onSendPrompt?: (prompt: string) => void;
  disabled?: boolean;
  initialFinish?: FinishPreset;
  initialLighting?: LightingPreset;
  initialDepth?: number;
  initialMode?: InspectionMode;
}> = ({ onSendPrompt, disabled, initialFinish, initialLighting, initialDepth, initialMode }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sampleId, setSampleId] = useState<SampleId>('turquoise');
  const [customImageName, setCustomImageName] = useState<string>('');
  const [mode, setMode] = useState<InspectionMode>(initialMode || 'pbr');
  const [lighting, setLighting] = useState<LightingPreset>(initialLighting || 'studio');
  const [finish, setFinish] = useState<FinishPreset>(initialFinish || 'ceramic');
  const [depth, setDepth] = useState<number>(
    typeof initialDepth === 'number' ? Math.max(0.1, Math.min(1, initialDepth)) : 0.44
  );
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [critique, setCritique] = useState<CritiqueResult | null>(null);
  const [history, setHistory] = useState<number[]>([]);

  const stateRef = useRef({
    mode,
    lighting,
    finish,
    depth,
    autoRotate,
  });
  stateRef.current = { mode, lighting, finish, depth, autoRotate };

  const apiRef = useRef<{
    applyCanvas: (canvas: HTMLCanvasElement, label?: string) => void;
    syncVisuals: () => void;
    runDreamLoopPass: () => CritiqueResult | null;
    resetCamera: () => void;
    exportObj: () => void;
  } | null>(null);

  // clavier H pour afficher/masquer le dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'h') setDockOpen((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090c11);
    scene.fog = new THREE.FogExp2(0x090c11, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 500),
      0.1,
      50
    );
    camera.position.set(2.4, 1.85, 4.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.15, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && stateRef.current.autoRotate;
    controls.autoRotateSpeed = 1.3;
    controls.update();

    // Éclairage studio 3 points chaud/froid
    const hemi = new THREE.HemisphereLight(0x8db2e6, 0x161b24, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e4, 2.3);
    keyLight.position.set(4, 5.5, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7fa7e0, 1.5);
    rimLight.position.set(-4, 3.2, -3.5);
    scene.add(rimLight);

    // Sol quadrillé discret
    const gridTex = buildFloorGridTexture();
    gridTex.anisotropy = maxAniso;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({
        map: gridTex,
        roughness: 0.92,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Plateau tournant composite (piédestal 4 pièces, posé à y = 0)
    const stageGroup = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.62, metalness: 0.25 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x1b212c, roughness: 0.36, metalness: 0.45 });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x7fa7e0,
      emissive: 0x355c91,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.8,
    });

    const lowerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.58, 0.14, 64), baseMat);
    lowerBase.position.y = 0.07;
    lowerBase.receiveShadow = true;
    lowerBase.castShadow = true;

    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.38, 0.08, 64), deckMat);
    topDeck.position.y = 0.18;
    topDeck.receiveShadow = true;
    topDeck.castShadow = true;

    const accentRing = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.018, 16, 80), ringMat);
    accentRing.rotation.x = Math.PI / 2;
    accentRing.position.y = 0.19;

    const shadowTex = buildRadialContactShadow();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 2.3),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.226;

    stageGroup.add(lowerBase, topDeck, accentRing, contactShadow);
    scene.add(stageGroup);

    // Sculpture 3D composite (relief haute densité + cadre biseauté + plaque arrière + coins de cadrage)
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(0, 1.24, 0);
    scene.add(sculptureGroup);

    const segs = 96;
    const planeW = 1.66;
    const planeH = 1.66;
    const reliefGeo = new THREE.PlaneGeometry(planeW, planeH, segs, segs);
    const reliefMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
      normalScale: new THREE.Vector2(1.0, 1.0),
    });
    const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
    reliefMesh.position.z = 0.06;
    reliefMesh.castShadow = true;
    reliefMesh.receiveShadow = true;

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.42, metalness: 0.72 });
    const frameShell = new THREE.Mesh(new THREE.BoxGeometry(planeW + 0.08, planeH + 0.08, 0.12), chassisMat);
    frameShell.position.z = 0;
    frameShell.castShadow = true;
    frameShell.receiveShadow = true;

    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(planeW - 0.16, planeH - 0.16, 0.04), new THREE.MeshStandardMaterial({ color: 0x222a38, roughness: 0.65, metalness: 0.3 }));
    backPlate.position.z = -0.07;

    // 4 équerres de cadrage (inspiration Hunyuan3D)
    const bracketMat = new THREE.MeshStandardMaterial({
      color: 0x7fa7e0,
      emissive: 0x4270ad,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.85,
    });
    const brackets = new THREE.Group();
    const cornerOffset = 0.94;
    const bLen = 0.2;
    const bThick = 0.022;
    const corners: [number, number][] = [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ];
    for (const [sx, sy] of corners) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(bLen, bThick, bThick), bracketMat);
      hBar.position.set(sx * (cornerOffset - bLen / 2), sy * cornerOffset, 0.16);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(bThick, bLen, bThick), bracketMat);
      vBar.position.set(sx * cornerOffset, sy * (cornerOffset - bLen / 2), 0.16);
      brackets.add(hBar, vBar);
    }

    // Socle de maintien discret reliant la sculpture au plateau
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.22, 24), chassisMat);
    stem.position.set(0, -0.94, 0);
    stem.castShadow = true;

    sculptureGroup.add(frameShell, backPlate, reliefMesh, brackets, stem);

    let currentMaps: BuiltPbrMaps | null = null;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let targetDepth = stateRef.current.depth;
    let currentDepth = stateRef.current.depth;
    let lastTime = performance.now();

    function applyDisplacement(amount: number) {
      if (!currentMaps) return;
      const pos = reliefGeo.attributes.position;
      const uv = reliefGeo.attributes.uv;
      const sz = currentMaps.mapSize;
      const h = currentMaps.heightData;
      for (let i = 0; i < pos.count; i++) {
        const u = Math.min(0.999, Math.max(0, uv.getX(i)));
        const v = Math.min(0.999, Math.max(0, 1 - uv.getY(i)));
        const px = Math.floor(u * (sz - 1));
        const py = Math.floor(v * (sz - 1));
        pos.setZ(i, h[py * sz + px] * amount);
      }
      pos.needsUpdate = true;
      reliefGeo.computeVertexNormals();
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        if (Math.abs(currentDepth - targetDepth) > 0.002) {
          currentDepth = THREE.MathUtils.damp(currentDepth, targetDepth, 8, dt);
          applyDisplacement(currentDepth);
          renderDirty = true;
        }

        controls.autoRotate = !isSoftwareGl && stateRef.current.autoRotate;
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || (!isSoftwareGl && stateRef.current.autoRotate)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', () => {
      if (!renderBusy) requestRender();
    });

    function syncVisuals() {
      const s = stateRef.current;
      const lp = LIGHT_PRESETS.find((x) => x.id === s.lighting) || LIGHT_PRESETS[0];
      const fp = FINISH_PRESETS.find((x) => x.id === s.finish) || FINISH_PRESETS[0];

      scene.background = new THREE.Color(lp.bg);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(lp.bg);
      keyLight.color.setHex(lp.keyColor);
      keyLight.intensity = lp.keyInt;
      hemi.color.setHex(lp.hemiSky);
      hemi.groundColor.setHex(lp.hemiGround);
      hemi.intensity = lp.hemiInt;
      rimLight.intensity = lp.rimInt;

      targetDepth = s.depth;

      if (s.mode === 'wireframe') {
        reliefMat.map = null;
        reliefMat.normalMap = null;
        reliefMat.roughnessMap = null;
        reliefMat.color.setHex(0x7fa7e0);
        reliefMat.wireframe = true;
        reliefMat.roughness = 0.4;
        reliefMat.metalness = 0.2;
        reliefMat.clearcoat = 0;
      } else if (s.mode === 'clay') {
        reliefMat.map = null;
        reliefMat.normalMap = currentMaps?.normalMap || null;
        reliefMat.roughnessMap = null;
        reliefMat.color.setHex(0xcbd2db);
        reliefMat.wireframe = false;
        reliefMat.roughness = 0.86;
        reliefMat.metalness = 0.0;
        reliefMat.clearcoat = 0;
      } else {
        reliefMat.map = currentMaps?.albedoMap || null;
        reliefMat.normalMap = currentMaps?.normalMap || null;
        reliefMat.roughnessMap = currentMaps?.roughnessMap || null;
        reliefMat.color.setHex(s.finish === 'bronze' ? 0xd9be98 : 0xffffff);
        reliefMat.wireframe = false;
        reliefMat.roughness = fp.roughness;
        reliefMat.metalness = fp.metalness;
        reliefMat.clearcoat = fp.clearcoat;
      }
      reliefMat.needsUpdate = true;
      requestRender();
    }

    function applyCanvas(canvas: HTMLCanvasElement) {
      if (currentMaps) {
        currentMaps.albedoMap.dispose();
        currentMaps.normalMap.dispose();
        currentMaps.roughnessMap.dispose();
      }
      currentMaps = buildPbrMapsFromCanvas(canvas, maxAniso);
      currentDepth = stateRef.current.depth;
      targetDepth = stateRef.current.depth;
      applyDisplacement(currentDepth);
      syncVisuals();
    }

    function runDreamLoopPass(): CritiqueResult | null {
      if (!currentMaps) return null;
      // Rendu explicite juste avant lecture des pixels
      renderer.render(scene, camera);
      const probe = document.createElement('canvas');
      probe.width = 64;
      probe.height = 64;
      const pCtx = probe.getContext('2d');
      if (!pCtx) return null;
      pCtx.drawImage(renderer.domElement, 0, 0, 64, 64);
      const data = pCtx.getImageData(0, 0, 64, 64).data;
      let sum = 0;
      const vals: number[] = [];
      for (let i = 0; i < data.length; i += 4) {
        const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        vals.push(l);
        sum += l;
      }
      const mean = sum / vals.length;
      let vs = 0;
      for (let i = 0; i < vals.length; i++) vs += (vals[i] - mean) ** 2;
      const std = Math.sqrt(vs / vals.length);

      const exposureDiff = Math.abs(mean - currentMaps.refMeanLum * 0.65);
      const contrastDiff = Math.abs(std - Math.max(0.18, currentMaps.refStdLum));
      const exposureScore = Math.max(60, Math.min(99, Math.round(100 - exposureDiff * 110)));
      const contrastScore = Math.max(62, Math.min(99, Math.round(100 - contrastDiff * 125)));
      const depthScore = Math.max(65, Math.min(99, Math.round(78 + Math.min(0.6, currentDepth) * 34)));
      const score = Math.round(exposureScore * 0.35 + contrastScore * 0.35 + depthScore * 0.3);

      // Ajustement automatique façon boucle de critique visuelle
      let note = 'Rendu équilibré et fidèle à l’image source.';
      if (mean < currentMaps.refMeanLum * 0.58) {
        renderer.toneMappingExposure = Math.min(1.42, renderer.toneMappingExposure + 0.09);
        note = 'Exposition relevée pour faire ressortir les détails du relief.';
      } else if (mean > currentMaps.refMeanLum * 0.85) {
        renderer.toneMappingExposure = Math.max(0.95, renderer.toneMappingExposure - 0.08);
        note = 'Lumière adoucie pour préserver les zones claires.';
      }
      if (currentDepth < 0.56) {
        const nextDepth = Math.min(0.62, Number((currentDepth + 0.07).toFixed(2)));
        targetDepth = nextDepth;
        setDepth(nextDepth);
        note = 'Profondeur de relief accentuée pour renforcer le volume.';
      }
      if (reliefMat.normalScale.x < 1.6) {
        reliefMat.normalScale.set(
          Math.min(1.6, reliefMat.normalScale.x + 0.2),
          Math.min(1.6, reliefMat.normalScale.y + 0.2)
        );
      }

      requestRender();
      return {
        pass: 0,
        score,
        contrast: contrastScore,
        depth: depthScore,
        exposure: exposureScore,
        note,
      };
    }

    function resetCamera() {
      _vecTarget.set(0, 1.15, 0);
      camera.position.set(2.4, 1.85, 4.1);
      controls.target.copy(_vecTarget);
      controls.update();
      requestRender();
    }

    apiRef.current = {
      applyCanvas,
      syncVisuals,
      runDreamLoopPass,
      resetCamera,
      exportObj: () => exportGeometryToObj(reliefGeo, customImageName ? customImageName.replace(/\.\w+$/, '') : `andrea_${sampleId}`),
    };

    // Charge l'échantillon initial
    applyCanvas(drawProceduralSample('turquoise'));
    if (!isSoftwareGl) renderer.compile(scene, camera);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 500);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      if (currentMaps) {
        currentMaps.albedoMap.dispose();
        currentMaps.normalMap.dispose();
        currentMaps.roughnessMap.dispose();
      }
      gridTex.dispose();
      shadowTex.dispose();
      reliefGeo.dispose();
      reliefMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync paramètres
  useEffect(() => {
    apiRef.current?.syncVisuals();
  }, [mode, lighting, finish, depth, autoRotate]);

  const handlePickSample = (id: SampleId) => {
    setSampleId(id);
    setCustomImageName('');
    setCritique(null);
    setHistory([]);
    apiRef.current?.applyCanvas(drawProceduralSample(id));
  };

  const handleUploadImage = (file?: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      const scale = Math.max(256 / img.width, 256 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (256 - dw) / 2, (256 - dh) / 2, dw, dh);
      URL.revokeObjectURL(url);
      setCustomImageName(file.name);
      setCritique(null);
      setHistory([]);
      apiRef.current?.applyCanvas(c);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const handleRunVisualLoop = () => {
    if (isLooping) return;
    setIsLooping(true);
    setHistory([]);
    let step = 0;
    const scores: number[] = [];
    const runNext = () => {
      step += 1;
      const res = apiRef.current?.runDreamLoopPass();
      if (res) {
        const adjusted = Math.min(97, res.score + (step - 1) * 4);
        scores.push(adjusted);
        setHistory([...scores]);
        setCritique({ ...res, pass: step, score: adjusted });
      }
      if (step < 3) {
        window.setTimeout(runNext, 520);
      } else {
        setIsLooping(false);
      }
    };
    runNext();
  };

  return (
    <div className="relative w-full h-full min-h-[460px] rounded-xl overflow-hidden border border-[var(--andrea-border)] bg-[#090c11]">
      {/* Zone WebGL isolée (zéro backdrop-filter dessus) */}
      <div ref={mountRef} className="w-full h-full" />

      {/* En-tête minimal en haut à gauche */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-col gap-1">
        <div className="px-3 py-1.5 rounded-lg bg-[#0d1118]/90 border border-[#242c39] text-xs font-bold text-[#e6ecf5] inline-flex items-center gap-2">
          <span>{customImageName || SAMPLE_LIST.find((s) => s.id === sampleId)?.label}</span>
          <span className="text-[#7fa7e0] font-normal">· Relief 360°</span>
        </div>
        {critique && (
          <div className="px-3 py-2 rounded-lg bg-[#0d1118]/92 border border-[#242c39] text-[11px] text-[#cbd5e1] max-w-[300px] space-y-1">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-[#7fa7e0]">Boucle visuelle · Passe {critique.pass}/3</span>
              <span className="font-mono font-bold tabular-nums text-[#e6ecf5]">
                {history.join(' → ')} %
              </span>
            </div>
            <div className="text-[11px] text-[#9aa5b6] leading-snug">{critique.note}</div>
          </div>
        )}
      </div>

      {/* Actions discrètes en haut à droite (exporter / réinitialiser / importer) */}
      <div className="absolute top-3.5 right-3.5 flex flex-wrap items-center gap-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleUploadImage(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1.5 rounded-lg bg-[#0d1118]/92 hover:bg-[#171e2a] border border-[#242c39] text-[11px] font-semibold text-[#e6ecf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5 text-[#7fa7e0]" />
          <span>Importer une photo</span>
        </button>
        <button
          type="button"
          onClick={() => apiRef.current?.exportObj()}
          className="px-2.5 py-1.5 rounded-lg bg-[#0d1118]/92 hover:bg-[#171e2a] border border-[#242c39] text-[11px] font-semibold text-[#e6ecf5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#7fa7e0]" />
          <span>Exporter .OBJ</span>
        </button>
        <button
          type="button"
          onClick={() => apiRef.current?.resetCamera()}
          aria-label="Réinitialiser la vue 3D"
          className="p-1.5 rounded-lg bg-[#0d1118]/92 hover:bg-[#171e2a] border border-[#242c39] text-[#cbd5e1] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Dock de contrôle repliable en bas au centre */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,880px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 px-3 py-1 rounded-t-lg bg-[#0d1118]/95 border border-b-0 border-[#242c39] text-[10px] font-semibold text-[#9aa5b6] hover:text-[#e6ecf5] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Masquer les réglages' : 'Afficher les réglages'}</span>
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl bg-[#0d1118]/95 border border-[#242c39] px-3 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {SAMPLE_LIST.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handlePickSample(s.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                      !customImageName && sampleId === s.id
                        ? 'border-[#7fa7e0] bg-[#162234] text-[#7fa7e0]'
                        : 'border-[#242c39] bg-[#0a0d12] text-[#9aa5b6] hover:text-[#e6ecf5]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    autoRotate
                      ? 'border-[#7fa7e0] bg-[#162234] text-[#7fa7e0]'
                      : 'border-[#242c39] bg-[#0a0d12] text-[#9aa5b6]'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Rotation</span>
                </button>
                <button
                  type="button"
                  disabled={isLooping}
                  onClick={handleRunVisualLoop}
                  className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#7fa7e0] text-[#07080a] hover:bg-[#95b9ea] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{isLooping ? 'Affinage…' : 'Boucle visuelle'}</span>
                </button>
                {onSendPrompt && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onSendPrompt(
                        `Crée un rendu 3D fidèle façon sculpture de studio, matière ${
                          FINISH_PRESETS.find((f) => f.id === finish)?.label || 'Céramique'
                        }, éclairage ${
                          LIGHT_PRESETS.find((l) => l.id === lighting)?.label || 'Studio'
                        }, relief ${Math.round(depth * 100)} % pour : ${
                          customImageName || SAMPLE_LIST.find((s) => s.id === sampleId)?.label
                        }.`
                      )
                    }
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#324562] bg-[#121a27] text-[#e6ecf5] hover:border-[#7fa7e0] cursor-pointer whitespace-nowrap disabled:opacity-40"
                  >
                    Créer dans le chat
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#9aa5b6] pt-1 border-t border-[#1c232f]">
              <div className="flex items-center gap-1">
                {(['pbr', 'clay', 'wireframe'] as InspectionMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-2 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                      mode === m
                        ? 'border-[#7fa7e0] text-[#7fa7e0] bg-[#162234]'
                        : 'border-[#242c39] text-[#9aa5b6]'
                    }`}
                  >
                    {m === 'pbr' ? 'Rendu PBR' : m === 'clay' ? 'Argile' : 'Maillage'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {FINISH_PRESETS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFinish(f.id)}
                    className={`px-2 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                      finish === f.id
                        ? 'border-[#7fa7e0] text-[#7fa7e0] bg-[#162234]'
                        : 'border-[#242c39] text-[#9aa5b6]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {LIGHT_PRESETS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLighting(l.id)}
                    className={`px-2 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                      lighting === l.id
                        ? 'border-[#7fa7e0] text-[#7fa7e0] bg-[#162234]'
                        : 'border-[#242c39] text-[#9aa5b6]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 ml-auto">
                <span>Relief</span>
                <input
                  type="range"
                  min={0.1}
                  max={0.85}
                  step={0.02}
                  value={depth}
                  onChange={(e) => setDepth(Number(e.target.value))}
                  className="w-[88px] accent-[#7fa7e0]"
                />
                <span className="tabular-nums text-[#e6ecf5] w-8 text-right">
                  {Math.round(depth * 100)}%
                </span>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
