import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ASSETS, getPhotoById } from '../../config/assets';
import { useTheme } from '../../context/ThemeContext';
import {
  BALLOON_ROUTE_STOPS,
  COFFEE_SPOT,
  ISLAND_CANVASES,
  ISLAND_MISSIONS,
  RELAX_SPOT,
  type IslandCanvasSpot,
  type IslandMission,
  type MissionId,
} from './missionData';
import type { CoffeeBrewPhase } from './CoffeeBuilderPanel';

export interface MoveInput {
  x: number;
  z: number;
}

export type CakeStage3D = 'unlit' | 'lit' | 'blown' | 'sliced';
export type CakeGagPhase = 'none' | 'grab-slice' | 'smudge-face' | 'done';
export type BalloonPhase3D = 'idle' | 'rising' | 'cruising' | 'landing';

interface IslandWorldSceneProps {
  completedMissions: readonly string[];
  unlockedCanvasIds: readonly string[];
  nearbyMissionId: MissionId | null;
  zoomedCanvas: IslandCanvasSpot | null;
  zoomedStationId: 'cake-cut' | 'gift-scratch' | 'coffee-bar' | null;
  cakeStage: CakeStage3D;
  cakeGagPhase: CakeGagPhase;
  hasFaceIcing: boolean;
  isDancingOnFloor: boolean;
  isRelaxing: boolean;
  isMusicPlaying: boolean;
  coffeeBrewPhase: CoffeeBrewPhase;
  jumpSignal: number;
  giftOpened: boolean;
  balloonPhase: BalloonPhase3D;
  balloonCityIndex: number;
  flightThrustActive: boolean;
  flightLegProgress: number;
  cloudWipeProgress: number;
  showCityTerrain: boolean;
  moveInputRef: React.MutableRefObject<MoveInput>;
  walkTargetRef: React.MutableRefObject<[number, number] | null>;
  onNearbyChange: (missionId: MissionId | null) => void;
  onNearbyCanvasChange: (canvas: IslandCanvasSpot | null) => void;
  onNearbyCoffeeChange: (nearCoffee: boolean) => void;
  onSelectBeacon: (mission: IslandMission) => void;
  onSelectCanvas: (canvas: IslandCanvasSpot) => void;
  onSelectRelax: () => void;
  onSelectCoffee: () => void;
  onEnterRelax: () => void;
  onExitRelax: () => void;
  onBalloonLanded?: () => void;
}

const ISLAND_RADIUS = 19.2;

const contactShadowTexCache: { dark: THREE.CanvasTexture | null; light: THREE.CanvasTexture | null } = {
  dark: null,
  light: null,
};
function getContactShadowTexture(isDark = true): THREE.CanvasTexture {
  const key = isDark ? 'dark' : 'light';
  const existing = contactShadowTexCache[key];
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    if (isDark) {
      g.addColorStop(0, 'rgba(7, 9, 24, 0.84)');
      g.addColorStop(0.45, 'rgba(9, 12, 28, 0.52)');
      g.addColorStop(0.78, 'rgba(12, 16, 36, 0.16)');
      g.addColorStop(1, 'rgba(12, 16, 36, 0)');
    } else {
      g.addColorStop(0, 'rgba(56, 66, 118, 0.46)');
      g.addColorStop(0.45, 'rgba(78, 88, 140, 0.25)');
      g.addColorStop(0.78, 'rgba(104, 114, 165, 0.08)');
      g.addColorStop(1, 'rgba(104, 114, 165, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  contactShadowTexCache[key] = tex;
  return tex;
}

const meadowGrassTexCache: { dark: THREE.CanvasTexture | null; light: THREE.CanvasTexture | null } = {
  dark: null,
  light: null,
};
function getMeadowGrassTexture(isDark = true): THREE.CanvasTexture {
  const key = isDark ? 'dark' : 'light';
  const existing = meadowGrassTexCache[key];
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isDark ? '#263c35' : '#6d9276';
    ctx.fillRect(0, 0, 256, 256);
    const patches: [number, number, number, string][] = isDark
      ? [
          [40, 48, 56, 'rgba(54, 82, 72, 0.44)'],
          [148, 36, 48, 'rgba(26, 44, 38, 0.5)'],
          [205, 134, 60, 'rgba(58, 86, 75, 0.4)'],
          [96, 178, 56, 'rgba(30, 48, 42, 0.45)'],
          [182, 218, 46, 'rgba(50, 76, 66, 0.4)'],
          [28, 200, 44, 'rgba(64, 90, 78, 0.34)'],
        ]
      : [
          [40, 48, 56, 'rgba(131, 168, 139, 0.46)'],
          [148, 36, 48, 'rgba(90, 126, 100, 0.42)'],
          [205, 134, 60, 'rgba(138, 174, 146, 0.42)'],
          [96, 178, 56, 'rgba(96, 132, 106, 0.38)'],
          [182, 218, 46, 'rgba(124, 160, 132, 0.42)'],
          [28, 200, 44, 'rgba(146, 180, 152, 0.38)'],
        ];
    for (const [px, py, r, fill] of patches) {
      const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
      grad.addColorStop(0, fill);
      grad.addColorStop(1, isDark ? 'rgba(38, 60, 53, 0)' : 'rgba(109, 146, 118, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 540; i += 1) {
      const gx = (i * 73) % 256;
      const gy = (i * 139) % 256;
      ctx.fillStyle = isDark
        ? i % 5 === 0
          ? 'rgba(145, 165, 152, 0.16)'
          : i % 3 === 0
            ? 'rgba(20, 32, 28, 0.28)'
            : 'rgba(68, 98, 86, 0.24)'
        : i % 5 === 0
          ? 'rgba(247, 240, 224, 0.26)'
          : i % 3 === 0
            ? 'rgba(72, 106, 82, 0.24)'
            : 'rgba(154, 186, 158, 0.26)';
      ctx.fillRect(gx, gy, i % 4 === 0 ? 2 : 1, i % 2 === 0 ? 4 : 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  meadowGrassTexCache[key] = tex;
  return tex;
}

const stoneSurfaceTexCache: { dark: THREE.CanvasTexture | null; light: THREE.CanvasTexture | null } = {
  dark: null,
  light: null,
};
function getStoneSurfaceTexture(isDark = true): THREE.CanvasTexture {
  const key = isDark ? 'dark' : 'light';
  const existing = stoneSurfaceTexCache[key];
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isDark ? '#382f4c' : '#e4d8c8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 380; i += 1) {
      const sx = (i * 97) % 256;
      const sy = (i * 61) % 256;
      const sw = 4 + (i % 7);
      ctx.fillStyle = isDark
        ? i % 3 === 0
          ? 'rgba(84, 72, 104, 0.3)'
          : i % 2 === 0
            ? 'rgba(38, 30, 52, 0.34)'
            : 'rgba(136, 112, 132, 0.16)'
        : i % 3 === 0
          ? 'rgba(255, 250, 240, 0.5)'
          : i % 2 === 0
            ? 'rgba(182, 164, 146, 0.32)'
            : 'rgba(210, 178, 184, 0.24)';
      ctx.fillRect(sx, sy, sw, 2 + (i % 4));
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  stoneSurfaceTexCache[key] = tex;
  return tex;
}

const timberTexCache: { dark: THREE.CanvasTexture | null; light: THREE.CanvasTexture | null } = {
  dark: null,
  light: null,
};
function getTimberTexture(isDark = true): THREE.CanvasTexture {
  const key = isDark ? 'dark' : 'light';
  const existing = timberTexCache[key];
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isDark ? '#5d4235' : '#b88868';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      ctx.fillStyle = isDark
        ? y % 32 === 0
          ? 'rgba(40, 26, 20, 0.34)'
          : 'rgba(116, 86, 68, 0.24)'
        : y % 32 === 0
          ? 'rgba(148, 104, 78, 0.3)'
          : 'rgba(242, 214, 194, 0.32)';
      ctx.fillRect(0, y, 128, 2);
      for (let g = 0; g < 16; g += 1) {
        const gx = (g * 43 + y * 5) % 128;
        ctx.fillStyle = isDark ? 'rgba(65, 45, 36, 0.28)' : 'rgba(154, 110, 84, 0.24)';
        ctx.fillRect(gx, y + 3 + (g % 9), 12 + (g % 16), 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  timberTexCache[key] = tex;
  return tex;
}

function PastelSkyDome({ visible, isDark }: { visible: boolean; isDark: boolean }) {
  const skyTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      if (isDark) {
        grad.addColorStop(0, '#0d0a1c');
        grad.addColorStop(0.38, '#181333');
        grad.addColorStop(0.56, '#291c42');
        grad.addColorStop(0.72, '#38223d');
        grad.addColorStop(1, '#14122b');
      } else {
        grad.addColorStop(0, '#7fa2b4');
        grad.addColorStop(0.36, '#bfd0d8');
        grad.addColorStop(0.56, '#f1dfd9');
        grad.addColorStop(0.72, '#f9f0e2');
        grad.addColorStop(1, '#d8e0de');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [isDark]);

  useEffect(() => () => skyTex.dispose(), [skyTex]);

  return (
    <mesh visible={visible} scale={[-1, 1, 1]}>
      <sphereGeometry args={[124, 24, 16]} />
      <meshBasicMaterial map={skyTex} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

function SoftContactShadow({
  position = [0, 0.014, 0],
  radiusX = 1,
  radiusZ = 1,
  opacity = 0.45,
  isDark = true,
}: {
  position?: [number, number, number];
  radiusX?: number;
  radiusZ?: number;
  opacity?: number;
  isDark?: boolean;
}) {
  const tex = useMemo(() => getContactShadowTexture(isDark), [isDark]);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[radiusX * 2, radiusZ * 2, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </mesh>
  );
}

function LabelSprite({
  text,
  position,
  scale = [2.6, 0.56, 1],
  borderColor = '#fbbf24',
  isDark = true,
}: {
  text: string;
  position: [number, number, number];
  scale?: [number, number, number];
  borderColor?: string;
  isDark?: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const r = 44;
      const w = canvas.width - 16;
      const h = canvas.height - 16;
      const x = 8;
      const y = 8;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();

      ctx.fillStyle = isDark ? 'rgba(22, 16, 38, 0.95)' : 'rgba(253, 248, 240, 0.97)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      ctx.fillStyle = isDark ? '#f7efe6' : '#231a16';
      ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, borderColor, isDark]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <sprite position={position} scale={scale}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
}

function useImageTexture(src: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      src,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTexture((prev) => {
          prev?.dispose();
          return loaded;
        });
      },
      undefined,
      () => {
        // Safe fallback
      }
    );
    return () => {
      cancelled = true;
    };
  }, [src]);

  return texture;
}

function DriftingFireflies({ isDark = true }: { isDark?: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);

  const glowMap = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255, 250, 240, 1)');
      grad.addColorStop(0.35, 'rgba(246, 212, 165, 0.8)');
      grad.addColorStop(0.75, 'rgba(229, 179, 202, 0.24)');
      grad.addColorStop(1, 'rgba(229, 179, 202, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => glowMap.dispose(), [glowMap]);

  const { positions, basePositions, colors, phases } = useMemo(() => {
    const count = 48;
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    const palette = [
      new THREE.Color('#f5cf86'),
      new THREE.Color('#df92aa'),
      new THREE.Color('#fff3d6'),
      new THREE.Color('#b8c4e6'),
    ];

    for (let i = 0; i < count; i += 1) {
      const angle = i * 2.39996;
      const radius = 2.4 + ((i * 11) % 19) * 0.56;
      const bx = Math.cos(angle) * radius;
      const by = 0.85 + ((i * 7) % 13) * 0.28;
      const bz = Math.sin(angle) * radius;
      pos[i * 3] = bx;
      pos[i * 3 + 1] = by;
      pos[i * 3 + 2] = bz;
      base[i * 3] = bx;
      base[i * 3 + 1] = by;
      base[i * 3 + 2] = bz;

      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      ph[i] = i * 0.63;
    }

    return { positions: pos, basePositions: base, colors: col, phases: ph };
  }, []);

  useFrame(({ clock }) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const t = clock.getElapsedTime();
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < phases.length; i += 1) {
      const ph = phases[i];
      attr.setX(i, basePositions[i * 3] + Math.cos(t * 0.48 + ph) * 0.42);
      attr.setY(i, basePositions[i * 3 + 1] + Math.sin(t * 0.88 + ph) * 0.24);
      attr.setZ(i, basePositions[i * 3 + 2] + Math.sin(t * 0.42 + ph * 1.3) * 0.42);
    }
    attr.needsUpdate = true;
    const mat = pts.material as THREE.PointsMaterial;
    mat.opacity = (isDark ? 0.88 : 0.52) + Math.sin(t * 1.8) * 0.12;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowMap}
        size={isDark ? 0.62 : 0.38}
        vertexColors
        transparent
        opacity={isDark ? 0.94 : 0.6}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

/* Cozy Little Twinkling Fairy & Ground String Lights Visible in Night Dark Mode */
function NightFairyLights({ visible }: { visible: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);

  const glowMap = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
      grad.addColorStop(0, 'rgba(255, 250, 235, 1)');
      grad.addColorStop(0.22, 'rgba(248, 213, 146, 0.92)');
      grad.addColorStop(0.55, 'rgba(224, 154, 178, 0.35)');
      grad.addColorStop(1, 'rgba(224, 154, 178, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => glowMap.dispose(), [glowMap]);

  const { positions, colors } = useMemo(() => {
    const pts: [number, number, number][] = [];
    // 1. Soft ring of little lights bordering the central stone plaza
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      pts.push([Math.cos(a) * 3.42, 0.44 + (i % 2) * 0.08, Math.sin(a) * 3.42]);
    }
    // 2. Little warm garden lights nestled along the outer meadow paths & flower border
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2 + 0.15;
      const r = 11.4 + (i % 3) * 1.9;
      pts.push([Math.cos(a) * r, 0.5 + (i % 3) * 0.14, Math.sin(a) * r]);
    }
    // 3. Tiny fairy lights tucked in tree canopies around the island perimeter
    const trees: [number, number, number][] = [
      [-17.4, 2.1, -10.8],
      [17.2, 2.0, -9.8],
      [-18.2, 2.0, 2.4],
      [17.8, 2.2, 2.0],
      [-15.8, 1.9, 12.2],
      [15.2, 2.0, 12.6],
    ];
    trees.forEach(([tx, ty, tz], tIdx) => {
      for (let k = 0; k < 4; k += 1) {
        const ang = k * 1.57 + tIdx;
        pts.push([tx + Math.cos(ang) * 0.88, ty + (k % 2) * 0.45, tz + Math.sin(ang) * 0.88]);
      }
    });

    const pos = new Float32Array(pts.length * 3);
    const col = new Float32Array(pts.length * 3);
    const palette = [
      new THREE.Color('#fae2aa'),
      new THREE.Color('#f0c27d'),
      new THREE.Color('#e8a3b8'),
      new THREE.Color('#fff5e0'),
    ];
    pts.forEach(([x, y, z], i) => {
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    });
    return { positions: pos, colors: col };
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current || !visible) return;
    const t = clock.getElapsedTime();
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = 0.82 + Math.sin(t * 2.4) * 0.15;
    mat.size = 0.56 + Math.sin(t * 1.9) * 0.08;
  });

  if (!visible) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowMap}
        size={0.58}
        vertexColors
        transparent
        opacity={0.92}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function StarfieldAndConstellations({
  balloonPhase,
  isDark,
}: {
  balloonPhase: BalloonPhase3D;
  isDark: boolean;
}) {
  const driftStarsRef = useRef<THREE.Points>(null);

  const starPositions = useMemo(() => {
    const count = 260;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      const r = 34 + Math.random() * 14;
      arr[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      arr[i * 3 + 1] = 10 + Math.cos(phi) * r * 0.72;
      arr[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    return arr;
  }, []);

  const driftStarData = useMemo(() => {
    const count = 150;
    const pos = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 8 + Math.random() * 22;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = 2 + Math.random() * 28;
      pos[i * 3 + 2] = Math.sin(angle) * radius - 4;
      speeds[i] = 0.75 + Math.random() * 0.85;
    }
    return { pos, speeds, count };
  }, []);

  // Sagittarius constellation asterism overhead + celestial crown arc for Balloon Flight
  const sagittariusLine = useMemo(() => {
    const pts = [
      new THREE.Vector3(-14, 17.8, -36),
      new THREE.Vector3(-9, 19.6, -34.5),
      new THREE.Vector3(-4, 18.6, -35.5),
      new THREE.Vector3(-5.8, 16.6, -36),
      new THREE.Vector3(-14, 17.8, -36),
      new THREE.Vector3(-9, 19.6, -34.5),
      new THREE.Vector3(-6.2, 20.6, -33.5),
      new THREE.Vector3(0.5, 20.0, -34),
      new THREE.Vector3(5.2, 18.2, -35),
      new THREE.Vector3(11.5, 19.4, -33.5),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.78 });
    return new THREE.Line(geo, mat);
  }, []);

  const sagittariusStars = useMemo(
    () =>
      [
        [-14, 17.8, -36],
        [-9, 19.6, -34.5],
        [-4, 18.6, -35.5],
        [-5.8, 16.6, -36],
        [-6.2, 20.6, -33.5],
        [0.5, 20.0, -34],
        [5.2, 18.2, -35],
        [11.5, 19.4, -33.5],
      ] as [number, number, number][],
    []
  );

  useFrame((_, delta) => {
    const pts = driftStarsRef.current;
    if (!pts) return;
    const dt = Math.min(delta, 0.05);
    let flowSpeed = 0.15;
    if (balloonPhase === 'rising') flowSpeed = 4.6;
    else if (balloonPhase === 'cruising') flowSpeed = 1.6;
    else if (balloonPhase === 'landing') flowSpeed = -3.2;

    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < driftStarData.count; i += 1) {
      let y = attr.getY(i) - flowSpeed * driftStarData.speeds[i] * dt;
      if (y < 1.5) y += 28;
      if (y > 29.5) y -= 28;
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  useEffect(() => {
    const mat = sagittariusLine.material as THREE.LineBasicMaterial;
    mat.opacity = balloonPhase !== 'idle' ? 0.85 : isDark ? 0.48 : 0.14;
  }, [balloonPhase, isDark, sagittariusLine]);

  useEffect(() => {
    return () => {
      sagittariusLine.geometry.dispose();
      (sagittariusLine.material as THREE.Material).dispose();
    };
  }, [sagittariusLine]);

  return (
    <group visible={isDark || balloonPhase !== 'idle'}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.26} color="#fbbf24" transparent opacity={0.9} />
      </points>
      <points ref={driftStarsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[driftStarData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.24} color="#f9a8d4" transparent opacity={0.85} depthWrite={false} />
      </points>
      <primitive object={sagittariusLine} />
      {sagittariusStars.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.18, 8, 8]} />
          <meshBasicMaterial color={idx % 2 === 0 ? '#fbbf24' : '#f472b6'} />
        </mesh>
      ))}
    </group>
  );
}

function StorybookTree({
  position,
  canopyColors,
  scale = 1,
  variant = 0,
  isDark,
}: {
  position: [number, number, number];
  canopyColors: readonly [string, string, string];
  scale?: number;
  variant?: number;
  isDark: boolean;
}) {
  const crownRef = useRef<THREE.Group>(null);
  const phase = useMemo(() => position[0] * 0.45 + position[2] * 0.35, [position]);
  const trunkLean = variant % 2 === 0 ? 0.035 : -0.035;

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.getElapsedTime();
    const gust = Math.sin(t * 0.42 + phase * 0.7) * 0.5 + 0.5;
    crownRef.current.rotation.z =
      Math.sin(t * 0.85 + phase) * (0.026 + gust * 0.014) +
      Math.sin(t * 1.9 + phase * 1.7) * 0.008;
    crownRef.current.rotation.x =
      Math.cos(t * 0.72 + phase) * (0.018 + gust * 0.01) +
      Math.cos(t * 1.65 + phase) * 0.006;
  });

  return (
    <group position={position} scale={scale} rotation={[0, variant * 1.15, 0]}>
      <SoftContactShadow position={[0, 0.06, 0]} radiusX={1.15} radiusZ={1.08} opacity={isDark ? 0.48 : 0.32} isDark={isDark} />

      {/* Natural Flared Root Buttresses + Bark Trunk & Secondary Fork */}
      {[0, 2.1, 4.2].map((ang, rIdx) => (
        <mesh
          key={rIdx}
          position={[Math.cos(ang) * 0.17, 0.14, Math.sin(ang) * 0.17]}
          rotation={[Math.sin(ang) * 0.42, 0, -Math.cos(ang) * 0.42]}
          castShadow
        >
          <cylinderGeometry args={[0.045, 0.095, 0.36, 7]} />
          <meshStandardMaterial color={isDark ? '#45352e' : '#7b5f52'} roughness={0.92} metalness={0} />
        </mesh>
      ))}
      <mesh position={[0, 0.78, 0]} rotation={[0, 0, trunkLean]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.25, 1.56, 10]} />
        <meshStandardMaterial color={isDark ? '#513f36' : '#8a6b5d'} roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[0.2, 1.14, 0.06]} rotation={[0.08, 0, -0.48]} castShadow>
        <cylinderGeometry args={[0.05, 0.095, 0.7, 8]} />
        <meshStandardMaterial color={isDark ? '#57433a' : '#947465'} roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[-0.18, 1.24, -0.07]} rotation={[-0.12, 0, 0.52]} castShadow>
        <cylinderGeometry args={[0.042, 0.082, 0.58, 7]} />
        <meshStandardMaterial color={isDark ? '#4a3932' : '#7d6054'} roughness={0.9} metalness={0} />
      </mesh>

      {/* Sculpted Multi-Lobe Foliage Canopy Crown */}
      <group ref={crownRef} position={[0, 1.32, 0]}>
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.84, 1]} />
          <meshStandardMaterial color={canopyColors[0]} roughness={0.86} metalness={0} />
        </mesh>
        <mesh position={[-0.4, 0.18, 0.26]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.56, 1]} />
          <meshStandardMaterial color={canopyColors[1]} roughness={0.85} metalness={0} />
        </mesh>
        <mesh position={[0.42, 0.62, -0.14]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.54, 1]} />
          <meshStandardMaterial color={canopyColors[2]} roughness={0.82} metalness={0} />
        </mesh>
        <mesh position={[-0.12, 0.86, 0.16]} castShadow>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshStandardMaterial color={canopyColors[2]} roughness={0.8} metalness={0} />
        </mesh>
      </group>
    </group>
  );
}

function SageBush({
  position,
  scale = 1,
  withBlossoms = false,
  isDark,
}: {
  position: [number, number, number];
  scale?: number;
  withBlossoms?: boolean;
  isDark: boolean;
}) {
  const bushRef = useRef<THREE.Group>(null);
  const phase = useMemo(() => position[0] * 0.52 - position[2] * 0.4, [position]);

  useFrame(({ clock }) => {
    if (!bushRef.current) return;
    const t = clock.getElapsedTime();
    bushRef.current.rotation.z =
      Math.sin(t * 1.05 + phase) * 0.032 + Math.sin(t * 2.15 + phase) * 0.01;
    bushRef.current.rotation.x = Math.cos(t * 0.85 + phase) * 0.022;
  });

  return (
    <group position={position} scale={scale}>
      <SoftContactShadow position={[0, 0.014, 0]} radiusX={0.62} radiusZ={0.56} opacity={isDark ? 0.42 : 0.3} isDark={isDark} />
      <group ref={bushRef}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshStandardMaterial color={isDark ? '#344f44' : '#658a6f'} roughness={0.88} metalness={0} />
        </mesh>
        <mesh position={[0.29, 0.19, 0.14]} castShadow>
          <icosahedronGeometry args={[0.31, 1]} />
          <meshStandardMaterial color={isDark ? '#466456' : '#7ea286'} roughness={0.86} metalness={0} />
        </mesh>
        <mesh position={[-0.26, 0.17, -0.1]} castShadow>
          <icosahedronGeometry args={[0.29, 1]} />
          <meshStandardMaterial color={isDark ? '#283f35' : '#52765b'} roughness={0.9} metalness={0} />
        </mesh>
        <mesh position={[-0.08, 0.34, 0.22]} castShadow>
          <icosahedronGeometry args={[0.24, 1]} />
          <meshStandardMaterial color={isDark ? '#3e5b4e' : '#709479'} roughness={0.86} metalness={0} />
        </mesh>
        {withBlossoms &&
          [
            [-0.14, 0.44, 0.16],
            [0.24, 0.34, 0.22],
            [0.08, 0.48, -0.06],
          ].map(([fx, fy, fz], bIdx) => (
            <mesh key={bIdx} position={[fx, fy, fz]}>
              <dodecahedronGeometry args={[0.055, 0]} />
              <meshStandardMaterial
                color={bIdx === 1 ? '#f0ced8' : '#cf7f98'}
                emissive={isDark ? '#882c4d' : '#b86880'}
                emissiveIntensity={isDark ? 0.2 : 0.08}
                roughness={0.72}
              />
            </mesh>
          ))}
      </group>
    </group>
  );
}

function IslandPathLanterns({ isDark }: { isDark: boolean }) {
  const glassRefs = useRef<(THREE.Mesh | null)[]>([]);
  // Minimal airy perimeter lantern posts leaving central lawn wide open
  const lanternCoords: [number, number][] = useMemo(
    () => [
      [-9.2, -5.2],
      [9.4, -5.4],
      [10.2, 3.8],
      [-8.4, 8.2],
      [0.2, 10.6],
      [6.2, -0.2],
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < lanternCoords.length; i += 1) {
      const m = glassRefs.current[i];
      if (!m) continue;
      const mat = m.material as THREE.MeshStandardMaterial;
      const base = isDark ? 0.68 : 0.24;
      mat.emissiveIntensity =
        base + Math.sin(t * 2.1 + i * 0.9) * 0.08 + Math.sin(t * 5.3 + i * 1.7) * 0.03;
    }
  });

  return (
    <group>
      {lanternCoords.map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 0.35, lz]}>
          <SoftContactShadow position={[0, 0.012, 0]} radiusX={0.26} radiusZ={0.26} opacity={isDark ? 0.44 : 0.3} isDark={isDark} />
          <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.085, 0.115, 0.07, 8]} />
            <meshStandardMaterial color={isDark ? '#48405c' : '#d5c7b8'} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.31, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.04, 0.52, 8]} />
            <meshStandardMaterial color={isDark ? '#362f47' : '#8a7a70'} roughness={0.62} metalness={0.14} />
          </mesh>
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.065, 0.045, 0.04, 8]} />
            <meshStandardMaterial color="#d9ae6c" metalness={0.5} roughness={0.32} />
          </mesh>
          <mesh
            ref={(el) => {
              glassRefs.current[idx] = el;
            }}
            position={[0, 0.65, 0]}
          >
            <cylinderGeometry args={[0.086, 0.072, 0.16, 6]} />
            <meshStandardMaterial
              color={isDark ? '#f8dfba' : '#fff5e2'}
              emissive={isDark ? '#d99f54' : '#e8c488'}
              emissiveIntensity={isDark ? 0.68 : 0.22}
              roughness={0.36}
            />
          </mesh>
          <mesh position={[0, 0.76, 0]} castShadow>
            <coneGeometry args={[0.135, 0.085, 6]} />
            <meshStandardMaterial color={isDark ? '#4c4161' : '#a8969e'} roughness={0.62} metalness={0.14} />
          </mesh>
          <mesh position={[0, 0.82, 0]}>
            <sphereGeometry args={[0.024, 8, 6]} />
            <meshStandardMaterial color="#e5b869" metalness={0.55} roughness={0.28} />
          </mesh>
          {isDark && idx % 2 === 0 && (
            <pointLight position={[0, 0.7, 0]} color="#f5cfa0" intensity={0.72} distance={6.5} />
          )}
        </group>
      ))}
    </group>
  );
}

function DistantSikandrabadLandmark({ isDark }: { isDark: boolean }) {
  return (
    <group position={[-1.4, 0.35, -17.6]}>
      <mesh position={[-1.4, 0.75, 0]} castShadow>
        <boxGeometry args={[2.1, 1.5, 1.7]} />
        <meshStandardMaterial color={isDark ? '#4a3e60' : '#ece2d4'} roughness={0.82} />
      </mesh>
      <mesh position={[-1.4, 1.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.75, 1.0, 4]} />
        <meshStandardMaterial color={isDark ? '#9c526b' : '#c98296'} roughness={0.78} />
      </mesh>
      <mesh position={[-1.4, 0.45, 0.86]}>
        <boxGeometry args={[0.45, 0.85, 0.05]} />
        <meshStandardMaterial
          color="#e8c488"
          emissive="#d49c54"
          emissiveIntensity={isDark ? 0.62 : 0.18}
          roughness={0.55}
        />
      </mesh>

      <mesh position={[1.7, 0.7, 0.2]} castShadow>
        <boxGeometry args={[2.3, 1.4, 1.6]} />
        <meshStandardMaterial color={isDark ? '#3a466b' : '#b8c8d4'} roughness={0.8} />
      </mesh>
      <mesh position={[1.7, 1.55, 0.2]}>
        <boxGeometry args={[2.45, 0.28, 1.75]} />
        <meshStandardMaterial
          color={isDark ? '#d9a45b' : '#d6ae6c'}
          emissive={isDark ? '#b58143' : '#b88b48'}
          emissiveIntensity={isDark ? 0.25 : 0.1}
          roughness={0.6}
        />
      </mesh>

      <LabelSprite
        text="🏠 Sikandrabad · Home & Sudiksha Pathology Center"
        position={[0.15, 2.8, 0]}
        scale={[5.2, 0.9, 1]}
        borderColor={isDark ? '#e8c488' : '#7b5848'}
        isDark={isDark}
      />
    </group>
  );
}

function SteppingStonePath({
  from,
  to,
  isDark,
}: {
  from: [number, number];
  to: [number, number];
  isDark: boolean;
}) {
  const stones = useMemo(() => {
    const steps = 4;
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const arr: { x: number; z: number; rotY: number; rad: number }[] = [];
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const offset = Math.sin(i * 1.9 + from[0]) * 0.14;
      arr.push({
        x: from[0] + dx * t + nx * offset,
        z: from[1] + dz * t + nz * offset,
        rotY: i * 1.15 + from[1] * 0.4,
        rad: 0.32 + (i % 2) * 0.05,
      });
    }
    return arr;
  }, [from, to]);

  const stoneTex = useMemo(() => getStoneSurfaceTexture(isDark), [isDark]);

  return (
    <group>
      {stones.map((s, idx) => (
        <group key={idx} position={[s.x, 0.34, s.z]}>
          <SoftContactShadow position={[0, 0.004, 0]} radiusX={s.rad + 0.08} radiusZ={s.rad + 0.08} opacity={isDark ? 0.34 : 0.24} isDark={isDark} />
          <mesh position={[0, 0.018, 0]} rotation={[0, s.rotY, 0]} receiveShadow>
            <cylinderGeometry args={[s.rad * 0.94, s.rad * 1.04, 0.036, 7]} />
            <meshStandardMaterial
              map={stoneTex}
              color={
                isDark
                  ? idx % 2 === 0
                    ? '#6c627d'
                    : '#85717e'
                  : idx % 2 === 0
                    ? '#e8dccb'
                    : '#efe1da'
              }
              roughness={0.82}
              metalness={0.03}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function IslandTerrain({ isDark }: { isDark: boolean }) {
  const grassTex = useMemo(() => getMeadowGrassTexture(isDark), [isDark]);
  const stoneTex = useMemo(() => getStoneSurfaceTexture(isDark), [isDark]);
  const shoreFoamRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!shoreFoamRef.current) return;
    const t = clock.getElapsedTime();
    const wave = 1 + Math.sin(t * 0.9) * 0.014;
    shoreFoamRef.current.scale.set(wave, wave, 1);
  });

  const treeConfigs: {
    pos: [number, number, number];
    palette: readonly [string, string, string];
    scale: number;
    variant: number;
  }[] = useMemo(
    () =>
      isDark
        ? [
            { pos: [-17.4, 0.3, -10.8], palette: ['#2a463c', '#3c5d50', '#517365'], scale: 1.1, variant: 0 },
            { pos: [17.2, 0.3, -9.8], palette: ['#324e45', '#456659', '#5a7e6f'], scale: 0.98, variant: 1 },
            { pos: [-18.2, 0.3, 2.4], palette: ['#264137', '#37574a', '#4c6d5f'], scale: 1.04, variant: 2 },
            { pos: [17.8, 0.3, 2.0], palette: ['#324e45', '#456659', '#5a7e6f'], scale: 1.12, variant: 3 },
            { pos: [-15.8, 0.3, 12.2], palette: ['#2a463c', '#3c5d50', '#517365'], scale: 0.94, variant: 4 },
            { pos: [15.2, 0.3, 12.6], palette: ['#324e45', '#456659', '#5a7e6f'], scale: 1.02, variant: 5 },
          ]
        : [
            { pos: [-17.4, 0.3, -10.8], palette: ['#557a61', '#6d9379', '#8bae95'], scale: 1.1, variant: 0 },
            { pos: [17.2, 0.3, -9.8], palette: ['#5d8268', '#759b80', '#94b59d'], scale: 0.98, variant: 1 },
            { pos: [-18.2, 0.3, 2.4], palette: ['#4f745b', '#668b72', '#83a58d'], scale: 1.04, variant: 2 },
            { pos: [17.8, 0.3, 2.0], palette: ['#5d8268', '#759b80', '#94b59d'], scale: 1.12, variant: 3 },
            { pos: [-15.8, 0.3, 12.2], palette: ['#557a61', '#6d9379', '#8bae95'], scale: 0.94, variant: 4 },
            { pos: [15.2, 0.3, 12.6], palette: ['#5d8268', '#759b80', '#94b59d'], scale: 1.02, variant: 5 },
          ],
    [isDark]
  );

  const bushPositions: [number, number, number, number, boolean][] = [
    [-15.4, 0.35, -4.4, 0.95, true],
    [15.6, 0.35, -3.8, 1.05, false],
    [-4.2, 0.35, -16.2, 0.92, true],
    [4.4, 0.35, 16.4, 0.86, false],
  ];

  // Gentle meadow contour berms tucked strictly behind the distant back rim (never overlapping Dance Floor or any station)
  const meadowMounds: { x: number; z: number; sx: number; sy: number; sz: number; color: string }[] = [
    { x: -18.0, z: -13.2, sx: 2.5, sy: 0.42, sz: 2.2, color: isDark ? '#283f37' : '#6b8f74' },
    { x: 17.8, z: -12.6, sx: 2.4, sy: 0.4, sz: 2.1, color: isDark ? '#2e473e' : '#759a7d' },
    { x: 0, z: -18.4, sx: 3.4, sy: 0.42, sz: 2.0, color: isDark ? '#243a32' : '#63876c' },
  ];

  const shoreBoulders = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const ang = (i / 12) * Math.PI * 2 + 0.18;
      const rad = 21.1 + (i % 3) * 0.42;
      return {
        x: Math.cos(ang) * rad,
        z: Math.sin(ang) * rad,
        sx: 0.52 + (i % 4) * 0.16,
        sy: 0.3 + (i % 3) * 0.11,
        sz: 0.45 + ((i + 1) % 3) * 0.15,
        rotY: ang * 1.4,
      };
    });
  }, []);

  return (
    <group>
      {/* Sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
        <circleGeometry args={[96, 56]} />
        <meshStandardMaterial
          color={isDark ? '#151b38' : '#7e9fab'}
          roughness={isDark ? 0.34 : 0.32}
          metalness={isDark ? 0.2 : 0.12}
        />
      </mesh>

      {/* Shore Foam */}
      <mesh ref={shoreFoamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0]}>
        <ringGeometry args={[22.0, 24.4, 60]} />
        <meshStandardMaterial
          color={isDark ? '#60587c' : '#f8f1e6'}
          emissive={isDark ? '#4d4466' : '#f4e6db'}
          emissiveIntensity={isDark ? 0.12 : 0.14}
          roughness={0.8}
        />
      </mesh>

      {/* Stepped Shore Bank */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <cylinderGeometry args={[22.2, 23.8, 0.42, 56]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#352f49' : '#dfd2c3'} roughness={0.88} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[21.0, 22.0, 0.24, 56]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#443c5c' : '#ebe0d2'} roughness={0.86} metalness={0.02} />
      </mesh>

      {/* Shore Boulders */}
      {shoreBoulders.map((b, idx) => (
        <mesh
          key={idx}
          position={[b.x, 0.08, b.z]}
          rotation={[0.08, b.rotY, -0.06]}
          scale={[b.sx, b.sy, b.sz]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            map={stoneTex}
            color={
              isDark
                ? idx % 2 === 0
                  ? '#4d4666'
                  : '#3d3752'
                : idx % 2 === 0
                  ? '#d2c6b8'
                  : '#bec4c8'
            }
            roughness={0.84}
            metalness={0.03}
          />
        </mesh>
      ))}

      {/* Meadow Lawn */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <cylinderGeometry args={[20.3, 21.0, 0.36, 56]} />
        <meshStandardMaterial
          map={grassTex}
          color={isDark ? '#d8e6dc' : '#f4f2ea'}
          roughness={0.9}
          metalness={0}
        />
      </mesh>

      {/* Gentle Outer Meadow Contours */}
      {meadowMounds.map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, 0.25, m.z]}
          scale={[m.sx, m.sy, m.sz]}
          receiveShadow
        >
          <sphereGeometry args={[1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial map={grassTex} color={m.color} roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Central Beveled Stone Plaza */}
      <mesh position={[0, 0.345, 0]} receiveShadow>
        <cylinderGeometry args={[3.3, 3.44, 0.04, 40]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#4a4264' : '#ede3d5'} roughness={0.82} metalness={0.03} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.368, 0]}>
        <ringGeometry args={[3.06, 3.3, 48]} />
        <meshStandardMaterial
          color={isDark ? '#d9a45b' : '#cfa06d'}
          emissive={isDark ? '#b5834a' : '#b87082'}
          emissiveIntensity={isDark ? 0.28 : 0.1}
          roughness={0.42}
          metalness={0.36}
        />
      </mesh>

      {/* Stone Paths */}
      {ISLAND_CANVASES.map((c) => (
        <SteppingStonePath key={c.id} from={[0, 0]} to={[c.position[0], c.position[2]]} isDark={isDark} />
      ))}
      {ISLAND_MISSIONS.filter((m) => m.id !== 'photo-frame' && m.id !== 'dance-floor').map((m) => (
        <SteppingStonePath key={m.id} from={[0, 0]} to={[m.position[0], m.position[2]]} isDark={isDark} />
      ))}
      <SteppingStonePath from={[2.4, -0.4]} to={[RELAX_SPOT.position[0] - 1.2, RELAX_SPOT.position[2]]} isDark={isDark} />
      <SteppingStonePath from={[-1.8, -2.4]} to={[COFFEE_SPOT.position[0] + 0.8, COFFEE_SPOT.position[2] + 1.2]} isDark={isDark} />

      <IslandPathLanterns isDark={isDark} />

      {treeConfigs.map((tree, idx) => (
        <StorybookTree
          key={idx}
          position={tree.pos}
          canopyColors={tree.palette}
          scale={tree.scale}
          variant={tree.variant}
          isDark={isDark}
        />
      ))}

      {bushPositions.map(([bx, by, bz, sc, blossoms], idx) => (
        <SageBush key={idx} position={[bx, by, bz]} scale={sc} withBlossoms={blossoms} isDark={isDark} />
      ))}

      <BabysBreathMeadowFlowers isDark={isDark} />

      <NightFairyLights visible={isDark} />

      <DistantSikandrabadLandmark isDark={isDark} />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Delicate Baby's Breath Bouquet Flowers (Instanced 60fps Meadow & Relax)    */
/* -------------------------------------------------------------------------- */
function BabysBreathMeadowFlowers({ isDark }: { isDark: boolean }) {
  const stemsRef = useRef<THREE.InstancedMesh>(null);
  const floretsRef = useRef<THREE.InstancedMesh>(null);

  const { stemClusterGeo, floretClusterGeo, placements } = useMemo(() => {
    // 1. Slender muted-sage branched stems + delicate basal leaf blades
    const stemSpecs: [number, number, number, number, number][] = [
      [0, 0, 0.26, 0.14, 0.08],
      [0, 0, 0.24, -0.16, 0.11],
      [0, 0, 0.22, 0.05, -0.17],
      [0, 0, 0.29, -0.06, 0.04],
      [0.02, -0.01, 0.19, 0.19, -0.12],
    ];
    const stemParts: THREE.BufferGeometry[] = stemSpecs.map(([ox, oz, len, rx, rz]) => {
      const g = new THREE.CylinderGeometry(0.006, 0.013, len, 5);
      g.translate(0, len * 0.5, 0);
      g.rotateX(rx);
      g.rotateZ(rz);
      g.translate(ox, 0, oz);
      return g;
    });
    [
      [0.03, 0.04, 0.02, 0.45, 0.4],
      [-0.03, 0.05, -0.02, -0.5, -0.35],
    ].forEach(([lx, ly, lz, rrx, rrz]) => {
      const leaf = new THREE.BoxGeometry(0.022, 0.08, 0.006);
      leaf.rotateX(rrx);
      leaf.rotateZ(rrz);
      leaf.translate(lx, ly, lz);
      stemParts.push(leaf);
    });
    const mergedStems = mergeGeometries(stemParts, false) ?? stemParts[0];
    stemParts.forEach((g) => {
      if (g !== mergedStems) g.dispose();
    });

    // 2. Airy cloud of tiny white baby's breath (gypsophila) florets across staggered heights
    const floretSpecs: [number, number, number, number][] = [
      [0.0, 0.3, 0.02, 0.026],
      [-0.065, 0.26, 0.04, 0.022],
      [0.065, 0.25, -0.03, 0.024],
      [0.02, 0.24, 0.075, 0.021],
      [-0.04, 0.23, -0.065, 0.023],
      [0.085, 0.21, 0.03, 0.019],
      [-0.085, 0.2, 0.0, 0.02],
      [0.03, 0.32, -0.02, 0.022],
      [-0.02, 0.27, -0.085, 0.019],
      [0.055, 0.29, 0.05, 0.02],
      [-0.05, 0.3, 0.025, 0.018],
      [0.015, 0.19, -0.04, 0.018],
      [-0.03, 0.33, -0.01, 0.019],
      [0.04, 0.22, -0.07, 0.017],
    ];
    const floretParts = floretSpecs.map(([fx, fy, fz, rad]) => {
      const g = new THREE.IcosahedronGeometry(rad, 0);
      g.translate(fx, fy, fz);
      return g;
    });
    const mergedFlorets = mergeGeometries(floretParts, false) ?? floretParts[0];
    floretParts.forEach((g) => {
      if (g !== mergedFlorets) g.dispose();
    });

    // Helper: avoid overlapping platforms, canvases, Coffee counter, and Relax inner blanket
    const isClearOfStations = (x: number, z: number) => {
      const r = Math.hypot(x, z);
      if (r < 4.2 || r > 19.2) return false;
      if (Math.hypot(x - RELAX_SPOT.position[0], z - RELAX_SPOT.position[2]) < 1.56) return false;
      if (Math.hypot(x - COFFEE_SPOT.position[0], z - COFFEE_SPOT.position[2]) < 2.3) return false;
      for (const c of ISLAND_CANVASES) {
        const clearance = c.kind === 'dance' ? 2.75 : 2.2;
        if (Math.hypot(x - c.position[0], z - c.position[2]) < clearance) return false;
      }
      for (const m of ISLAND_MISSIONS) {
        if (Math.hypot(x - m.position[0], z - m.position[2]) < 2.3) return false;
      }
      return true;
    };

    const list: { x: number; z: number; scale: number; rotY: number; phase: number }[] = [];

    // Ring of airy white baby's breath clusters circling the cozy Relax meadow spot
    for (let i = 0; i < 24; i += 1) {
      const ang = (i / 24) * Math.PI * 2 + (i % 2) * 0.09;
      const rad = i % 2 === 0 ? 1.58 : 2.08 + Math.sin(i * 2.1) * 0.16;
      const x = RELAX_SPOT.position[0] + Math.cos(ang) * rad;
      const z = RELAX_SPOT.position[2] + Math.sin(ang) * rad;
      list.push({
        x,
        z,
        scale: 1.04 + (i % 4) * 0.12,
        rotY: ang + i * 0.7,
        phase: i * 0.45,
      });
    }

    // Light sparse clusters tucked near perimeter grass, leaving central meadow clean & breathable
    for (let i = 0; i < 54; i += 1) {
      const ang = i * 2.39996;
      const rad = 5.4 + ((i * 7) % 23) * 0.58;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearOfStations(x, z)) {
        list.push({
          x,
          z,
          scale: 0.8 + (i % 5) * 0.1,
          rotY: (i * 1.7) % (Math.PI * 2),
          phase: i * 0.37,
        });
      }
    }

    return { stemClusterGeo: mergedStems, floretClusterGeo: mergedFlorets, placements: list };
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    return () => {
      stemClusterGeo.dispose();
      floretClusterGeo.dispose();
    };
  }, [stemClusterGeo, floretClusterGeo]);

  useFrame(({ clock }) => {
    const stems = stemsRef.current;
    const florets = floretsRef.current;
    if (!stems || !florets) return;
    const t = clock.getElapsedTime();

    for (let i = 0; i < placements.length; i += 1) {
      const p = placements[i];
      const wave = p.x * 0.22 + p.z * 0.16;
      const gust = 0.5 + 0.5 * Math.sin(t * 0.45 + wave * 0.4);
      dummy.position.set(p.x, 0.34, p.z);
      dummy.rotation.set(
        Math.cos(t * 1.05 + p.phase + wave) * (0.045 + gust * 0.025),
        p.rotY,
        Math.sin(t * 1.3 + p.phase + wave) * (0.055 + gust * 0.03)
      );
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);
      florets.setMatrixAt(i, dummy.matrix);
    }
    stems.instanceMatrix.needsUpdate = true;
    florets.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={stemsRef} args={[stemClusterGeo, undefined, placements.length]}>
        <meshStandardMaterial color={isDark ? '#4f6b58' : '#62876d'} roughness={0.88} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={floretsRef} args={[floretClusterGeo, undefined, placements.length]}>
        <meshStandardMaterial
          color="#fbf5ea"
          emissive={isDark ? '#d9cad8' : '#f3e5dd'}
          emissiveIntensity={isDark ? 0.14 : 0.08}
          roughness={0.8}
          metalness={0}
        />
      </instancedMesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Cozy 'Chill' Meadow Spot: Side-by-Side Chilling Pose & Floating Music Notes */
/* -------------------------------------------------------------------------- */
function useRelaxCombinedTexture() {
  const [poseData, setPoseData] = useState<{
    texture: THREE.CanvasTexture | null;
    aspect: number;
  }>({ texture: null, aspect: 1.54 });

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = ASSETS.avatars.chill.src;

    img.onload = () => {
      if (cancelled) return;
      const work = document.createElement('canvas');
      work.width = 680;
      work.height = 500;
      const wCtx = work.getContext('2d');
      if (!wCtx) return;

      // Tight crop around both lying characters with clean margin on all 4 sides
      const sx = img.width * 0.125;
      const sy = img.height * 0.085;
      const sw = img.width * 0.75;
      const sh = img.height * 0.875;
      wCtx.drawImage(img, sx, sy, sw, sh, 12, 12, work.width - 24, work.height - 24);

      let minX = work.width;
      let minY = work.height;
      let maxX = 0;
      let maxY = 0;

      try {
        const imgData = wCtx.getImageData(0, 0, work.width, work.height);
        const { data, width, height } = imgData;
        const total = width * height;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isStudioWhiteBg = (idx: number) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const a = data[p + 3];
          if (a < 20) return true;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          // Clear pure-white backdrop & subtle neutral floor shadow while preserving sneakers & shirt
          return maxC - minC <= 11 && minC >= 208;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= width || y < 0 || y >= height) return;
          const idx = y * width + x;
          if (visited[idx] || !isStudioWhiteBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < width; x += 1) {
          enqueue(x, 0);
          enqueue(x, height - 1);
        }
        for (let y = 0; y < height; y += 1) {
          enqueue(0, y);
          enqueue(width - 1, y);
        }
        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % width;
          const y = (idx - x) / width;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        // Keep only the single largest connected figure to remove stray shadow specks
        const compId = new Int32Array(total).fill(-1);
        const compQueue = new Int32Array(total);
        let compCount = 0;
        let bestComp = -1;
        let bestSize = 0;
        for (let i = 0; i < total; i += 1) {
          if (visited[i] || data[i * 4 + 3] < 25 || compId[i] !== -1) continue;
          const cid = compCount++;
          let cHead = 0;
          let cTail = 0;
          compId[i] = cid;
          compQueue[cTail++] = i;
          while (cHead < cTail) {
            const cur = compQueue[cHead++];
            const cx = cur % width;
            const cy = (cur - cx) / width;
            if (cx > 0) {
              const nb = cur - 1;
              if (!visited[nb] && compId[nb] === -1 && data[nb * 4 + 3] >= 25) {
                compId[nb] = cid;
                compQueue[cTail++] = nb;
              }
            }
            if (cx < width - 1) {
              const nb = cur + 1;
              if (!visited[nb] && compId[nb] === -1 && data[nb * 4 + 3] >= 25) {
                compId[nb] = cid;
                compQueue[cTail++] = nb;
              }
            }
            if (cy > 0) {
              const nb = cur - width;
              if (!visited[nb] && compId[nb] === -1 && data[nb * 4 + 3] >= 25) {
                compId[nb] = cid;
                compQueue[cTail++] = nb;
              }
            }
            if (cy < height - 1) {
              const nb = cur + width;
              if (!visited[nb] && compId[nb] === -1 && data[nb * 4 + 3] >= 25) {
                compId[nb] = cid;
                compQueue[cTail++] = nb;
              }
            }
          }
          if (cTail > bestSize) {
            bestSize = cTail;
            bestComp = cid;
          }
        }
        if (bestComp !== -1) {
          for (let i = 0; i < total; i += 1) {
            if (!visited[i] && compId[i] !== bestComp) {
              visited[i] = 1;
              data[i * 4 + 3] = 0;
            }
          }
        }

        // Peel 3px of soft studio floor drop-shadow fringe without entering sneaker interiors
        for (let pass = 0; pass < 3; pass += 1) {
          const toClear: number[] = [];
          for (let y = 1; y < height - 1; y += 1) {
            for (let x = 1; x < width - 1; x += 1) {
              const idx = y * width + x;
              if (visited[idx]) continue;
              const touchesBg =
                visited[idx - 1] || visited[idx + 1] || visited[idx - width] || visited[idx + width];
              if (!touchesBg) continue;
              const p = idx * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const maxC = Math.max(r, g, b);
              const minC = Math.min(r, g, b);
              if (maxC - minC <= 11 && minC >= 186) {
                toClear.push(idx);
              }
            }
          }
          if (toClear.length === 0) break;
          for (let k = 0; k < toClear.length; k += 1) {
            const idx = toClear[k];
            visited[idx] = 1;
            data[idx * 4 + 3] = 0;
          }
        }

        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const idx = y * width + x;
            if (visited[idx]) continue;
            if (data[idx * 4 + 3] < 25) continue;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }

        // 1px soft feather + neutral edge de-halo so edges melt cleanly on both light & dark blankets
        for (let y = 1; y < height - 1; y += 1) {
          for (let x = 1; x < width - 1; x += 1) {
            const idx = y * width + x;
            if (visited[idx]) continue;
            const cleared =
              visited[idx - 1] +
              visited[idx + 1] +
              visited[idx - width] +
              visited[idx + width];
            if (cleared > 0) {
              const p = idx * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const maxC = Math.max(r, g, b);
              const minC = Math.min(r, g, b);
              if (maxC - minC <= 14 && minC >= 165) {
                data[p] = Math.round(r * 0.58);
                data[p + 1] = Math.round(g * 0.58);
                data[p + 2] = Math.round(b * 0.62);
              }
              data[p + 3] = Math.round(data[p + 3] * (cleared >= 2 ? 0.35 : 0.65));
            }
          }
        }

        wCtx.putImageData(imgData, 0, 0);
      } catch {
        // Fallback if pixel read unavailable
      }

      if (maxX <= minX || maxY <= minY) {
        minX = 0;
        minY = 0;
        maxX = work.width - 1;
        maxY = work.height - 1;
      }

      const cropW = Math.max(120, maxX - minX + 16);
      const cropH = Math.max(120, maxY - minY + 16);
      const out = document.createElement('canvas');
      out.width = 480;
      out.height = Math.max(240, Math.round(480 * (cropH / cropW)));
      const outCtx = out.getContext('2d');
      if (outCtx) {
        outCtx.drawImage(
          work,
          Math.max(0, minX - 8),
          Math.max(0, minY - 8),
          Math.min(work.width, cropW),
          Math.min(work.height, cropH),
          0,
          0,
          out.width,
          out.height
        );
      }

      const tex = new THREE.CanvasTexture(out);
      tex.colorSpace = THREE.SRGBColorSpace;
      setPoseData({ texture: tex, aspect: out.width / out.height });
    };

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      poseData.texture?.dispose();
    };
  }, [poseData.texture]);

  return poseData;
}

function useMusicNoteTextures() {
  const noteTextures = useMemo(() => {
    const glyphs = ['♪', '♫', '♩'];
    const colors = ['#f9a8d4', '#fde68a', '#c7d2fe'];
    return glyphs.map((glyph, idx) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (ctx) {
        const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 54);
        g.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
        g.addColorStop(0.55, 'rgba(244, 114, 182, 0.16)');
        g.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);

        ctx.font = 'bold 74px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = colors[idx];
        ctx.shadowBlur = 14;
        ctx.fillStyle = colors[idx];
        ctx.fillText(glyph, 64, 66);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }, []);

  useEffect(() => {
    return () => {
      noteTextures.forEach((t) => t.dispose());
    };
  }, [noteTextures]);

  return noteTextures;
}

function RelaxStation3D({
  isRelaxing,
  isMusicPlaying,
  onSelectRelax,
  isDark = true,
}: {
  isRelaxing: boolean;
  isMusicPlaying: boolean;
  onSelectRelax: () => void;
  isDark?: boolean;
}) {
  const { texture: combinedLapTex, aspect: lapAspect } = useRelaxCombinedTexture();
  const noteTextures = useMusicNoteTextures();

  const duoPoseRef = useRef<THREE.Group>(null);
  const chillPlaneRef = useRef<THREE.Mesh>(null);
  const auraRingRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const notesGroupRef = useRef<THREE.Group>(null);
  const poseBlendRef = useRef(0);

  const planeHeight = 1.62;
  const planeWidth = planeHeight * Math.min(1.85, Math.max(0.95, lapAspect));

  const noteSeeds = useMemo(
    () => [
      { ox: -0.55, oz: 0.15, speed: 0.42, phase: 0.0, texIdx: 0 },
      { ox: 0.15, oz: 0.25, speed: 0.36, phase: 0.22, texIdx: 1 },
      { ox: -0.18, oz: -0.1, speed: 0.48, phase: 0.45, texIdx: 2 },
      { ox: 0.52, oz: 0.05, speed: 0.39, phase: 0.68, texIdx: 0 },
      { ox: -0.35, oz: 0.3, speed: 0.44, phase: 0.85, texIdx: 1 },
      { ox: 0.32, oz: -0.15, speed: 0.41, phase: 0.33, texIdx: 2 },
      { ox: -0.05, oz: 0.2, speed: 0.38, phase: 0.56, texIdx: 1 },
    ],
    []
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    poseBlendRef.current = THREE.MathUtils.lerp(
      poseBlendRef.current,
      isRelaxing ? 1 : 0,
      Math.min(1, dt * 6)
    );
    const blend = poseBlendRef.current;

    if (duoPoseRef.current) {
      duoPoseRef.current.visible = blend > 0.02;
      duoPoseRef.current.scale.setScalar(Math.max(0.01, blend));
    }

    // Gentle stargazing sway & cozy breathing while lying on the meadow blanket
    const beatSpeed = isMusicPlaying ? 3.0 : 1.9;
    if (chillPlaneRef.current && blend > 0.02) {
      const gentleRoll = Math.sin(t * beatSpeed) * 0.018;
      const breath = 1 + Math.sin(t * 2.1) * 0.018;
      chillPlaneRef.current.rotation.set(-Math.PI / 2 + 0.24, gentleRoll, 0);
      chillPlaneRef.current.scale.set(breath, breath, 1);
    }

    // Warm humming / music-reactive meadow aura & lantern pulse
    const pulseWave = 0.5 + 0.5 * Math.sin(t * (isMusicPlaying ? 4.4 : 2.4));
    if (auraRingRef.current) {
      const mat = auraRingRef.current.material as THREE.MeshStandardMaterial;
      const ringScale = isRelaxing ? 1 + pulseWave * 0.08 : 1 + Math.sin(t * 1.6) * 0.02;
      auraRingRef.current.scale.setScalar(ringScale);
      mat.emissiveIntensity = isRelaxing
        ? 0.35 + pulseWave * (isMusicPlaying ? 0.45 : 0.25)
        : 0.14 + pulseWave * 0.08;
      mat.opacity = isRelaxing ? 0.58 + pulseWave * 0.2 : 0.35;
    }
    if (lightRef.current) {
      lightRef.current.intensity = isRelaxing
        ? (isMusicPlaying ? 1.85 : 1.35) + pulseWave * 0.55
        : 0.72 + pulseWave * 0.18;
    }

    // Soft floating musical notes (♪ ♫ ♩) rising around them while humming/relaxing
    if (notesGroupRef.current) {
      notesGroupRef.current.visible = blend > 0.08;
      if (blend > 0.08) {
        notesGroupRef.current.children.forEach((child, idx) => {
          const seed = noteSeeds[idx];
          const spr = child as THREE.Sprite;
          if (!seed || !spr) return;
          const u = (t * seed.speed + seed.phase) % 1;
          spr.position.set(
            seed.ox + Math.sin(u * Math.PI * 2 + idx) * 0.22,
            1.15 + u * 1.75,
            seed.oz + Math.cos(u * Math.PI * 2 + idx) * 0.12
          );
          const fade = Math.sin(u * Math.PI);
          spr.material.opacity = fade * blend * (isMusicPlaying ? 0.96 : 0.85);
          const s = (0.34 + fade * 0.16) * blend;
          spr.scale.set(s, s, 1);
        });
      }
    }
  });

  const stoneTex = useMemo(() => getStoneSurfaceTexture(isDark), [isDark]);

  return (
    <group
      position={RELAX_SPOT.position}
      onClick={(e) => {
        e.stopPropagation();
        onSelectRelax();
      }}
    >
      <SoftContactShadow position={[0, 0.008, 0]} radiusX={1.58} radiusZ={1.52} opacity={isDark ? 0.52 : 0.34} isDark={isDark} />

      {/* Woven Meadow Blanket + Lace Trim */}
      <mesh position={[0, 0.018, 0]} receiveShadow>
        <cylinderGeometry args={[1.34, 1.4, 0.038, 36]} />
        <meshStandardMaterial color={isDark ? '#2d1b44' : '#e5d9d8'} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[1.24, 1.35, 36]} />
        <meshStandardMaterial color={isDark ? '#c8b4cc' : '#fbf5ea'} roughness={0.88} />
      </mesh>

      {/* Cozy Cushion Pillow + Piping Rim tucked behind where their heads rest */}
      <group position={[0.04, 0.07, -0.78]} rotation={[0.04, -0.18, 0]}>
        <SoftContactShadow position={[0, -0.042, 0]} radiusX={0.38} radiusZ={0.38} opacity={isDark ? 0.36 : 0.24} isDark={isDark} />
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.31, 0.34, 0.11, 20]} />
          <meshStandardMaterial color={isDark ? '#b85c7b' : '#d891a7'} roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.29, 0.022, 8, 22]} />
          <meshStandardMaterial color={isDark ? '#f5e4da' : '#fbf5ea'} roughness={0.84} />
        </mesh>
      </group>

      {/* Music-Reactive Meadow Ring & Detailed Hex Lantern */}
      <mesh ref={auraRingRef} position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.56, 40]} />
        <meshStandardMaterial
          color={isDark ? '#e6b97c' : '#d8ac76'}
          emissive={isDark ? '#9d3b5c' : '#b86c82'}
          emissiveIntensity={isDark ? 0.26 : 0.12}
          transparent
          opacity={isDark ? 0.52 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      <group position={[-1.34, 0.04, 0.62]}>
        <SoftContactShadow position={[0, -0.026, 0]} radiusX={0.24} radiusZ={0.24} opacity={isDark ? 0.36 : 0.24} isDark={isDark} />
        <mesh position={[0, 0.025, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.15, 0.05, 8]} />
          <meshStandardMaterial map={stoneTex} color={isDark ? '#54476c' : '#dfd2c5'} roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.095, 0.11, 0.21, 6]} />
          <meshStandardMaterial
            color="#fff0d4"
            emissive="#e8b878"
            emissiveIntensity={isDark ? 0.55 : 0.28}
            roughness={0.36}
          />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <coneGeometry args={[0.145, 0.1, 6]} />
          <meshStandardMaterial color={isDark ? '#6c5885' : '#cbb9c4'} roughness={0.62} metalness={0.14} />
        </mesh>
        <mesh position={[0, 0.345, 0]}>
          <torusGeometry args={[0.04, 0.01, 6, 14]} />
          <meshStandardMaterial color={isDark ? '#e6b97c' : '#d4a66a'} metalness={0.52} roughness={0.28} />
        </mesh>
      </group>

      <pointLight ref={lightRef} position={[0, 1.15, 0.35]} color="#f6c79c" intensity={isDark ? 1.0 : 0.65} distance={7.5} />

      {/* Clear 'Chill' Station Sign */}
      <LabelSprite
        text={isRelaxing ? '🎧 Vibing' : '🎧 Chill'}
        position={[0, isRelaxing ? 1.45 : 1.72, -1.15]}
        scale={[2.25, 0.52, 1]}
        borderColor={isDark ? '#d887a0' : '#9b445e'}
        isDark={isDark}
      />

      {/* Reclined Side-by-Side Chilling Pose Lying on Meadow Blanket */}
      <group ref={duoPoseRef} position={[0, 0.02, 0]} visible={false}>
        {combinedLapTex && (
          <mesh
            ref={chillPlaneRef}
            position={[0, 0.27, 0.1]}
            rotation={[-Math.PI / 2 + 0.24, 0, 0]}
            renderOrder={5}
          >
            <planeGeometry args={[planeWidth, planeHeight]} />
            <meshBasicMaterial
              map={combinedLapTex}
              transparent
              alphaTest={0.12}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Soft Floating Music Notes (♪ ♫ ♩) */}
      <group ref={notesGroupRef} visible={false}>
        {noteSeeds.map((seed, idx) => (
          <sprite key={idx} renderOrder={7}>
            <spriteMaterial
              map={noteTextures[seed.texIdx]}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Cozy Subway-Style Midnight Coffee Bar Station + Steam Animation            */
/* -------------------------------------------------------------------------- */
function CoffeeStation3D({
  isZoomed,
  brewPhase,
  onSelectCoffee,
  isDark = true,
}: {
  isZoomed: boolean;
  brewPhase: CoffeeBrewPhase;
  onSelectCoffee: () => void;
  isDark?: boolean;
}) {
  const brewGlowRef = useRef<THREE.PointLight>(null);
  const steamGroupRef = useRef<THREE.Group>(null);
  const cupLiquidRef = useRef<THREE.Mesh>(null);
  const stoneTex = useMemo(() => getStoneSurfaceTexture(isDark), [isDark]);
  const timberTex = useMemo(() => getTimberTexture(isDark), [isDark]);

  const steamTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 28);
      g.addColorStop(0, 'rgba(249, 232, 240, 0.85)');
      g.addColorStop(0.55, 'rgba(218, 198, 224, 0.36)');
      g.addColorStop(1, 'rgba(218, 198, 224, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const isRichSteam = brewPhase === 'brewing' || brewPhase === 'served' || isZoomed;

    if (brewGlowRef.current) {
      const baseInt = brewPhase === 'brewing' ? 1.85 : isZoomed ? 1.32 : 0.82;
      brewGlowRef.current.intensity =
        baseInt + Math.sin(t * (brewPhase === 'brewing' ? 7.5 : 2.2)) * 0.22;
    }

    if (cupLiquidRef.current) {
      cupLiquidRef.current.scale.y = brewPhase === 'brewing' ? 0.55 + Math.sin(t * 4) * 0.25 : 1;
    }

    if (steamGroupRef.current) {
      steamGroupRef.current.visible = true;
      const speed = brewPhase === 'brewing' ? 0.65 : isZoomed ? 0.42 : 0.28;
      const maxOpacity = brewPhase === 'brewing' ? 0.82 : isRichSteam ? 0.56 : 0.32;
      const riseHeight = isRichSteam ? 0.96 : 0.72;
      steamGroupRef.current.children.forEach((child, idx) => {
        const spr = child as THREE.Sprite;
        const u = (t * speed + idx * 0.2) % 1;
        spr.position.set(
          0.34 + Math.sin(u * Math.PI * 2 + idx * 1.1) * (0.06 + u * 0.045),
          1.17 + u * riseHeight,
          0.22 + Math.cos(u * Math.PI * 1.8 + idx) * 0.045
        );
        const fade = Math.sin(u * Math.PI);
        spr.material.opacity = fade * maxOpacity;
        const s = 0.18 + u * (isRichSteam ? 0.3 : 0.22);
        spr.scale.set(s, s * 1.15, 1);
      });
    }
  });

  return (
    <group
      position={COFFEE_SPOT.position}
      rotation={[0, COFFEE_SPOT.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelectCoffee();
      }}
    >
      <SoftContactShadow position={[0, 0.008, 0]} radiusX={2.05} radiusZ={1.9} opacity={isDark ? 0.52 : 0.36} isDark={isDark} />

      {/* Stepped Stone Patio Apron & Champagne Trim */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[1.76, 1.9, 0.05, 28]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#3b324f' : '#e7dbd0'} roughness={0.82} metalness={0.03} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[1.5, 1.66, 36]} />
        <meshStandardMaterial
          color={isDark ? '#e6bc7c' : '#d4a66a'}
          emissive={isDark ? '#9d3b5c' : '#b87082'}
          emissiveIntensity={isZoomed ? 0.35 : 0.14}
          roughness={0.38}
          metalness={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Cozy Counter Base + Honey-Oak Countertop + Champagne Footrest */}
      <group>
        <SoftContactShadow position={[0, 0.052, 0]} radiusX={1.32} radiusZ={0.78} opacity={isDark ? 0.38 : 0.25} isDark={isDark} />
        {/* PlinthKick */}
        <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.16, 0.09, 1.1]} />
          <meshStandardMaterial color={isDark ? '#24173e' : '#d9cdc0'} roughness={0.82} />
        </mesh>
        {/* Main Cabinet */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.74, 1.04]} />
          <meshStandardMaterial color={isDark ? '#252c56' : '#b8c3b8'} roughness={0.78} />
        </mesh>
        {/* Framed Wine/Heirloom Rose Front Panel With Oak Battens */}
        <mesh position={[0, 0.48, 0.53]} castShadow>
          <boxGeometry args={[1.82, 0.56, 0.035]} />
          <meshStandardMaterial color={isDark ? '#963c5a' : '#d695a9'} roughness={0.76} />
        </mesh>
        {[-0.6, -0.2, 0.2, 0.6].map((vx, idx) => (
          <mesh key={idx} position={[vx, 0.48, 0.55]}>
            <boxGeometry args={[0.045, 0.54, 0.025]} />
            <meshStandardMaterial map={timberTex} color={isDark ? '#6f4b37' : '#b28567'} roughness={0.68} />
          </mesh>
        ))}
        {/* Satin Champagne Footrest Rail */}
        <mesh position={[0, 0.16, 0.66]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 1.96, 10]} />
          <meshStandardMaterial color="#dfb576" metalness={0.55} roughness={0.28} />
        </mesh>
        {[-0.86, 0.86].map((bx, idx) => (
          <mesh key={idx} position={[bx, 0.16, 0.59]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.14, 8]} />
            <meshStandardMaterial color="#dfb576" metalness={0.55} roughness={0.28} />
          </mesh>
        ))}

        {/* Layered Honey-Oak Countertop With Cream Trim Edge */}
        <mesh position={[0, 0.885, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[2.24, 0.08, 1.18]} />
          <meshStandardMaterial map={timberTex} color={isDark ? '#78503b' : '#b88c6f'} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.93, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.035, 1.24]} />
          <meshStandardMaterial map={timberTex} color={isDark ? '#8e6148' : '#cca284'} roughness={0.58} />
        </mesh>
      </group>

      {/* Multi-Part Twilight-Blue / Slate-Blue & Champagne Espresso Machine */}
      <group position={[-0.4, 1.19, -0.1]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.76, 0.48, 0.48]} />
          <meshStandardMaterial color={isDark ? '#2d3f73' : '#6884a6'} roughness={0.38} metalness={0.22} />
        </mesh>
        {/* Polished Drip Tray + Chrome Grate */}
        <mesh position={[0, -0.21, 0.25]} castShadow>
          <boxGeometry args={[0.72, 0.055, 0.16]} />
          <meshStandardMaterial color="#272b3d" metalness={0.35} roughness={0.4} />
        </mesh>
        {/* Top Cup-Warmer Brass Plate & Rail */}
        <mesh position={[0, 0.26, 0]} castShadow>
          <boxGeometry args={[0.7, 0.055, 0.42]} />
          <meshStandardMaterial color="#d4a66a" metalness={0.62} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.31, -0.18]}>
          <boxGeometry args={[0.68, 0.045, 0.02]} />
          <meshStandardMaterial color="#cfa36b" metalness={0.65} roughness={0.26} />
        </mesh>
        {/* Twin Brass Groupheads + Angled Walnut Portafilter Handles */}
        {[-0.15, 0.15].map((gx, idx) => (
          <group key={idx} position={[gx, 0.03, 0.26]}>
            <mesh>
              <cylinderGeometry args={[0.072, 0.072, 0.08, 12]} />
              <meshStandardMaterial color="#e5b873" metalness={0.65} roughness={0.24} />
            </mesh>
            <mesh position={[0, -0.05, 0.11]} rotation={[Math.PI * 0.42, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.025, 0.18, 8]} />
              <meshStandardMaterial color="#4e3529" roughness={0.65} />
            </mesh>
          </group>
        ))}
        {/* Circular Brass Pressure Gauge + Warm Indicator Glow */}
        <mesh position={[0, 0.13, 0.245]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.062, 0.062, 0.02, 16]} />
          <meshStandardMaterial color="#f5e9dc" roughness={0.35} />
        </mesh>
        <mesh position={[0.28, 0.13, 0.245]}>
          <sphereGeometry args={[0.024, 8, 8]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.85} />
        </mesh>
        {/* Steam Wand & Espresso Cups Resting on Top Warmer */}
        <mesh position={[-0.31, -0.06, 0.26]} rotation={[0.35, 0, -0.25]}>
          <cylinderGeometry args={[0.011, 0.011, 0.2, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.22} />
        </mesh>
        {[-0.18, 0.02].map((cx, cIdx) => (
          <mesh key={cIdx} position={[cx, 0.33, 0.02]}>
            <cylinderGeometry args={[0.05, 0.042, 0.085, 12]} />
            <meshStandardMaterial color={cIdx === 0 ? '#f3e7ed' : '#e2d6e8'} roughness={0.26} />
          </mesh>
        ))}
      </group>

      {/* Syrup Bottles, Steel Milk Pitcher & Served Glazed Mug + Saucer */}
      <group position={[0.74, 0.95, -0.14]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.046, 0.052, 0.26, 12]} />
          <meshStandardMaterial color="#9e5a77" roughness={0.22} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.29, 0]}>
          <cylinderGeometry args={[0.012, 0.016, 0.06, 8]} />
          <meshStandardMaterial color="#d4a66a" metalness={0.6} roughness={0.26} />
        </mesh>
        <mesh position={[0.14, 0.125, 0.05]} castShadow>
          <cylinderGeometry args={[0.044, 0.05, 0.23, 12]} />
          <meshStandardMaterial color="#b88346" roughness={0.24} metalness={0.14} />
        </mesh>
        <mesh position={[-0.16, 0.095, 0.12]} castShadow>
          <cylinderGeometry args={[0.056, 0.072, 0.18, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.68} roughness={0.26} />
        </mesh>
      </group>

      {/* Served Ceramic Mug & Saucer on Counter With Continuous Gentle Rising Steam */}
      <group position={[0.34, 0.95, 0.22]}>
        <mesh position={[0, 0.01, 0]} receiveShadow>
          <cylinderGeometry args={[0.155, 0.13, 0.024, 18]} />
          <meshStandardMaterial color="#efe3ea" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.115, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.09, 0.2, 18]} />
          <meshStandardMaterial color="#f5e6ee" roughness={0.24} />
        </mesh>
        <mesh position={[0.11, 0.115, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.048, 0.014, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#f5e6ee" roughness={0.24} />
        </mesh>
        <mesh ref={cupLiquidRef} position={[0, 0.205, 0]}>
          <cylinderGeometry args={[0.092, 0.092, 0.02, 16]} />
          <meshStandardMaterial color="#593725" roughness={0.22} />
        </mesh>
      </group>

      <group ref={steamGroupRef}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <sprite key={idx} renderOrder={7}>
            <spriteMaterial map={steamTex} transparent opacity={0} depthWrite={false} />
          </sprite>
        ))}
      </group>

      {/* Timber Canopy Posts, Diagonal Brass Brackets & Striped Awning */}
      <mesh position={[-0.95, 1.58, -0.38]} castShadow>
        <cylinderGeometry args={[0.048, 0.06, 1.38, 8]} />
        <meshStandardMaterial map={timberTex} color={isDark ? '#6f4b37' : '#ad8163'} roughness={0.78} />
      </mesh>
      <mesh position={[0.95, 1.58, -0.38]} castShadow>
        <cylinderGeometry args={[0.048, 0.06, 1.38, 8]} />
        <meshStandardMaterial map={timberTex} color={isDark ? '#6f4b37' : '#ad8163'} roughness={0.78} />
      </mesh>
      <group position={[0, 2.24, 0.04]} rotation={[0.24, 0, 0]}>
        {[-0.84, -0.42, 0, 0.42, 0.84].map((sx, idx) => (
          <group key={idx} position={[sx, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.42, 0.08, 1.26]} />
              <meshStandardMaterial
                color={
                  idx % 2 === 0
                    ? isDark
                      ? '#283466'
                      : '#7792b2'
                    : isDark
                      ? '#9e4463'
                      : '#d28ba2'
                }
                roughness={0.74}
              />
            </mesh>
            {/* Awning Front Valance Lip */}
            <mesh position={[0, -0.055, 0.62]} castShadow>
              <cylinderGeometry args={[0.2, 0.2, 0.04, 12, 1, false, 0, Math.PI]} />
              <meshStandardMaterial
                color={
                  idx % 2 === 0
                    ? isDark
                      ? '#283466'
                      : '#7792b2'
                    : isDark
                      ? '#9e4463'
                      : '#d28ba2'
                }
                roughness={0.76}
              />
            </mesh>
          </group>
        ))}
      </group>

      <pointLight
        ref={brewGlowRef}
        position={[0.15, 1.68, 0.48]}
        color="#f8d8b2"
        intensity={isDark ? 0.92 : 0.58}
        distance={7.5}
      />

      {!isZoomed && (
        <LabelSprite
          text={brewPhase === 'served' ? '☕ Fresh Brew Ready' : isDark ? '☕ Midnight Espresso' : '☕ Vintage Espresso'}
          position={[0, 2.9, 0]}
          scale={[2.85, 0.56, 1]}
          borderColor={isDark ? '#d887a0' : '#9b445e'}
          isDark={isDark}
        />
      )}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* 5 Distinct 3D Zoom-In Photo & Dance Canvases (Veiled Until Discovered)     */
/* -------------------------------------------------------------------------- */
function useVelvetDrapeTexture(accentColor: string, isDark: boolean) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      if (isDark) {
        grad.addColorStop(0, '#222954');
        grad.addColorStop(0.5, '#381d4d');
        grad.addColorStop(1, '#6b2847');
      } else {
        grad.addColorStop(0, '#9db0c4');
        grad.addColorStop(0.5, '#ccc0d4');
        grad.addColorStop(1, '#deb1bf');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Soft vertical woven velvet pleats
      for (let x = 0; x < canvas.width; x += 28) {
        const pleat = ctx.createLinearGradient(x, 0, x + 28, 0);
        if (isDark) {
          pleat.addColorStop(0, 'rgba(12, 8, 26, 0.34)');
          pleat.addColorStop(0.5, 'rgba(216, 135, 160, 0.14)');
          pleat.addColorStop(1, 'rgba(12, 8, 26, 0.34)');
        } else {
          pleat.addColorStop(0, 'rgba(116, 102, 130, 0.22)');
          pleat.addColorStop(0.5, 'rgba(255, 250, 240, 0.34)');
          pleat.addColorStop(1, 'rgba(116, 102, 130, 0.22)');
        }
        ctx.fillStyle = pleat;
        ctx.fillRect(x, 0, 28, canvas.height);
      }

      // Antique rose-gold trim
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [accentColor, isDark]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return texture;
}

function VelvetCanvasCover3D({
  width,
  height,
  position,
  isUnlocked,
  accentColor,
  isDark = true,
}: {
  width: number;
  height: number;
  position: [number, number, number];
  isUnlocked: boolean;
  accentColor: string;
  isDark?: boolean;
}) {
  const velvetTexture = useVelvetDrapeTexture(accentColor, isDark);
  const rootRef = useRef<THREE.Group>(null);
  const leftCurtainRef = useRef<THREE.Mesh>(null);
  const rightCurtainRef = useRef<THREE.Mesh>(null);
  const emblemRef = useRef<THREE.Group>(null);
  const sparkleGroupRef = useRef<THREE.Group>(null);
  const sparkleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const revealTRef = useRef(isUnlocked ? 1 : 0);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    if (isUnlocked && revealTRef.current < 1) {
      revealTRef.current = Math.min(1, revealTRef.current + dt / 0.85);
    } else if (!isUnlocked && revealTRef.current > 0) {
      revealTRef.current = 0;
    }

    const p = revealTRef.current;
    if (rootRef.current) {
      rootRef.current.visible = p < 0.995;
    }
    if (p >= 0.995) return;

    const eased = 1 - Math.pow(1 - p, 3);
    const curtainHalfW = width * 0.515;
    const baseOffsetX = width * 0.252;
    const breeze = !isUnlocked ? Math.sin(t * 1.6) * 0.015 : 0;

    if (leftCurtainRef.current) {
      leftCurtainRef.current.position.x = -baseOffsetX - curtainHalfW * 0.92 * eased + breeze;
      leftCurtainRef.current.position.y = 0.28 * eased;
      leftCurtainRef.current.scale.x = Math.max(0.25, 1 - 0.65 * eased);
      const mat = leftCurtainRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = 1 - eased;
    }

    if (rightCurtainRef.current) {
      rightCurtainRef.current.position.x = baseOffsetX + curtainHalfW * 0.92 * eased + breeze;
      rightCurtainRef.current.position.y = 0.28 * eased;
      rightCurtainRef.current.scale.x = Math.max(0.25, 1 - 0.65 * eased);
      const mat = rightCurtainRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = 1 - eased;
    }

    if (emblemRef.current) {
      emblemRef.current.scale.setScalar(1 + eased * 0.55);
      emblemRef.current.position.z = 0.06 + eased * 0.25;
      emblemRef.current.rotation.z =
        !isUnlocked ? Math.sin(t * 2.1) * 0.08 : eased * 1.4;
      emblemRef.current.visible = eased < 0.85;
    }

    if (sparkleGroupRef.current) {
      sparkleGroupRef.current.visible = p > 0.01 && p < 0.99;
      sparkleRefs.current.forEach((sp, idx) => {
        if (!sp) return;
        const ang = (idx / 8) * Math.PI * 2 + eased * 1.2;
        const rad = 0.2 + eased * 1.45;
        sp.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.1 + eased * 0.35);
        sp.scale.setScalar(Math.max(0.01, (1 - eased) * 1.2));
        sp.rotation.x = t * 3 + idx;
        sp.rotation.y = t * 4;
      });
    }
  });

  const panelW = width * 0.52;
  const panelX = width * 0.252;

  return (
    <group ref={rootRef} position={position}>
      {/* Left Split Velvet Drape (Soft Cloth Roughness) */}
      <mesh ref={leftCurtainRef} position={[-panelX, 0, 0.02]}>
        <planeGeometry args={[panelW, height]} />
        <meshStandardMaterial
          map={velvetTexture}
          transparent
          opacity={1}
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      {/* Right Split Velvet Drape */}
      <mesh ref={rightCurtainRef} position={[panelX, 0, 0.03]}>
        <planeGeometry args={[panelW, height]} />
        <meshStandardMaterial
          map={velvetTexture}
          transparent
          opacity={1}
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      {/* Gentle Rose-Gold Mystery Crest Seal */}
      <group ref={emblemRef} position={[0, 0, 0.06]}>
        <mesh>
          <ringGeometry args={[0.24, 0.34, 24]} />
          <meshStandardMaterial
            color="#d9ad73"
            emissive="#b5834a"
            emissiveIntensity={0.35}
            roughness={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial
            color="#c47d94"
            emissive="#8c4b62"
            emissiveIntensity={0.38}
            roughness={0.55}
          />
        </mesh>
      </group>

      {/* Warm Sparkle Burst Radiating When Unveiled */}
      <group ref={sparkleGroupRef} visible={false}>
        {Array.from({ length: 8 }, (_, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              sparkleRefs.current[idx] = el;
            }}
          >
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#fbbf24' : '#f472b6'} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function GalleryPhotoCanvas3D({
  spot,
  isZoomed,
  isUnlocked,
  onSelect,
  isDark = true,
}: {
  spot: IslandCanvasSpot;
  isZoomed: boolean;
  isUnlocked: boolean;
  onSelect: (spot: IslandCanvasSpot) => void;
  isDark?: boolean;
}) {
  const photo = useMemo(
    () => (spot.photoId ? getPhotoById(spot.photoId) : undefined) ?? ASSETS.photos[0],
    [spot.photoId]
  );
  const texture = useImageTexture(photo.src);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (ringRef.current) {
      const s = isZoomed ? 1.16 : 1 + Math.sin(clock.getElapsedTime() * 2.4) * 0.05;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  const stoneTex = useMemo(() => getStoneSurfaceTexture(isDark), [isDark]);

  return (
    <group
      position={spot.position}
      rotation={[0, spot.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(spot);
      }}
    >
      <SoftContactShadow position={[-0.95, 0.008, -0.05]} radiusX={0.3} radiusZ={0.28} opacity={isDark ? 0.5 : 0.34} isDark={isDark} />
      <SoftContactShadow position={[0.95, 0.008, -0.05]} radiusX={0.3} radiusZ={0.28} opacity={isDark ? 0.5 : 0.34} isDark={isDark} />
      <SoftContactShadow position={[0, 0.006, 0.04]} radiusX={1.38} radiusZ={0.55} opacity={isDark ? 0.36 : 0.24} isDark={isDark} />

      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.8]}>
        <ringGeometry args={[1.05, 1.38, 36]} />
        <meshStandardMaterial
          color={isUnlocked ? '#d4a66a' : '#b87d92'}
          emissive={isUnlocked ? '#b5834a' : '#8c546a'}
          emissiveIntensity={isZoomed ? 0.45 : 0.22}
          roughness={0.78}
          metalness={isUnlocked ? 0.28 : 0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 2.05, 0.16]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#281d42' : '#e8ddd0'} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.45, 0.02]} castShadow>
        <boxGeometry args={[2.68, 2.18, 0.1]} />
        <meshStandardMaterial color="#dfb576" metalness={0.44} roughness={0.32} />
      </mesh>

      <mesh position={[0, 1.45, 0.1]}>
        <planeGeometry args={[2.22, 1.76]} />
        {texture ? <meshBasicMaterial map={texture} /> : <meshStandardMaterial color={isDark ? '#4a5a85' : '#94a9c2'} />}
      </mesh>

      {/* Velvet Mystery Drape Covering Photo Until Sudiksha Walks Near or Clicks */}
      <VelvetCanvasCover3D
        width={2.3}
        height={1.84}
        position={[0, 1.45, 0.14]}
        isUnlocked={isUnlocked}
        accentColor={spot.frameColor}
        isDark={isDark}
      />

      <mesh position={[-0.95, 0.45, -0.05]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.9, 10]} />
        <meshStandardMaterial color="#cfa36b" metalness={0.48} roughness={0.34} />
      </mesh>
      <mesh position={[0.95, 0.45, -0.05]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.9, 10]} />
        <meshStandardMaterial color="#cfa36b" metalness={0.48} roughness={0.34} />
      </mesh>

      {!isZoomed && (
        <LabelSprite
          text={isUnlocked ? `✅ ${spot.title}` : '✨ Mystery Canvas'}
          position={[0, 2.95, 0]}
          scale={[2.9, 0.62, 1]}
          borderColor={isUnlocked ? '#d4a66a' : isDark ? '#d887a0' : '#9b445e'}
          isDark={isDark}
        />
      )}
    </group>
  );
}

const DANCE_TILE_PALETTE_DARK = ['#2e3a69', '#5a3673', '#9d3e60', '#cfa260'] as const;
const DANCE_TILE_PALETTE_LIGHT = ['#859ec0', '#b39ec4', '#d88fa7', '#dfb874'] as const;

function DanceFloorStation3D({
  spot,
  isZoomed,
  isDanceActive,
  onSelect,
  isDark = true,
}: {
  spot: IslandCanvasSpot;
  isZoomed: boolean;
  isDanceActive: boolean;
  onSelect: (spot: IslandCanvasSpot) => void;
  isDark?: boolean;
}) {
  const tileRefs = useRef<(THREE.Mesh | null)[]>([]);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const sparkleRefs = useRef<(THREE.Mesh | null)[]>([]);

  const sparkleSeeds = useMemo(
    () =>
      Array.from({ length: 14 }, (_, idx) => ({
        angle: (idx / 14) * Math.PI * 2,
        radius: 0.95 + (idx % 3) * 0.42,
        speed: 0.75 + (idx % 4) * 0.22,
        phase: idx * 0.55,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const beatSpeed = isDanceActive ? 6.5 : 2.6;

    tileRefs.current.forEach((tile, idx) => {
      if (!tile) return;
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const distFromCenter = Math.hypot(row - 1.5, col - 1.5);
      const wave = Math.max(0, Math.sin(t * beatSpeed - distFromCenter * 1.4));
      const mat = tile.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (isDanceActive ? 0.2 : 0.1) + wave * (isDanceActive ? 0.42 : 0.18);
      tile.position.y = isDanceActive ? wave * 0.04 : 0;
    });

    if (innerRingRef.current) {
      const pulse = isDanceActive ? ((t * 0.9) % 1) : 0.2;
      innerRingRef.current.scale.setScalar(0.7 + pulse * 0.9);
      const mat = innerRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isDanceActive ? (1 - pulse) * 0.55 : 0.2;
    }

    if (outerRingRef.current) {
      const pulse = isDanceActive ? ((t * 0.9 + 0.5) % 1) : 0.3;
      outerRingRef.current.scale.setScalar(0.75 + pulse * 1.05);
      const mat = outerRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isDanceActive ? (1 - pulse) * 0.42 : 0.14;
    }

    sparkleRefs.current.forEach((sp, idx) => {
      if (!sp) return;
      const seed = sparkleSeeds[idx];
      if (!seed) return;
      if (!isDanceActive) {
        sp.visible = false;
        return;
      }
      sp.visible = true;
      const rise = (t * seed.speed + seed.phase) % 2.4;
      const spin = seed.angle + t * 0.85;
      sp.position.set(
        Math.cos(spin) * seed.radius,
        0.22 + rise,
        Math.sin(spin) * seed.radius
      );
      const fade = Math.sin((rise / 2.4) * Math.PI);
      sp.scale.setScalar(Math.max(0.01, fade * 1.05));
      sp.rotation.y = t * 2.5 + idx;
      sp.rotation.x = t * 1.8;
    });
  });

  return (
    <group
      position={[spot.position[0], spot.position[1] + 0.03, spot.position[2]]}
      rotation={[0, spot.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(spot);
      }}
    >
      <SoftContactShadow position={[0, -0.02, 0]} radiusX={2.45} radiusZ={2.45} opacity={isDark ? 0.44 : 0.28} isDark={isDark} />

      {/* Stage Plinth Raised Cleanly Above Grass */}
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <cylinderGeometry args={[2.18, 2.34, 0.09, 28]} />
        <meshStandardMaterial color={isDark ? '#23193b' : '#ebe1d4'} roughness={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.072, 0]}>
        <ringGeometry args={[2.04, 2.18, 36]} />
        <meshStandardMaterial
          color={isDark ? '#e6bc7c' : '#d4a66a'}
          emissive={isDark ? '#9d3b5c' : '#c47b92'}
          emissiveIntensity={isDanceActive ? 0.36 : 0.16}
          roughness={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Soft Candle-Rose & Twilight Light Rings */}
      <mesh ref={innerRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[1.05, 1.24, 36]} />
        <meshBasicMaterial color="#cf7b99" transparent opacity={0.44} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={outerRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.078, 0]}>
        <ringGeometry args={[1.25, 1.44, 36]} />
        <meshBasicMaterial color={isDark ? '#6e85b8' : '#7d95b5'} transparent opacity={0.36} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* 4x4 Elevated Floor Tiles */}
      <group position={[0, 0.09, 0]}>
        {Array.from({ length: 16 }, (_, idx) => {
          const r = Math.floor(idx / 4) - 1.5;
          const c = (idx % 4) - 1.5;
          const palette = isDark ? DANCE_TILE_PALETTE_DARK : DANCE_TILE_PALETTE_LIGHT;
          const color = palette[(idx + Math.floor(idx / 4)) % palette.length];
          return (
            <mesh
              key={idx}
              ref={(el) => {
                tileRefs.current[idx] = el;
              }}
              position={[c * 0.62, 0, r * 0.62]}
            >
              <boxGeometry args={[0.56, 0.07, 0.56]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isDark ? 0.34 : 0.18}
                roughness={0.62}
                metalness={0.08}
              />
            </mesh>
          );
        })}
      </group>

      {/* Subtle Rising Sparkles Floating Up Around the Dance Floor */}
      {sparkleSeeds.map((_seed, idx) => (
        <mesh
          key={idx}
          visible={false}
          ref={(el) => {
            sparkleRefs.current[idx] = el;
          }}
        >
          <octahedronGeometry args={[0.075, 0]} />
          <meshBasicMaterial color={idx % 2 === 0 ? '#e6bc7a' : '#d48c9e'} />
        </mesh>
      ))}

      {!isZoomed && (
        <LabelSprite
          text={isDanceActive ? '🪩 Dancing Live!' : `🪩 ${spot.title}`}
          position={[0, 2.75, 0]}
          scale={[2.9, 0.62, 1]}
          borderColor={isDark ? '#d887a0' : '#9b445e'}
          isDark={isDark}
        />
      )}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* In-World 3D Cake Cut Station, 3D Gift Scratch Station & 3D Rising Balloon  */
/* -------------------------------------------------------------------------- */
function createClosedCakeWedgeGeo(
  radius: number,
  height: number,
  startAngle: number,
  sweepAngle: number
) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, radius, startAngle, startAngle + sweepAngle, false);
  shape.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function SolidCakeStack({
  startAngle,
  sweepAngle,
  colors,
}: {
  startAngle: number;
  sweepAngle: number;
  colors: readonly [string, string, string, string];
}) {
  const geos = useMemo(() => {
    return {
      bottom: createClosedCakeWedgeGeo(1.02, 0.56, startAngle, sweepAngle),
      midIcing: createClosedCakeWedgeGeo(1.05, 0.09, startAngle, sweepAngle),
      upper: createClosedCakeWedgeGeo(0.72, 0.44, startAngle, sweepAngle),
      topGlaze: createClosedCakeWedgeGeo(0.75, 0.07, startAngle, sweepAngle),
    };
  }, [startAngle, sweepAngle]);

  useEffect(() => {
    return () => {
      geos.bottom.dispose();
      geos.midIcing.dispose();
      geos.upper.dispose();
      geos.topGlaze.dispose();
    };
  }, [geos]);

  return (
    <>
      <mesh geometry={geos.bottom} position={[0, 0, 0]}>
        <meshStandardMaterial color={colors[0]} roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh geometry={geos.midIcing} position={[0, 0.56, 0]}>
        <meshStandardMaterial color={colors[1]} roughness={0.68} metalness={0.02} />
      </mesh>
      <mesh geometry={geos.upper} position={[0, 0.65, 0]}>
        <meshStandardMaterial color={colors[2]} roughness={0.76} metalness={0.04} />
      </mesh>
      <mesh geometry={geos.topGlaze} position={[0, 1.09, 0]}>
        <meshStandardMaterial color={colors[3]} metalness={0.14} roughness={0.55} />
      </mesh>
    </>
  );
}

function InWorldCakeStation({
  mission,
  completed,
  isZoomed,
  cakeStage,
  onSelect,
  isDark = true,
}: {
  mission: IslandMission;
  completed: boolean;
  isZoomed: boolean;
  cakeStage: CakeStage3D;
  onSelect: () => void;
  isDark?: boolean;
}) {
  const sliceRef = useRef<THREE.Group>(null);
  const flameRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Orient the cut wedge diagonally forward-right toward the camera so solid inner faces shine
  const sliceAngleStart = -Math.PI * 0.55;
  const sliceAngleLen = Math.PI * 0.34;
  const mainAngleStart = sliceAngleStart + sliceAngleLen;
  const mainAngleLen = Math.PI * 2 - sliceAngleLen;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (sliceRef.current) {
      const targetOut = cakeStage === 'sliced' ? 0.92 : 0;
      const targetLift = cakeStage === 'sliced' ? 0.42 : 0;
      const midAngle = sliceAngleStart + sliceAngleLen / 2;
      // RotateX(-PI/2) maps 2D shape (cos a, sin a) to 3D (cos a, 0, -sin a)
      sliceRef.current.position.x = THREE.MathUtils.lerp(
        sliceRef.current.position.x,
        Math.cos(midAngle) * targetOut,
        Math.min(1, delta * 5)
      );
      sliceRef.current.position.z = THREE.MathUtils.lerp(
        sliceRef.current.position.z,
        -Math.sin(midAngle) * targetOut,
        Math.min(1, delta * 5)
      );
      sliceRef.current.position.y = THREE.MathUtils.lerp(
        sliceRef.current.position.y,
        0.54 + targetLift,
        Math.min(1, delta * 5)
      );
    }

    flameRefs.current.forEach((flame, idx) => {
      if (!flame) return;
      const s = 1 + Math.sin(t * 14 + idx) * 0.16;
      flame.scale.set(s, s * 1.25, s);
    });
  });

  const stoneTex = useMemo(() => getStoneSurfaceTexture(isDark), [isDark]);
  const candleAngles = [0.8, 2.0, 3.2, 4.4, 5.5];

  return (
    <group
      position={[mission.position[0], 0.35, mission.position[2]]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <SoftContactShadow position={[0, 0.008, 0]} radiusX={1.58} radiusZ={1.58} opacity={isDark ? 0.52 : 0.34} isDark={isDark} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[1.35, 1.72, 36]} />
        <meshStandardMaterial
          color={completed ? '#e6bc7c' : '#cf7b99'}
          emissive={completed ? '#cfa260' : '#9d3b5c'}
          emissiveIntensity={isZoomed ? 0.72 : 0.34}
          roughness={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Stepped Pedestal & Beveled Champagne Platter */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.42, 1.5, 0.1, 32]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#281d42' : '#e3d7c7'} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.26, 1.38, 0.4, 32]} />
        <meshStandardMaterial map={stoneTex} color={isDark ? '#38275c' : '#f1e8dc'} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.32, 1.38, 0.08, 32]} />
        <meshStandardMaterial color="#dfb576" metalness={0.44} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.545, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.29, 0.022, 8, 36]} />
        <meshStandardMaterial color="#e8c488" metalness={0.5} roughness={0.28} />
      </mesh>

      {/* Solid Closed Main Cake Body */}
      <group position={[0, 0.54, 0]}>
        <SolidCakeStack
          startAngle={mainAngleStart}
          sweepAngle={mainAngleLen}
          colors={
            isDark
              ? ['#2c3866', '#c46c8a', '#59366c', '#e6c17d']
              : ['#89a2c2', '#e5b2c2', '#c0aecf', '#e7c988']
          }
        />
      </group>

      {/* Solid Closed Separable 3D Cake Wedge Slice */}
      <group ref={sliceRef} position={[0, 0.54, 0]}>
        <SolidCakeStack
          startAngle={sliceAngleStart}
          sweepAngle={sliceAngleLen}
          colors={
            isDark
              ? ['#39497e', '#d6859f', '#72498a', '#eed199']
              : ['#9db4d0', '#eed0da', '#d4c6e0', '#f1dab0']
          }
        />
      </group>

      {/* 5 Candles + Warm Candlelight Pool When Lit */}
      {candleAngles.map((ang, idx) => (
        <group key={ang} position={[Math.sin(ang) * 0.45, 1.85, Math.cos(ang) * 0.45]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.35, 8]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#e6bc7c' : '#fbf4ea'} roughness={0.62} />
          </mesh>
          {cakeStage === 'lit' && (
            <mesh
              ref={(el) => {
                flameRefs.current[idx] = el;
              }}
              position={[0, 0.24, 0]}
            >
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color="#f5cf86" emissive="#e8b256" emissiveIntensity={1} />
            </mesh>
          )}
        </group>
      ))}
      {cakeStage === 'lit' && (
        <pointLight position={[0, 2.25, 0]} color="#f6c284" intensity={isDark ? 1.1 : 0.75} distance={6.5} />
      )}

      {!isZoomed && (
        <LabelSprite
          text={`${completed ? '✅' : '🎂'} ${mission.shortLabel}`}
          position={[0, 2.75, 0]}
          scale={[2.65, 0.56, 1]}
          borderColor={isDark ? '#d887a0' : '#9b445e'}
          isDark={isDark}
        />
      )}
    </group>
  );
}

function InWorldGiftStation({
  mission,
  completed,
  isZoomed,
  giftOpened,
  onSelect,
  isDark = true,
}: {
  mission: IslandMission;
  completed: boolean;
  isZoomed: boolean;
  giftOpened: boolean;
  onSelect: () => void;
  isDark?: boolean;
}) {
  const lidRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!lidRef.current) return;
    const targetY = giftOpened ? 1.48 : 1.02;
    const targetRot = giftOpened ? -0.45 : 0;
    lidRef.current.position.y = THREE.MathUtils.lerp(
      lidRef.current.position.y,
      targetY,
      Math.min(1, delta * 5)
    );
    lidRef.current.rotation.x = THREE.MathUtils.lerp(
      lidRef.current.rotation.x,
      targetRot,
      Math.min(1, delta * 5)
    );
  });

  return (
    <group
      position={[mission.position[0], 0.35, mission.position[2]]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <SoftContactShadow position={[0, 0.008, 0]} radiusX={0.96} radiusZ={0.96} opacity={isDark ? 0.52 : 0.34} isDark={isDark} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[1.18, 1.52, 36]} />
        <meshStandardMaterial
          color={completed ? '#cfa36b' : '#b87d92'}
          emissive={completed ? '#b5834a' : '#8c546a'}
          emissiveIntensity={isZoomed ? 0.45 : 0.2}
          roughness={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Beveled Cushion Plinth + Gift Box + Champagne Satin Ribbons */}
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.38, 0.1, 1.38]} />
        <meshStandardMaterial color={isDark ? '#261b42' : '#e6dacf'} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.85, 1.15]} />
        <meshStandardMaterial color={isDark ? '#9d3b5c' : '#d1839c'} roughness={0.78} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[1.2, 0.87, 0.22]} />
        <meshStandardMaterial color="#dfb576" metalness={0.44} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[0.22, 0.87, 1.2]} />
        <meshStandardMaterial color="#dfb576" metalness={0.44} roughness={0.3} />
      </mesh>

      {/* Gift Lid + Double-Loop Champagne Bow */}
      <group ref={lidRef} position={[0, 1.02, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.28, 0.2, 1.28]} />
          <meshStandardMaterial color={isDark ? '#472c61' : '#aa99bd'} roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[1.31, 0.21, 0.22]} />
          <meshStandardMaterial color="#d4a66a" metalness={0.48} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.22, 0.21, 1.31]} />
          <meshStandardMaterial color="#d4a66a" metalness={0.48} roughness={0.32} />
        </mesh>
        {[0, Math.PI / 2].map((rot, bIdx) => (
          <mesh key={bIdx} position={[0, 0.16, 0]} rotation={[0.18, rot, 0]} castShadow>
            <torusGeometry args={[0.2, 0.055, 10, 20]} />
            <meshStandardMaterial color="#d4a66a" metalness={0.52} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 0.16, 0]}>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshStandardMaterial color="#e5bc82" metalness={0.56} roughness={0.26} />
        </mesh>
      </group>

      {!isZoomed && (
        <LabelSprite
          text={`${completed ? '✅' : '🎁'} ${mission.shortLabel}`}
          position={[0, 2.25, 0]}
          scale={[2.65, 0.56, 1]}
          borderColor={isDark ? '#e8c488' : '#9a6c2d'}
          isDark={isDark}
        />
      )}
    </group>
  );
}

// City textures & labels read directly from shared BALLOON_ROUTE_STOPS (no index shift)

function useBalloonEnvelopeTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const stripes = ['#1e3a8a', '#be185d', '#2e1065', '#f472b6'];
      const cols = 12;
      const colW = canvas.width / cols;
      for (let i = 0; i < cols; i += 1) {
        ctx.fillStyle = stripes[i % stripes.length];
        ctx.fillRect(i * colW, 0, colW, canvas.height);

        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(i * colW, 0, 3, canvas.height);
      }

      ctx.fillStyle = 'rgba(255, 250, 245, 0.08)';
      for (let y = 0; y < canvas.height; y += 6) {
        ctx.fillRect(0, y, canvas.width, 1);
      }

      ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.fillRect(0, canvas.height * 0.46, canvas.width, 12);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function useWickerBasketTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 8) {
        for (let x = 0; x < 128; x += 16) {
          const offset = (y / 8) % 2 === 0 ? 0 : 8;
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect((x + offset) % 128, y, 12, 5);
          ctx.fillStyle = '#78350f';
          ctx.fillRect((x + offset + 12) % 128, y, 4, 8);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function createFallbackCityTexture(cityIdx: number, label: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, '#161b36');
    bg.addColorStop(0.5, '#251c45');
    bg.addColorStop(1, '#1c2442');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle twilight clouds + city avenue clusters
    for (let i = 0; i < 280; i += 1) {
      const x = (i * 197 + cityIdx * 83) % c.width;
      const y = (i * 131 + cityIdx * 47) % c.height;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(244, 180, 118, 0.5)' : 'rgba(229, 179, 202, 0.28)';
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(250, 240, 220, 0.38)';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, c.width / 2, c.height / 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(0.84, 0.88);
  tex.offset.set(0, 0.06);
  return tex;
}

function usePreloadedCityTextures() {
  const [cityTextures, setCityTextures] = useState<THREE.Texture[]>([]);
  const loadedRef = useRef<(THREE.Texture | null)[]>([]);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();

    const fallbacks = BALLOON_ROUTE_STOPS.map((city, idx) =>
      createFallbackCityTexture(idx, city.name.toUpperCase())
    );
    loadedRef.current = BALLOON_ROUTE_STOPS.map(() => null);
    setCityTextures(fallbacks);

    const configureTexture = (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(0.84, 0.88);
      tex.offset.set(0, 0.06);
      tex.needsUpdate = true;
    };

    BALLOON_ROUTE_STOPS.forEach((city, idx) => {
      loader.load(
        city.skySrc,
        (skyTex) => {
          if (cancelled) {
            skyTex.dispose();
            return;
          }
          configureTexture(skyTex);
          loadedRef.current[idx] = skyTex;
          setCityTextures(
            BALLOON_ROUTE_STOPS.map((_, i) => loadedRef.current[i] ?? fallbacks[i])
          );
        },
        undefined,
        (err) => {
          console.warn(
            `[BalloonFlight] Top-down sky texture failed for "${city.name}" at "${city.skySrc}", trying fallback "${city.fallbackSrc}".`,
            err
          );
          if (cancelled) return;
          loader.load(
            city.fallbackSrc,
            (fbTex) => {
              if (cancelled) {
                fbTex.dispose();
                return;
              }
              configureTexture(fbTex);
              loadedRef.current[idx] = fbTex;
              setCityTextures(
                BALLOON_ROUTE_STOPS.map((_, i) => loadedRef.current[i] ?? fallbacks[i])
              );
            },
            undefined,
            (fbErr) => {
              console.error(
                `[BalloonFlight] Fallback texture failed for "${city.name}" at "${city.fallbackSrc}".`,
                fbErr
              );
            }
          );
        }
      );
    });

    return () => {
      cancelled = true;
      loadedRef.current.forEach((t) => t?.dispose());
      loadedRef.current = [];
      fallbacks.forEach((t) => t.dispose());
    };
  }, []);

  return cityTextures;
}

function useCloudEnvelopeTexture() {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      // Rich dark-pastel twilight storm/moonlit cloud canvas (prevents blinding white flash)
      const base = ctx.createLinearGradient(0, 0, 0, c.height);
      base.addColorStop(0, '#1e2447');
      base.addColorStop(0.5, '#332b59');
      base.addColorStop(1, '#282348');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, c.width, c.height);

      // Soft overlapping moonlit lavender & dusty-rose cumulus puffs
      const lobes: [number, number, number, string][] = [
        [110, 115, 175, 'rgba(92, 86, 134, 0.8)'],
        [345, 95, 200, 'rgba(118, 98, 148, 0.74)'],
        [595, 125, 185, 'rgba(148, 114, 156, 0.68)'],
        [195, 265, 215, 'rgba(136, 122, 168, 0.78)'],
        [455, 250, 225, 'rgba(176, 138, 174, 0.66)'],
        [665, 275, 185, 'rgba(104, 96, 146, 0.76)'],
        [95, 405, 190, 'rgba(112, 92, 142, 0.78)'],
        [365, 415, 205, 'rgba(154, 124, 162, 0.7)'],
        [605, 400, 195, 'rgba(96, 94, 142, 0.78)'],
      ];
      for (const [cx, cy, r, fill] of lobes) {
        const g = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r);
        g.addColorStop(0, fill);
        g.addColorStop(0.65, fill.replace(/[\d.]+\)$/, '0.32)'));
        g.addColorStop(1, 'rgba(34, 30, 62, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    setTexture(tex);

    return () => {
      tex.dispose();
    };
  }, []);

  return texture;
}

function FullWidthCityTerrain({
  textures,
  cityIndex,
  visible,
  legProgress,
  balloonX,
  balloonZ,
}: {
  textures: THREE.Texture[];
  cityIndex: number;
  visible: boolean;
  legProgress: number;
  balloonX: number;
  balloonZ: number;
}) {
  const cityGroundRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const texture = textures[cityIndex] ?? textures[0] ?? null;

  useEffect(() => {
    if (cityGroundRef.current) {
      cityGroundRef.current.visible = visible;
    }
    if (matRef.current && texture) {
      if (cityIndex === 0) {
        // Frame Sikandrabad's Sudiksha Pathology Center cleanly near center without hitting outer edges
        texture.repeat.set(0.78, 0.78);
        texture.offset.set(0.16 + legProgress * 0.04, 0.01);
      } else {
        texture.repeat.set(0.84, 0.88);
        texture.offset.set(legProgress * 0.16, 0.06);
      }
      texture.needsUpdate = true;
      matRef.current.map = texture;
      matRef.current.needsUpdate = true;
    }
  }, [visible, texture, cityIndex, legProgress]);

  useFrame(() => {
    if (cityGroundRef.current) {
      cityGroundRef.current.visible = visible;
    }
    if (visible && texture) {
      if (cityIndex === 0) {
        texture.repeat.set(0.78, 0.78);
        texture.offset.set(0.16 + legProgress * 0.04, 0.01);
      } else {
        texture.repeat.set(0.84, 0.88);
        texture.offset.set(legProgress * 0.16, 0.06);
      }
    }
  });

  if (!texture) return null;

  return (
    <mesh
      ref={cityGroundRef}
      visible={visible}
      position={[balloonX + 4 - legProgress * 10, 0, balloonZ - 14]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[240, 240]} />
      <meshBasicMaterial
        ref={matRef}
        map={texture}
        side={THREE.DoubleSide}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}

function HorizonCitySignpost({
  visible,
  label,
  legProgress,
  balloonX,
  balloonZ,
  isDark = true,
}: {
  visible: boolean;
  label: string;
  legProgress: number;
  balloonX: number;
  balloonZ: number;
  isDark?: boolean;
}) {
  const beaconRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (beaconRef.current && visible) {
      beaconRef.current.rotation.y = clock.getElapsedTime() * 1.4;
      const s = 1 + Math.sin(clock.getElapsedTime() * 3.5) * 0.12;
      beaconRef.current.scale.setScalar(s);
    }
  });

  if (!visible) return null;

  // Draws smoothly closer from the distant right horizon as legProgress approaches 1
  const distAhead = 27 - legProgress * 17;

  return (
    <group position={[balloonX + distAhead, 6.2, balloonZ - 16]}>
      <mesh ref={beaconRef}>
        <torusGeometry args={[1.65, 0.16, 12, 32]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f472b6"
          emissiveIntensity={0.95}
        />
      </mesh>
      <mesh position={[0, -3.1, 0]}>
        <cylinderGeometry args={[0.08, 0.3, 6.4, 12]} />
        <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.6} transparent opacity={0.65} />
      </mesh>
      <LabelSprite
        text={`✨ ${label}`}
        position={[0, 2.45, 0]}
        scale={[7.2, 1.25, 1]}
        borderColor="#fbbf24"
        isDark={isDark}
      />
    </group>
  );
}

function CloudBankWipe({ wipeProgress }: { wipeProgress: number }) {
  const envelopeRef = useRef<THREE.Group>(null);
  const veilMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const puffsGroupRef = useRef<THREE.Group>(null);
  const cloudTexture = useCloudEnvelopeTexture();

  const cloudPuffs = useMemo(
    () =>
      [
        [-5.2, -1.2, -3.2, 2.5, -1],
        [-2.2, -0.8, -3.8, 2.9, -1],
        [1.8, -1.0, -3.5, 2.8, 1],
        [5.0, -1.3, -3.1, 2.4, 1],
        [-4.2, 1.5, -3.6, 2.4, -1],
        [0.0, 1.4, -4.1, 3.1, -1],
        [4.4, 1.6, -3.4, 2.5, 1],
        [-1.8, 0.2, -2.5, 2.6, -1],
        [2.2, 0.3, -2.6, 2.7, 1],
        [-0.2, -2.2, -2.8, 2.7, 1],
      ] as [number, number, number, number, number][],
    []
  );

  // Smooth envelope: close in (0..0.25) -> 100% pure cloud wall (0.25..0.75) -> part cleanly (0.75..1.0)
  const isActive = wipeProgress > 0.005 && wipeProgress < 0.995;
  let cover = 0;
  let partOffset = 0;
  if (isActive) {
    if (wipeProgress < 0.25) {
      const u = wipeProgress / 0.25;
      cover = u * u * (3 - 2 * u);
      partOffset = (1 - cover) * 7.5;
    } else if (wipeProgress <= 0.75) {
      cover = 1;
      partOffset = 0;
    } else {
      const u = (wipeProgress - 0.75) / 0.25;
      const eased = u * u * (3 - 2 * u);
      cover = 1 - eased;
      partOffset = -eased * 8.0;
    }
  }

  useEffect(() => {
    if (veilMatRef.current && cloudTexture) {
      veilMatRef.current.map = cloudTexture;
      veilMatRef.current.needsUpdate = true;
    }
  }, [cloudTexture]);

  useFrame(({ camera, clock }) => {
    const grp = envelopeRef.current;
    if (!grp) return;
    grp.visible = isActive;
    if (!isActive) return;

    grp.position.copy(camera.position);
    grp.quaternion.copy(camera.quaternion);

    const t = clock.getElapsedTime();
    if (veilMatRef.current) {
      veilMatRef.current.opacity = cover;
    }
    if (puffsGroupRef.current) {
      puffsGroupRef.current.children.forEach((child, idx) => {
        const p = cloudPuffs[idx];
        const m = child as THREE.Mesh;
        if (!p || !m) return;
        const dir = p[4];
        m.position.set(
          p[0] + dir * partOffset + Math.sin(t * 0.9 + idx) * 0.25,
          p[1] + Math.cos(t * 0.7 + idx) * 0.18,
          p[2]
        );
        m.scale.setScalar(p[3] * (0.85 + cover * 0.3));
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.min(0.96, cover * 1.15);
      });
    }
  });

  return (
    <group ref={envelopeRef} visible={false}>
      {/* Camera-space full-frustum painted cloud bank guaranteeing 100% pure clouds at peak */}
      <mesh position={[0, 0, -1.6]} renderOrder={20}>
        <planeGeometry args={[18, 12]} />
        <meshBasicMaterial
          ref={veilMatRef}
          map={cloudTexture ?? undefined}
          transparent
          opacity={0}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <group ref={puffsGroupRef}>
        {cloudPuffs.map((p, idx) => (
          <mesh key={idx} position={[p[0], p[1], p[2]]} renderOrder={21}>
            <sphereGeometry args={[1, 14, 12]} />
            <meshBasicMaterial
              color={idx % 3 === 0 ? '#3d3666' : idx % 3 === 1 ? '#5e4c7d' : '#7a6696'}
              transparent
              opacity={0}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function DriftingSkyClouds3D({
  balloonPhase,
  cityIndex,
}: {
  balloonPhase: BalloonPhase3D;
  cityIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const cloudOffsets = useMemo(
    () =>
      [
        [-22, 8.2, -8.5, 1.3],
        [-14, 7.4, -5.5, 1.05],
        [-7, 8.6, -9.5, 1.45],
        [0, 7.7, -6.2, 1.15],
        [7, 8.5, -8.8, 1.35],
        [15, 7.3, -5.8, 1.1],
        [23, 8.7, -9.2, 1.25],
      ] as [number, number, number, number][],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((child, idx) => {
      const base = cloudOffsets[idx];
      if (!base) return;
      if (balloonPhase === 'cruising' && cityIndex === 0) {
        // Keep Sikandrabad clouds framing outer edges so the Pathology Center stays unobstructed
        const isLeftFlank = idx % 2 === 0;
        const flankX = isLeftFlank
          ? -19 - (idx % 3) * 2.5 + Math.sin(t * 0.25 + idx) * 1.1
          : 13.5 + (idx % 3) * 2.5 + Math.cos(t * 0.25 + idx) * 1.1;
        const flankZ = idx % 3 === 1 ? -19 : base[2];
        child.position.set(flankX, base[1] + Math.sin(t * 0.5 + idx) * 0.18, flankZ);
      } else {
        const drift =
          balloonPhase === 'cruising'
            ? 24 - (((t * 2.2 + idx * 7.5) % 52))
            : base[0] + Math.sin(t * 0.25 + idx) * 1.4;
        child.position.set(drift, base[1] + Math.sin(t * 0.5 + idx) * 0.18, base[2]);
      }
    });
  });

  return (
    <group ref={groupRef} visible={balloonPhase !== 'idle'}>
      {cloudOffsets.map((c, idx) => (
        <group key={idx} position={[c[0], c[1], c[2]]} scale={c[3]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.05, 12, 10]} />
            <meshStandardMaterial color="#e0e7ff" transparent opacity={0.82} roughness={0.9} />
          </mesh>
          <mesh position={[-0.85, -0.15, 0.12]}>
            <sphereGeometry args={[0.78, 10, 8]} />
            <meshStandardMaterial color="#fbcfe8" transparent opacity={0.78} roughness={0.9} />
          </mesh>
          <mesh position={[0.88, -0.12, -0.08]}>
            <sphereGeometry args={[0.82, 10, 8]} />
            <meshStandardMaterial color="#c7d2fe" transparent opacity={0.78} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SkyBirds3D({ balloonPhase }: { balloonPhase: BalloonPhase3D }) {
  const birdRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    if (balloonPhase === 'idle') return;
    const t = clock.getElapsedTime();
    birdRefs.current.forEach((bird, idx) => {
      if (!bird) return;
      const x = ((t * (2.6 + idx * 0.35) + idx * 9) % 48) - 24;
      const y = 11.2 + (idx % 3) * 1.4 + Math.sin(t * 2.2 + idx) * 0.45;
      const z = -6.5 + (idx % 2) * 2.5;
      bird.position.set(x, y, z);

      const leftWing = bird.children[0];
      const rightWing = bird.children[1];
      const flap = Math.sin(t * 10 + idx * 1.7) * 0.55;
      if (leftWing) leftWing.rotation.z = flap;
      if (rightWing) rightWing.rotation.z = -flap;
    });
  });

  return (
    <group visible={balloonPhase !== 'idle'}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <group
          key={idx}
          ref={(el) => {
            birdRefs.current[idx] = el;
          }}
        >
          <mesh position={[-0.16, 0, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.32, 0.03, 0.1]} />
            <meshBasicMaterial color="#fde68a" />
          </mesh>
          <mesh position={[0.16, 0, 0]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.32, 0.03, 0.1]} />
            <meshBasicMaterial color="#fde68a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function InWorldBalloonStation({
  mission,
  completed,
  balloonPhase,
  balloonCityIndex,
  flightThrustActive,
  flightLegProgress,
  cloudWipeProgress,
  showCityTerrain,
  balloonGroupRef,
  onSelect,
  onLanded,
  isDark = true,
}: {
  mission: IslandMission;
  completed: boolean;
  balloonPhase: BalloonPhase3D;
  balloonCityIndex: number;
  flightThrustActive: boolean;
  flightLegProgress: number;
  cloudWipeProgress: number;
  showCityTerrain: boolean;
  balloonGroupRef: React.RefObject<THREE.Group | null>;
  onSelect: () => void;
  onLanded?: () => void;
  isDark?: boolean;
}) {
  const envelopeTexture = useBalloonEnvelopeTexture();
  const cityTextures = usePreloadedCityTextures();
  const wickerTexture = useWickerBasketTexture();
  const sudikshaTex = useAvatarSpriteTexture(ASSETS.avatars.womenWalking.src, 'women');
  const companionTex = useAvatarSpriteTexture(ASSETS.avatars.menWalking.src, 'men');

  const envelopeRef = useRef<THREE.Group>(null);
  const basketRef = useRef<THREE.Group>(null);
  const burnerFlameRef = useRef<THREE.Mesh>(null);
  const burnerCoreRef = useRef<THREE.Mesh>(null);
  const burnerLightRef = useRef<THREE.PointLight>(null);
  const flareBoostRef = useRef(0);

  const prevPhaseRef = useRef<BalloonPhase3D>(balloonPhase);
  const landingTRef = useRef(0);
  const landStartRef = useRef(new THREE.Vector3(mission.position[0], 0.35, mission.position[2]));
  const landedNotifiedRef = useRef(false);

  useEffect(() => {
    if (balloonPhase === 'rising' || balloonPhase === 'cruising' || flightThrustActive) {
      flareBoostRef.current = 1.0;
    }
    if (balloonPhase === 'landing' && prevPhaseRef.current !== 'landing' && balloonGroupRef.current) {
      landStartRef.current.copy(balloonGroupRef.current.position);
      landingTRef.current = 0;
      landedNotifiedRef.current = false;
    }
    prevPhaseRef.current = balloonPhase;
  }, [balloonPhase, balloonCityIndex, flightThrustActive, balloonGroupRef]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const grp = balloonGroupRef.current;
    if (!grp) return;
    const t = clock.getElapsedTime();

    flareBoostRef.current = Math.max(0, flareBoostRef.current - dt * 0.7);

    if (balloonPhase === 'idle') {
      grp.position.set(mission.position[0], 0.35 + Math.sin(t * 1.4) * 0.04, mission.position[2]);
      grp.rotation.y = Math.sin(t * 0.5) * 0.08;
    } else if (balloonPhase === 'rising') {
      const targetX = mission.position[0];
      const targetY = 12.2;
      grp.position.x = THREE.MathUtils.lerp(grp.position.x, targetX, Math.min(1, dt * 1.2));
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, Math.min(1, dt * 1.45));
      grp.position.z = THREE.MathUtils.lerp(grp.position.z, mission.position[2], Math.min(1, dt * 1.4));
      grp.rotation.y = Math.sin(t * 0.6) * 0.14;
    } else if (balloonPhase === 'cruising') {
      const targetX = mission.position[0] + flightLegProgress * 5.2;
      const targetY = 12.3 + Math.sin(t * 0.75) * 0.28;
      grp.position.x = THREE.MathUtils.lerp(grp.position.x, targetX, Math.min(1, dt * 2.2));
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, Math.min(1, dt * 2.2));
      grp.position.z = mission.position[2] + Math.cos(t * 0.45) * 0.25;
      grp.rotation.y = Math.sin(t * 0.5) * 0.08;
    } else if (balloonPhase === 'landing') {
      landingTRef.current = Math.min(1, landingTRef.current + dt / 2.6);
      const u = landingTRef.current;
      const eased = u * u * (3 - 2 * u);
      const arcLift = Math.sin(Math.PI * eased) * 2.0;

      grp.position.x = THREE.MathUtils.lerp(landStartRef.current.x, mission.position[0], eased);
      grp.position.z = THREE.MathUtils.lerp(landStartRef.current.z, mission.position[2], eased);
      grp.position.y = THREE.MathUtils.lerp(landStartRef.current.y, 0.35, eased) + arcLift;
      grp.rotation.y = Math.sin(t * 0.55) * 0.12 * (1 - eased);

      if (u >= 0.99 && !landedNotifiedRef.current) {
        landedNotifiedRef.current = true;
        onLanded?.();
      }
    }

    if (envelopeRef.current) {
      const tiltTarget = flightThrustActive ? -0.14 : Math.sin(t * 0.85) * 0.045;
      envelopeRef.current.rotation.z = THREE.MathUtils.lerp(
        envelopeRef.current.rotation.z,
        balloonPhase !== 'idle' ? tiltTarget : Math.sin(t * 0.6) * 0.015,
        Math.min(1, dt * 4)
      );
      envelopeRef.current.rotation.x =
        balloonPhase !== 'idle' ? Math.cos(t * 0.72) * 0.03 : 0;
    }

    if (basketRef.current) {
      const swayAmp = balloonPhase !== 'idle' ? 0.068 : 0.018;
      basketRef.current.rotation.z =
        (flightThrustActive ? 0.06 : 0) + Math.sin(t * 1.45 - 0.5) * swayAmp;
      basketRef.current.rotation.x = Math.cos(t * 1.12) * swayAmp * 0.65;
    }

    const isBurning = balloonPhase === 'rising' || balloonPhase === 'cruising' || flightThrustActive;
    const flicker = 1 + Math.sin(t * 21) * 0.18 + Math.cos(t * 33) * 0.1;
    const baseFlameScale = isBurning
      ? (1.05 + flareBoostRef.current * 0.65 + (flightThrustActive ? 0.35 : 0)) * flicker
      : 0.24;

    if (burnerFlameRef.current) {
      burnerFlameRef.current.scale.set(
        baseFlameScale * 0.88,
        baseFlameScale * 1.45,
        baseFlameScale * 0.88
      );
    }
    if (burnerCoreRef.current) {
      burnerCoreRef.current.scale.setScalar(baseFlameScale * 0.72);
    }
    if (burnerLightRef.current) {
      const targetIntensity = isBurning
        ? (2.6 + flareBoostRef.current * 2.0) * flicker
        : balloonPhase === 'landing'
          ? 0.75
          : 0.4;
      burnerLightRef.current.intensity = THREE.MathUtils.lerp(
        burnerLightRef.current.intensity,
        targetIntensity,
        Math.min(1, dt * 7)
      );
    }
  });

  const activeStop = BALLOON_ROUTE_STOPS[balloonCityIndex] ?? BALLOON_ROUTE_STOPS[0];
  const currentCityMarkerLabel = activeStop.markerLabel;

  return (
    <group>
      {/* Cozy Balloon Launch Clearing & Stone Terrace Near Island Edge (Hidden Whenever City Flight Active) */}
      <group
        visible={!(showCityTerrain && balloonPhase !== 'idle')}
        position={[mission.position[0], 0.36, mission.position[2]]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[1.85, 1.98, 0.05, 8]} />
          <meshStandardMaterial color={isDark ? '#2e2547' : '#e5d9cc'} roughness={0.82} metalness={0.02} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <ringGeometry args={[1.42, 1.72, 36]} />
          <meshStandardMaterial
            color={completed ? '#d9ae6c' : '#8da3bf'}
            emissive={completed ? '#c2904a' : '#657c9c'}
            emissiveIntensity={0.22}
            roughness={0.62}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* 4 Low Honey-Oak & Champagne Mooring Bollards + 2 Soft Shore Lanterns */}
        {[
          [-1.35, -1.35],
          [1.35, -1.35],
          [-1.35, 1.35],
          [1.35, 1.35],
        ].map(([bx, bz], idx) => (
          <group key={idx} position={[bx, 0.16, bz]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.075, 0.095, 0.28, 8]} />
              <meshStandardMaterial color={isDark ? '#6b4938' : '#b28567'} roughness={0.78} />
            </mesh>
            {idx < 2 && (
              <mesh position={[0, 0.2, 0]}>
                <sphereGeometry args={[0.085, 10, 8]} />
                <meshStandardMaterial
                  color="#f6cfa0"
                  emissive="#e8a45c"
                  emissiveIntensity={0.68}
                  roughness={0.45}
                />
              </mesh>
            )}
          </group>
        ))}
        <pointLight position={[0, 0.85, 0]} color="#f4bd86" intensity={0.72} distance={5.5} />
      </group>

      {/* Full-Width Downward City Sky Ground Plane Directly Beneath Balloon */}
      <FullWidthCityTerrain
        textures={cityTextures}
        cityIndex={balloonCityIndex}
        visible={showCityTerrain && balloonPhase !== 'idle'}
        legProgress={flightLegProgress}
        balloonX={mission.position[0]}
        balloonZ={mission.position[2]}
      />

      {/* Glowing Current-City Marker Matching the Active City View Below */}
      <HorizonCitySignpost
        visible={showCityTerrain && balloonPhase === 'cruising'}
        label={currentCityMarkerLabel}
        legProgress={flightLegProgress}
        balloonX={mission.position[0]}
        balloonZ={mission.position[2]}
        isDark={isDark}
      />

      {/* 100%-Screen Camera-Enveloping Cloud Bank Submersion Between Transitions */}
      <CloudBankWipe wipeProgress={cloudWipeProgress} />

      {/* Layered 3D Drifting Clouds & Flying Birds */}
      <DriftingSkyClouds3D balloonPhase={balloonPhase} cityIndex={balloonCityIndex} />
      <SkyBirds3D balloonPhase={balloonPhase} />

      {/* Textured 3D Hot Air Balloon With Sudiksha & Companion Riding Inside */}
      <group
        ref={balloonGroupRef}
        position={[mission.position[0], 0.35, mission.position[2]]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        {/* Detailed Woven Wicker Basket + Open-Air Rigging Ropes + Riders Clearly Visible Inside */}
        <group ref={basketRef} position={[0, 0.85, 0]}>
          <mesh position={[0, -0.34, 0]}>
            <boxGeometry args={[1.08, 0.64, 1.08]} />
            <meshStandardMaterial map={wickerTexture} roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.0, 0]}>
            <boxGeometry args={[1.16, 0.1, 1.16]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.45} metalness={0.2} />
          </mesh>

          {[
            [-0.46, -0.46],
            [0.46, -0.46],
            [-0.46, 0.46],
            [0.46, 0.46],
          ].map(([sx, sz], i) => (
            <mesh key={i} position={[sx, 0.92, sz]}>
              <cylinderGeometry args={[0.025, 0.025, 1.85, 6]} />
              <meshStandardMaterial color="#fef3c7" />
            </mesh>
          ))}

          {balloonPhase !== 'idle' && sudikshaTex && (
            <sprite position={[-0.25, 0.48, 0.22]} scale={[1.1, 1.38, 1]} renderOrder={6}>
              <spriteMaterial
                map={sudikshaTex}
                transparent
                alphaTest={0.22}
                depthWrite={false}
              />
            </sprite>
          )}
          {balloonPhase !== 'idle' && companionTex && (
            <sprite position={[0.25, 0.46, 0.16]} scale={[1.05, 1.32, 1]} renderOrder={6}>
              <spriteMaterial
                map={companionTex}
                transparent
                alphaTest={0.22}
                depthWrite={false}
              />
            </sprite>
          )}
        </group>

        {/* Warm Glowing Burner Flame & Throat PointLight (Cleanly Above Riders' Heads) */}
        <pointLight
          ref={burnerLightRef}
          position={[0, 2.7, 0]}
          color="#fb923c"
          intensity={0.45}
          distance={11}
        />
        <mesh ref={burnerFlameRef} position={[0, 2.55, 0]}>
          <coneGeometry args={[0.21, 0.48, 12]} />
          <meshBasicMaterial color="#fb923c" transparent opacity={0.9} />
        </mesh>
        <mesh ref={burnerCoreRef} position={[0, 2.5, 0]}>
          <coneGeometry args={[0.12, 0.3, 10]} />
          <meshBasicMaterial color="#fef08a" transparent opacity={0.96} />
        </mesh>

        {/* Sculpted Ribbed Woven Fabric Envelope (Elevated Cleanly Above Burner & Riders) */}
        <group ref={envelopeRef} position={[0, 4.3, 0]}>
          <mesh scale={[1, 1.18, 1]}>
            <sphereGeometry args={[1.38, 32, 24]} />
            <meshStandardMaterial
              map={envelopeTexture}
              emissive="#2e1065"
              emissiveIntensity={0.24}
              roughness={0.58}
            />
          </mesh>
          <mesh position={[0, -1.18, 0]}>
            <cylinderGeometry args={[0.62, 0.44, 0.55, 24]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <torusGeometry args={[1.37, 0.055, 10, 36]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.9, 0]}>
            <torusGeometry args={[0.72, 0.045, 8, 28]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.45} roughness={0.35} />
          </mesh>
        </group>

        {balloonPhase === 'idle' && (
          <LabelSprite
            text={`${completed ? '✅' : '🎈'} ${mission.shortLabel}`}
            position={[0, 6.45, 0]}
            scale={[2.85, 0.62, 1]}
            borderColor="#60a5fa"
            isDark={isDark}
          />
        )}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Real Walking Characters (women walking.png & men walking .png)             */
/* -------------------------------------------------------------------------- */
function useAvatarSpriteTexture(
  src: string,
  characterKind: 'women' | 'men'
) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      canvas.width = 440;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sx = img.width * 0.24;
      const sy = img.height * 0.04;
      const sw = img.width * 0.52;
      const sh = img.height * 0.92;
      ctx.drawImage(img, sx, sy, sw, sh, 12, 12, 416, 536);

      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const { data, width, height } = imgData;
        const total = width * height;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const inEllipse = (
          nx: number,
          ny: number,
          cx: number,
          cy: number,
          rx: number,
          ry: number
        ) => {
          const dx = (nx - cx) / rx;
          const dy = (ny - cy) / ry;
          return dx * dx + dy * dy <= 1.0;
        };

        const isBgPixel = (idx: number) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const a = data[p + 3];
          if (a < 20) return true;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);

          if (characterKind === 'men') {
            // Pure neutral checkerboard squares around companion
            return maxC - minC <= 8 && maxC >= 40 && maxC <= 215;
          }

          // For women walking illustration: preserve dark hair/outlines, blue denim/sneakers,
          // and tight elliptical protection for face/neck + both hands (left fist + right hand)
          if (maxC < 122) return false;
          if (b >= r - 2 && b > 95) return false;

          const px = idx % width;
          const py = (idx - px) / width;
          const nx = px / width;
          const ny = py / height;

          const isWarmInk = maxC < 170 && r - g >= 22 && r - b >= 32;
          const isPeachCore = r >= 175 && r - g >= 48 && r - b >= 68;

          if (inEllipse(nx, ny, 0.49, 0.215, 0.085, 0.095) && (isWarmInk || isPeachCore)) {
            return false;
          }
          if (inEllipse(nx, ny, 0.228, 0.388, 0.042, 0.044) && (isWarmInk || isPeachCore)) {
            return false;
          }
          if (inEllipse(nx, ny, 0.742, 0.506, 0.046, 0.056) && (isWarmInk || isPeachCore)) {
            return false;
          }
          if (nx > 0.21 && nx < 0.42 && ny > 0.8 && ny < 0.94 && maxC < 172 && r - b >= 14) {
            return false;
          }
          if (nx > 0.62 && nx < 0.77 && ny > 0.76 && ny < 0.91 && maxC < 172 && r - b >= 14) {
            return false;
          }
          return true;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= width || y < 0 || y >= height) return;
          const idx = y * width + x;
          if (visited[idx]) return;
          if (!isBgPixel(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < width; x += 1) {
          enqueue(x, 0);
          enqueue(x, height - 1);
        }
        for (let y = 0; y < height; y += 1) {
          enqueue(0, y);
          enqueue(width - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % width;
          const y = (idx - x) / width;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        // Keep only the connected silhouette anchored at Sudiksha's torso (clears stray floating specks)
        if (characterKind === 'women') {
          const comp = new Uint8Array(total);
          const sx0 = Math.floor(width * 0.48);
          const sy0 = Math.floor(height * 0.42);
          const seedIdx = sy0 * width + sx0;
          if (data[seedIdx * 4 + 3] > 20) {
            let cHead = 0;
            let cTail = 0;
            comp[seedIdx] = 1;
            queue[cTail++] = seedIdx;
            while (cHead < cTail) {
              const curr = queue[cHead++];
              const cx = curr % width;
              const cy = (curr - cx) / width;
              if (cx + 1 < width) {
                const n = curr + 1;
                if (!comp[n] && data[n * 4 + 3] > 20) {
                  comp[n] = 1;
                  queue[cTail++] = n;
                }
              }
              if (cx - 1 >= 0) {
                const n = curr - 1;
                if (!comp[n] && data[n * 4 + 3] > 20) {
                  comp[n] = 1;
                  queue[cTail++] = n;
                }
              }
              if (cy + 1 < height) {
                const n = curr + width;
                if (!comp[n] && data[n * 4 + 3] > 20) {
                  comp[n] = 1;
                  queue[cTail++] = n;
                }
              }
              if (cy - 1 >= 0) {
                const n = curr - width;
                if (!comp[n] && data[n * 4 + 3] > 20) {
                  comp[n] = 1;
                  queue[cTail++] = n;
                }
              }
            }
            for (let i = 0; i < total; i += 1) {
              if (!comp[i]) {
                data[i * 4 + 3] = 0;
                visited[i] = 1;
              }
            }
          }
        }

        // Also clear enclosed neutral checkerboard squares between companion's walking legs
        if (characterKind === 'men') {
          const legStartY = Math.floor(height * 0.58);
          for (let y = legStartY; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
              const idx = y * width + x;
              if (visited[idx]) continue;
              const p = idx * 4;
              const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
              const minC = Math.min(data[p], data[p + 1], data[p + 2]);
              if (maxC - minC <= 6 && maxC >= 42 && maxC <= 208) {
                visited[idx] = 1;
                data[p + 3] = 0;
              }
            }
          }

          // Recolor companion's lower-body trousers to clean slate grey while keeping shirt, skin & dark outlines intact
          const pantsStartY = Math.floor(height * 0.56);
          const pantsEndY = Math.floor(height * 0.89);
          for (let y = pantsStartY; y < pantsEndY; y += 1) {
            for (let x = 0; x < width; x += 1) {
              const idx = y * width + x;
              if (visited[idx]) continue;
              const p = idx * 4;
              if (data[p + 3] < 30) continue;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const maxC = Math.max(r, g, b);
              if (maxC < 40) continue; // preserve dark ink outlines
              if (g > r + 8 && g >= b) continue; // preserve sage green shirt & cuffs
              if (r > 155 && r - b > 24 && g > 100) continue; // preserve warm skin/hands
              const grey = Math.min(
                182,
                Math.max(76, Math.round(0.299 * r + 0.587 * g + 0.114 * b + 14))
              );
              data[p] = grey;
              data[p + 1] = grey;
              data[p + 2] = Math.min(255, grey + 3);
            }
          }
        }

        // 1px soft edge feather along cleared silhouette boundary to avoid hard halos
        for (let y = 1; y < height - 1; y += 1) {
          for (let x = 1; x < width - 1; x += 1) {
            const idx = y * width + x;
            if (visited[idx]) continue;
            const clearedNeighbors =
              visited[idx - 1] +
              visited[idx + 1] +
              visited[idx - width] +
              visited[idx + width];
            if (clearedNeighbors > 0) {
              const p = idx * 4;
              data[p + 3] = Math.round(data[p + 3] * (clearedNeighbors >= 2 ? 0.45 : 0.72));
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
      } catch {
        // Ignore pixel read error
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      setTexture((prev) => {
        prev?.dispose();
        return tex;
      });
    };

    return () => {
      cancelled = true;
    };
  }, [src, characterKind]);

  return texture;
}

const CAKE_SLICE_COLORS = ['#1e3a8a', '#f472b6', '#fbbf24'] as const;

function CharacterMesh({
  avatarSrc,
  characterKind,
  borderColor,
  label,
  isWalkingRef,
  facingSignRef,
  jumpHeightRef,
  squashRef,
  landingBurstRef,
  landingTiltRef,
  wiggleTimerRef,
  isDancing = false,
  dancePhaseOffset = 0,
  isAttentiveNearStation = false,
  hasFaceIcing = false,
  holdingSlice = false,
  scaleSize = [1.75, 2.2, 1],
  isDark = true,
}: {
  avatarSrc: string;
  characterKind: 'women' | 'men';
  borderColor: string;
  label: string;
  isWalkingRef: React.MutableRefObject<boolean>;
  facingSignRef: React.MutableRefObject<number>;
  jumpHeightRef?: React.MutableRefObject<number>;
  squashRef?: React.MutableRefObject<number>;
  landingBurstRef?: React.MutableRefObject<number>;
  landingTiltRef?: React.MutableRefObject<number>;
  wiggleTimerRef?: React.MutableRefObject<number>;
  isDancing?: boolean;
  dancePhaseOffset?: number;
  isAttentiveNearStation?: boolean;
  hasFaceIcing?: boolean;
  holdingSlice?: boolean;
  scaleSize?: [number, number, number];
  isDark?: boolean;
}) {
  const { camera } = useThree();
  const bodyRigRef = useRef<THREE.Group>(null);
  const flipRigRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const puffRingRef = useRef<THREE.Mesh>(null);
  const sparkleClusterRef = useRef<THREE.Group>(null);
  const icingVisualRef = useRef<THREE.Group>(null);
  const icingMatPinkRef = useRef<THREE.MeshBasicMaterial>(null);
  const icingMatCreamRef = useRef<THREE.MeshBasicMaterial>(null);
  const icingMatSparkRef = useRef<THREE.MeshBasicMaterial>(null);
  const slicePropRef = useRef<THREE.Group>(null);
  const rotZRef = useRef(0);
  const spinYRef = useRef(0);
  const bobYRef = useRef(0);
  const walkBlendRef = useRef(0);
  const icingScaleTRef = useRef(0);
  const icingElapsedRef = useRef(0);
  const wasIcingActiveRef = useRef(false);
  const texture = useAvatarSpriteTexture(avatarSrc, characterKind);
  const contactShadowTex = useMemo(() => getContactShadowTexture(isDark), [isDark]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const h = jumpHeightRef ? jumpHeightRef.current : 0;
    const sq = squashRef ? squashRef.current : 1;
    const lTilt = landingTiltRef ? landingTiltRef.current : 0;

    walkBlendRef.current = THREE.MathUtils.damp(
      walkBlendRef.current,
      isWalkingRef.current ? 1 : 0,
      9,
      dt
    );

    if (bodyRigRef.current) {
      const baseY = scaleSize[1] * 0.5 * sq;
      let targetBobY = Math.sin(t * 2.1) * 0.036;
      let stepX = 0;
      let walkRot = lTilt * facingSignRef.current;
      let danceSquash = sq;
      let targetSpinY = 0;

      if (h > 0.02) {
        targetBobY = h;
        walkRot += Math.sin(t * 7) * 0.045;
      } else if (isDancing) {
        // Lively rhythmic bounce, side-step, sway, and periodic 360 spin step on dance floor
        const dtBeat = t + dancePhaseOffset;
        targetBobY = Math.abs(Math.sin(dtBeat * 7.2)) * 0.24;
        stepX = Math.sin(dtBeat * 3.6) * 0.24;
        walkRot += Math.sin(dtBeat * 7.2) * 0.14;
        danceSquash = sq * (1 + Math.cos(dtBeat * 14.4) * 0.055);
        const phrase = (dtBeat * 0.42) % 1;
        if (phrase > 0.72) {
          targetSpinY = ((phrase - 0.72) / 0.28) * Math.PI * 2;
        }
      } else if (walkBlendRef.current > 0.02) {
        const wb = walkBlendRef.current;
        targetBobY = targetBobY * (1 - wb) + Math.abs(Math.sin(t * 10)) * 0.14 * wb;
        walkRot += Math.sin(t * 10) * 0.075 * wb;
      } else if (isAttentiveNearStation) {
        // Subtle happy attentive bounce & tilt near a station
        targetBobY = Math.abs(Math.sin(t * 4.2)) * 0.065;
        walkRot += Math.sin(t * 3.4) * 0.055;
      }

      let wiggleRot = 0;
      if (wiggleTimerRef && wiggleTimerRef.current > 0) {
        wiggleTimerRef.current = Math.max(0, wiggleTimerRef.current - dt);
        wiggleRot = Math.sin(t * 30) * 0.16 * wiggleTimerRef.current;
      }

      rotZRef.current = THREE.MathUtils.damp(rotZRef.current, walkRot + wiggleRot, 12, dt);
      bobYRef.current = h > 0.02 ? targetBobY : THREE.MathUtils.damp(bobYRef.current, targetBobY, 16, dt);
      spinYRef.current = targetSpinY > 0 ? targetSpinY : THREE.MathUtils.damp(spinYRef.current, 0, 10, dt);

      bodyRigRef.current.position.x = THREE.MathUtils.damp(bodyRigRef.current.position.x, stepX, 11, dt);
      bodyRigRef.current.position.y = baseY + bobYRef.current;
      bodyRigRef.current.quaternion.copy(camera.quaternion);
      bodyRigRef.current.rotateY(spinYRef.current);
      bodyRigRef.current.rotateZ(rotZRef.current);

      const stretchX = 1 / Math.max(0.78, Math.sqrt(danceSquash));
      bodyRigRef.current.scale.set(stretchX, danceSquash, 1);
    }

    if (flipRigRef.current) {
      flipRigRef.current.scale.x = facingSignRef.current;
    }

    // Only animate scale/wobble and opacity on the smudge; NEVER modify its local (x, y, z)
    if (hasFaceIcing && !wasIcingActiveRef.current) {
      icingElapsedRef.current = 0;
    }
    wasIcingActiveRef.current = hasFaceIcing;

    if (hasFaceIcing) {
      icingScaleTRef.current = Math.min(1, icingScaleTRef.current + dt * 9);
      icingElapsedRef.current += dt;
    } else {
      icingScaleTRef.current = Math.max(0, icingScaleTRef.current - dt * 6);
    }

    if (icingVisualRef.current) {
      const sBase = icingScaleTRef.current;
      icingVisualRef.current.visible = sBase > 0.01;
      if (icingVisualRef.current.visible) {
        const tContact = icingElapsedRef.current;
        const impactWobble = Math.exp(-5.5 * tContact) * Math.cos(19 * tContact);
        icingVisualRef.current.scale.set(
          sBase * (1 + 0.36 * impactWobble),
          sBase * (1 - 0.26 * impactWobble),
          sBase
        );
        icingVisualRef.current.rotation.z = Math.sin(t * 3.5) * 0.06;

        if (icingMatPinkRef.current) icingMatPinkRef.current.opacity = sBase;
        if (icingMatCreamRef.current) icingMatCreamRef.current.opacity = sBase;
        if (icingMatSparkRef.current) icingMatSparkRef.current.opacity = sBase;
      }
    }

    if (slicePropRef.current) {
      slicePropRef.current.rotation.y = t * 1.1;
      slicePropRef.current.rotation.z = Math.sin(t * 8) * 0.14;
    }

    // Dynamic feathered contact shadow scales down and dims smoothly with jump height
    if (shadowRef.current) {
      const shadowScale = Math.max(0.45, 1 - h * 0.3);
      shadowRef.current.scale.set(1.26 * shadowScale, 1.05 * shadowScale, 1);
      const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0.16, 0.56 - h * 0.22);
    }

    // Landing Puff & Royal/Rose Sparkle Ring
    if (landingBurstRef && puffRingRef.current && sparkleClusterRef.current) {
      if (landingBurstRef.current > 0) {
        landingBurstRef.current = Math.max(0, landingBurstRef.current - dt * 2.4);
        const progress = 1 - landingBurstRef.current;
        const ringScale = 0.45 + progress * 1.65;
        const opacity = landingBurstRef.current * 0.85;

        puffRingRef.current.visible = true;
        puffRingRef.current.scale.setScalar(ringScale);
        (puffRingRef.current.material as THREE.MeshBasicMaterial).opacity = opacity;

        sparkleClusterRef.current.visible = true;
        sparkleClusterRef.current.rotation.y = progress * 2.2;
        sparkleClusterRef.current.scale.set(1 + progress * 1.35, 1 + progress * 0.85, 1 + progress * 1.35);
      } else {
        puffRingRef.current.visible = false;
        sparkleClusterRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} scale={[1.26, 1.05, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={contactShadowTex}
          transparent
          opacity={0.56}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Landing Puff & Frosting/Jump Sparkle Ring */}
      <mesh
        ref={puffRingRef}
        visible={false}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.06, 0]}
      >
        <ringGeometry args={[0.42, 0.72, 24]} />
        <meshBasicMaterial color="#f472b6" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
      <group ref={sparkleClusterRef} visible={false} position={[0, 0.25, 0]}>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const ang = (idx / 6) * Math.PI * 2;
          return (
            <mesh key={idx} position={[Math.cos(ang) * 0.65, 0.14, Math.sin(ang) * 0.65]}>
              <octahedronGeometry args={[0.09, 0]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#fbbf24' : '#60a5fa'} />
            </mesh>
          );
        })}
      </group>

      {/* Shared Camera-Aligned Rigid Character Rig (Cutout Plane + Child Smudge Move as One) */}
      <group ref={bodyRigRef} position={[0, scaleSize[1] * 0.5, 0]}>
        <group ref={flipRigRef}>
          {texture && (
            <mesh renderOrder={2}>
              <planeGeometry args={[scaleSize[0], scaleSize[1]]} />
              <meshBasicMaterial
                map={texture}
                transparent
                alphaTest={0.22}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* True Child Frosting Smudge Fixed at Cheek Local Offset Inside Character Group */}
          <group position={[-0.03 * scaleSize[0], 0.3 * scaleSize[1], 0.08]}>
            <group ref={icingVisualRef} visible={false}>
              <mesh renderOrder={10}>
                <sphereGeometry args={[0.105, 12, 10]} />
                <meshBasicMaterial
                  ref={icingMatPinkRef}
                  color="#f472b6"
                  transparent
                  opacity={1}
                  depthTest={false}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0.06, 0.045, 0.02]} renderOrder={11}>
                <sphereGeometry args={[0.065, 10, 8]} />
                <meshBasicMaterial
                  ref={icingMatCreamRef}
                  color="#fffaf5"
                  transparent
                  opacity={1}
                  depthTest={false}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[-0.05, 0.07, 0.02]} renderOrder={12}>
                <octahedronGeometry args={[0.048, 0]} />
                <meshBasicMaterial
                  ref={icingMatSparkRef}
                  color="#fbbf24"
                  transparent
                  opacity={1}
                  depthTest={false}
                  depthWrite={false}
                />
              </mesh>
            </group>
          </group>

          {/* Companion's Held Cake Slice Child Fixed at Hand Local Offset */}
          {holdingSlice && (
            <group
              ref={slicePropRef}
              position={[-0.28 * scaleSize[0], -0.02 * scaleSize[1], 0.08]}
            >
              <mesh rotation={[0.25, 0.4, -0.35]} renderOrder={8}>
                <cylinderGeometry args={[0.26, 0.26, 0.18, 6, 1, false, 0, Math.PI * 0.42]} />
                <meshStandardMaterial color={CAKE_SLICE_COLORS[0]} />
              </mesh>
              <mesh position={[0, 0.1, 0]} rotation={[0.25, 0.4, -0.35]} renderOrder={9}>
                <cylinderGeometry args={[0.27, 0.27, 0.055, 6, 1, false, 0, Math.PI * 0.42]} />
                <meshStandardMaterial color={CAKE_SLICE_COLORS[1]} />
              </mesh>
              <mesh position={[0.05, 0.18, 0.04]} renderOrder={10}>
                <sphereGeometry args={[0.045, 8, 8]} />
                <meshStandardMaterial color={CAKE_SLICE_COLORS[2]} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      <LabelSprite
        text={
          characterKind === 'women' && hasFaceIcing
            ? 'Mistri maan jaao! 🍰'
            : hasFaceIcing
              ? `${label} 🍰`
              : label
        }
        position={[0, scaleSize[1] + 0.35, 0]}
        scale={[
          Math.min(
            3.6,
            Math.max(
              1.95,
              (characterKind === 'women' && hasFaceIcing
                ? 'Mistri maan jaao! 🍰'.length
                : label.length) * 0.145
            )
          ),
          0.46,
          1,
        ]}
        borderColor={borderColor}
        isDark={isDark}
      />
    </group>
  );
}

function WalkableDuoAndCamera({
  moveInputRef,
  walkTargetRef,
  zoomedCanvas,
  zoomedStationId,
  nearbyMissionId: _nearbyMissionId,
  cakeGagPhase,
  hasFaceIcing,
  isDancingOnFloor,
  isRelaxing,
  coffeeBrewPhase,
  jumpSignal,
  balloonPhase,
  balloonGroupRef,
  onNearbyChange,
  onNearbyCanvasChange,
  onNearbyCoffeeChange,
  onEnterRelax,
  onExitRelax,
  isDark = true,
}: {
  moveInputRef: React.MutableRefObject<MoveInput>;
  walkTargetRef: React.MutableRefObject<[number, number] | null>;
  zoomedCanvas: IslandCanvasSpot | null;
  zoomedStationId: 'cake-cut' | 'gift-scratch' | 'coffee-bar' | null;
  nearbyMissionId: MissionId | null;
  cakeGagPhase: CakeGagPhase;
  hasFaceIcing: boolean;
  isDancingOnFloor: boolean;
  isRelaxing: boolean;
  coffeeBrewPhase: CoffeeBrewPhase;
  jumpSignal: number;
  balloonPhase: BalloonPhase3D;
  balloonGroupRef: React.RefObject<THREE.Group | null>;
  onNearbyChange: (missionId: MissionId | null) => void;
  onNearbyCanvasChange: (canvas: IslandCanvasSpot | null) => void;
  onNearbyCoffeeChange: (nearCoffee: boolean) => void;
  onEnterRelax: () => void;
  onExitRelax: () => void;
  isDark?: boolean;
}) {
  const { camera } = useThree();
  const sudikshaGroupRef = useRef<THREE.Group>(null);
  const companionGroupRef = useRef<THREE.Group>(null);
  const posRef = useRef(new THREE.Vector3(0, 0.35, 0));
  const compPosRef = useRef(new THREE.Vector3(-1.3, 0.35, -0.85));
  const lookAtVecRef = useRef(new THREE.Vector3(0, 1, 0));
  const isWalkingRef = useRef(false);
  const facingSignRef = useRef(1);
  const compFacingSignRef = useRef(1);
  const lastNearbyRef = useRef<MissionId | null>(null);
  const lastNearbyCanvasRef = useRef<string | null>(null);
  const lastNearCoffeeRef = useRef(false);
  const seenMomentsRef = useRef({
    grab: false,
    smudge: false,
    coffee: false,
    dance: false,
  });
  const speechTimerRef = useRef<number | null>(null);
  const [companionSpeech, setCompanionSpeech] = useState<string | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  // Jump arc, damped spring squash-and-stretch settle, landing burst, and cake-boop wiggle refs
  const jumpHeightRef = useRef(0);
  const jumpVelRef = useRef(0);
  const squashRef = useRef(1);
  const squashVelRef = useRef(0);
  const landingTiltRef = useRef(0);
  const landingBurstRef = useRef(0);
  const wiggleTimerRef = useRef(0);
  const walkVelXRef = useRef(0);
  const walkVelZRef = useRef(0);
  const lastJumpSignalRef = useRef(jumpSignal);
  const compWalkingRef = useRef(false);
  const wasInsideRelaxRef = useRef(false);
  const relaxExitCalledRef = useRef(false);

  // Curved damped camera transition state between exploration & focused tasks
  const activeModeKeyRef = useRef<string>('explore');
  const transitionTRef = useRef(1);
  const startCamPosRef = useRef(new THREE.Vector3(0, 8.2, 12.2));
  const startLookRef = useRef(new THREE.Vector3(0, 1, 0));
  const arcSignRef = useRef(1);
  const upVecRef = useRef(new THREE.Vector3(0, 1, 0));
  const arcVecRef = useRef(new THREE.Vector3());
  const tmpTargetCamRef = useRef(new THREE.Vector3());
  const tmpTargetLookRef = useRef(new THREE.Vector3());
  const tmpCurvedCamRef = useRef(new THREE.Vector3());
  const tmpCurvedLookRef = useRef(new THREE.Vector3());

  const modeKey =
    balloonPhase !== 'idle'
      ? 'balloon'
      : isRelaxing
        ? 'relax'
        : zoomedCanvas
          ? `canvas:${zoomedCanvas.id}`
          : zoomedStationId
            ? `station:${zoomedStationId}`
            : 'explore';

  useEffect(() => {
    if (isRelaxing) {
      relaxExitCalledRef.current = false;
      wasInsideRelaxRef.current = true;
    }
  }, [isRelaxing]);

  useEffect(() => {
    if (activeModeKeyRef.current !== modeKey) {
      startCamPosRef.current.copy(camera.position);
      startLookRef.current.copy(lookAtVecRef.current);
      transitionTRef.current = 0;
      arcSignRef.current = activeModeKeyRef.current === 'explore' ? 1 : -1;
      activeModeKeyRef.current = modeKey;
    }
  }, [modeKey, camera]);

  // Trigger smooth parabolic jump from keyboard Space or UI Jump button (also exits Relax cleanly)
  useEffect(() => {
    if (jumpSignal !== lastJumpSignalRef.current) {
      lastJumpSignalRef.current = jumpSignal;
      if (isRelaxing && !relaxExitCalledRef.current) {
        relaxExitCalledRef.current = true;
        wasInsideRelaxRef.current = true;
        onExitRelax();
      }
      if (jumpHeightRef.current <= 0.08 && balloonPhase === 'idle') {
        jumpVelRef.current = 7.4;
        squashRef.current = 1.22; // upward takeoff stretch
      }
    }
  }, [jumpSignal, balloonPhase, isRelaxing, onExitRelax]);

  // Trigger playful wiggle + small startled hop when companion boops frosting on Sudiksha's face
  useEffect(() => {
    if (cakeGagPhase === 'smudge-face') {
      wiggleTimerRef.current = 1.1;
      jumpVelRef.current = 3.2;
      squashRef.current = 1.14;
      landingBurstRef.current = 1.0;
    }
  }, [cakeGagPhase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(
          e.code
        )
      ) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        keysRef.current.add(e.code);
        walkTargetRef.current = null;
        if (isRelaxing && !relaxExitCalledRef.current) {
          relaxExitCalledRef.current = true;
          wasInsideRelaxRef.current = true;
          onExitRelax();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [walkTargetRef, isRelaxing, onExitRelax]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    // Helper: curved damped path from start snapshot to live target + subtle idle breathing
    const applyCurvedCameraMove = (
      goalCam: THREE.Vector3,
      goalLook: THREE.Vector3,
      duration: number,
      arcLift: number,
      breathAmp: number
    ) => {
      transitionTRef.current = Math.min(1, transitionTRef.current + dt / duration);
      const u = transitionTRef.current;
      // Smooth quintic ease-in-out
      const eased = u * u * u * (u * (u * 6 - 15) + 10);
      const arcWeight = Math.sin(Math.PI * eased);

      arcVecRef.current
        .subVectors(goalCam, startCamPosRef.current)
        .cross(upVecRef.current);
      if (arcVecRef.current.lengthSq() > 0.001) {
        arcVecRef.current.normalize().multiplyScalar(arcSignRef.current * 1.45 * arcWeight);
      } else {
        arcVecRef.current.set(0, 0, 0);
      }

      const breathX = breathAmp * Math.sin(t * 0.85) * eased;
      const breathY = breathAmp * 0.65 * Math.cos(t * 0.65) * eased;

      tmpCurvedCamRef.current
        .lerpVectors(startCamPosRef.current, goalCam, eased)
        .add(arcVecRef.current);
      tmpCurvedCamRef.current.x += breathX;
      tmpCurvedCamRef.current.y += arcLift * arcWeight + breathY;

      tmpCurvedLookRef.current.lerpVectors(startLookRef.current, goalLook, eased);
      tmpCurvedLookRef.current.x += breathX * 0.35;
      tmpCurvedLookRef.current.y += breathY * 0.35;

      const damp = Math.min(1, dt * 8.5);
      camera.position.lerp(tmpCurvedCamRef.current, damp);
      lookAtVecRef.current.lerp(tmpCurvedLookRef.current, damp);
      camera.lookAt(lookAtVecRef.current);
    };

    // Advance parabolic Jump Arc & spring-damped landing follow-through every frame
    if (jumpHeightRef.current > 0 || jumpVelRef.current > 0) {
      const prevH = jumpHeightRef.current;
      jumpHeightRef.current += jumpVelRef.current * dt;
      jumpVelRef.current -= 18.5 * dt;

      if (jumpHeightRef.current <= 0 && prevH > 0) {
        jumpHeightRef.current = 0;
        jumpVelRef.current = 0;
        squashRef.current = 0.78; // squash on landing impact
        squashVelRef.current = 2.65; // spring rebound follow-through
        landingTiltRef.current = 0.085;
        landingBurstRef.current = 1.0;
      } else {
        const velFactor = Math.max(-0.14, Math.min(0.2, jumpVelRef.current * 0.025));
        squashRef.current = THREE.MathUtils.damp(squashRef.current, 1 + velFactor, 12, dt);
        squashVelRef.current = 0;
      }
    } else {
      // Natural underdamped spring harmonic settle back to rest pose
      const springForce = (1 - squashRef.current) * 95 - squashVelRef.current * 12;
      squashVelRef.current += springForce * dt;
      squashRef.current = THREE.MathUtils.clamp(
        squashRef.current + squashVelRef.current * dt,
        0.72,
        1.26
      );
    }
    landingTiltRef.current = THREE.MathUtils.damp(landingTiltRef.current, 0, 10, dt);

    // 1. Balloon Flight Camera: external 3/4 elevated chase view (~31-33deg downward) showing whole balloon, riders, & ground below
    if (balloonPhase !== 'idle' && balloonGroupRef.current) {
      isWalkingRef.current = false;
      compWalkingRef.current = false;
      const bPos = balloonGroupRef.current.position;
      if (balloonPhase === 'rising') {
        tmpTargetCamRef.current.set(bPos.x - 5.4, bPos.y + 8.6, bPos.z + 11.2);
        tmpTargetLookRef.current.set(bPos.x + 1.2, bPos.y - 0.8, bPos.z - 2.6);
      } else if (balloonPhase === 'cruising') {
        // External 3/4 elevated chase view (~32deg down): full balloon + basket riders framed above y=0 city ground
        tmpTargetCamRef.current.set(bPos.x - 5.8, bPos.y + 8.4, bPos.z + 11.8);
        tmpTargetLookRef.current.set(bPos.x + 1.2, bPos.y - 1.6, bPos.z - 3.2);
      } else {
        tmpTargetCamRef.current.set(bPos.x + 4.2, bPos.y + 7.8, bPos.z + 11.6);
        tmpTargetLookRef.current.set(bPos.x, bPos.y - 0.6, bPos.z - 1.4);
      }
      applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 1.05, 1.1, 0.06);
      return;
    }

    // 2. Curved Damped Camera Zoom into Photo Canvas OR Dance Floor Station
    if (zoomedCanvas) {
      isWalkingRef.current = false;
      compWalkingRef.current = false;
      const forwardX = Math.sin(zoomedCanvas.rotationY);
      const forwardZ = Math.cos(zoomedCanvas.rotationY);
      const rightX = forwardZ;
      const rightZ = -forwardX;

      if (zoomedCanvas.kind === 'dance') {
        // Bring both Sudiksha and Companion clearly side-by-side relative to camera on the glowing dance tiles
        const sudX = zoomedCanvas.position[0] + rightX * 0.68;
        const sudZ = zoomedCanvas.position[2] + rightZ * 0.68;
        posRef.current.x = THREE.MathUtils.lerp(posRef.current.x, sudX, Math.min(1, dt * 5));
        posRef.current.z = THREE.MathUtils.lerp(posRef.current.z, sudZ, Math.min(1, dt * 5));
        facingSignRef.current = -1;
        if (sudikshaGroupRef.current) {
          sudikshaGroupRef.current.position.copy(posRef.current);
        }

        const compX = zoomedCanvas.position[0] - rightX * 0.68;
        const compZ = zoomedCanvas.position[2] - rightZ * 0.68;
        compPosRef.current.x = THREE.MathUtils.lerp(compPosRef.current.x, compX, Math.min(1, dt * 5));
        compPosRef.current.z = THREE.MathUtils.lerp(compPosRef.current.z, compZ, Math.min(1, dt * 5));
        compFacingSignRef.current = 1;
        if (companionGroupRef.current) {
          companionGroupRef.current.position.copy(compPosRef.current);
        }

        tmpTargetCamRef.current.set(
          zoomedCanvas.position[0] + forwardX * 4.3,
          zoomedCanvas.position[1] + 2.45,
          zoomedCanvas.position[2] + forwardZ * 4.3
        );
        tmpTargetLookRef.current.set(
          zoomedCanvas.position[0],
          zoomedCanvas.position[1] + 1.05,
          zoomedCanvas.position[2]
        );
        applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.92, 1.15, 0.055);
        return;
      }

      tmpTargetCamRef.current.set(
        zoomedCanvas.position[0] + forwardX * 3.25,
        zoomedCanvas.position[1] + 1.55,
        zoomedCanvas.position[2] + forwardZ * 3.25
      );
      tmpTargetLookRef.current.set(
        zoomedCanvas.position[0],
        zoomedCanvas.position[1] + 1.48,
        zoomedCanvas.position[2]
      );
      applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.92, 1.15, 0.055);
      return;
    }

    // 3. Curved Damped Camera Zoom into Cake Cut (showing Duo Cake-to-Face Prank) or Gift Scratch
    if (zoomedStationId) {
      isWalkingRef.current = false;
      const m = ISLAND_MISSIONS.find((item) => item.id === zoomedStationId);
      if (m) {
        if (zoomedStationId === 'cake-cut') {
          // Bring Sudiksha cleanly beside the cake pedestal for the slice & icing prank
          const cakeSideX = m.position[0] - 1.75;
          const cakeSideZ = m.position[2] + 0.95;
          posRef.current.x = THREE.MathUtils.lerp(posRef.current.x, cakeSideX, Math.min(1, dt * 4.5));
          posRef.current.z = THREE.MathUtils.lerp(posRef.current.z, cakeSideZ, Math.min(1, dt * 4.5));
          facingSignRef.current = -1; // face toward the cake / companion
          if (sudikshaGroupRef.current) {
            sudikshaGroupRef.current.position.copy(posRef.current);
          }

          // Animate Companion: step to cake -> grab slice -> dash to Sudiksha's cheek!
          let targetCompX = m.position[0] + 1.85;
          let targetCompZ = m.position[2] + 0.95;
          if (cakeGagPhase === 'grab-slice') {
            targetCompX = m.position[0] + 1.05;
            targetCompZ = m.position[2] + 0.85;
          } else if (cakeGagPhase === 'smudge-face') {
            targetCompX = posRef.current.x + 0.64;
            targetCompZ = posRef.current.z + 0.1;
          } else if (cakeGagPhase === 'done') {
            targetCompX = posRef.current.x + 1.45;
            targetCompZ = posRef.current.z + 0.35;
          }

          const cdx = targetCompX - compPosRef.current.x;
          const cdz = targetCompZ - compPosRef.current.z;
          const compDist = Math.hypot(cdx, cdz);
          compWalkingRef.current = compDist > 0.1;
          const chaseRate = cakeGagPhase === 'smudge-face' ? 7.2 : 4.2;
          compPosRef.current.x += cdx * Math.min(1, dt * chaseRate);
          compPosRef.current.z += cdz * Math.min(1, dt * chaseRate);
          compFacingSignRef.current = cdx < -0.02 || cakeGagPhase === 'smudge-face' ? 1 : -1;
          if (companionGroupRef.current) {
            companionGroupRef.current.position.copy(compPosRef.current);
          }

          tmpTargetCamRef.current.set(m.position[0] - 0.15, 2.85, m.position[2] + 5.2);
          tmpTargetLookRef.current.set(m.position[0] - 0.25, 1.35, m.position[2] + 0.35);
          applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.9, 1.1, 0.045);
          return;
        }

        if (zoomedStationId === 'gift-scratch') {
          // Bring Sudiksha and Companion together beside the Gift Box with clear camera framing
          posRef.current.x = THREE.MathUtils.lerp(posRef.current.x, m.position[0] - 1.45, Math.min(1, dt * 4.5));
          posRef.current.z = THREE.MathUtils.lerp(posRef.current.z, m.position[2] + 0.55, Math.min(1, dt * 4.5));
          facingSignRef.current = -1;
          if (sudikshaGroupRef.current) {
            sudikshaGroupRef.current.position.copy(posRef.current);
          }

          const gdx = m.position[0] + 1.45 - compPosRef.current.x;
          const gdz = m.position[2] + 0.55 - compPosRef.current.z;
          compWalkingRef.current = Math.hypot(gdx, gdz) > 0.14;
          compPosRef.current.x += gdx * Math.min(1, dt * 4.5);
          compPosRef.current.z += gdz * Math.min(1, dt * 4.5);
          compFacingSignRef.current = 1;
          if (companionGroupRef.current) {
            companionGroupRef.current.position.copy(compPosRef.current);
          }

          tmpTargetCamRef.current.set(m.position[0], 2.75, m.position[2] + 4.45);
          tmpTargetLookRef.current.set(m.position[0], 1.25, m.position[2] + 0.15);
          applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.9, 1.1, 0.05);
          return;
        }

        compWalkingRef.current = false;
        tmpTargetCamRef.current.set(m.position[0], 2.75, m.position[2] + 3.75);
        tmpTargetLookRef.current.set(m.position[0], 1.25, m.position[2]);
        applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.9, 1.1, 0.05);
        return;
      }

      if (zoomedStationId === 'coffee-bar') {
        const cx = COFFEE_SPOT.position[0];
        const cz = COFFEE_SPOT.position[2];
        posRef.current.x = THREE.MathUtils.lerp(posRef.current.x, cx - 1.35, Math.min(1, dt * 4.5));
        posRef.current.z = THREE.MathUtils.lerp(posRef.current.z, cz + 1.1, Math.min(1, dt * 4.5));
        facingSignRef.current = -1;
        if (sudikshaGroupRef.current) {
          sudikshaGroupRef.current.position.copy(posRef.current);
        }

        const cdx = cx + 1.35 - compPosRef.current.x;
        const cdz = cz + 1.1 - compPosRef.current.z;
        compWalkingRef.current = Math.hypot(cdx, cdz) > 0.14;
        compPosRef.current.x += cdx * Math.min(1, dt * 4.5);
        compPosRef.current.z += cdz * Math.min(1, dt * 4.5);
        compFacingSignRef.current = 1;
        if (companionGroupRef.current) {
          companionGroupRef.current.position.copy(compPosRef.current);
        }

        tmpTargetCamRef.current.set(cx - 0.1, 2.7, cz + 4.5);
        tmpTargetLookRef.current.set(cx, 1.35, cz - 0.15);
        applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.9, 1.05, 0.045);
        return;
      }
    }

    // 3b. Cozy 'Relax' Meadow Camera & Resting Convergence (Exits immediately on move or jump)
    if (isRelaxing) {
      const hasJoyInput =
        Math.hypot(moveInputRef.current.x, moveInputRef.current.z) > 0.05 ||
        keysRef.current.has('KeyW') ||
        keysRef.current.has('ArrowUp') ||
        keysRef.current.has('KeyS') ||
        keysRef.current.has('ArrowDown') ||
        keysRef.current.has('KeyA') ||
        keysRef.current.has('ArrowLeft') ||
        keysRef.current.has('KeyD') ||
        keysRef.current.has('ArrowRight');

      const walkGoal = walkTargetRef.current;
      const walkElsewhere =
        Boolean(walkGoal) &&
        Math.hypot(
          walkGoal![0] - RELAX_SPOT.position[0],
          walkGoal![1] - RELAX_SPOT.position[2]
        ) > 1.2;

      if ((hasJoyInput || walkElsewhere) && !relaxExitCalledRef.current) {
        relaxExitCalledRef.current = true;
        wasInsideRelaxRef.current = true;
        onExitRelax();
      } else {
        isWalkingRef.current = false;
        compWalkingRef.current = false;
        walkTargetRef.current = null;
        posRef.current.x = THREE.MathUtils.lerp(
          posRef.current.x,
          RELAX_SPOT.position[0] - 0.24,
          Math.min(1, dt * 6)
        );
        posRef.current.z = THREE.MathUtils.lerp(
          posRef.current.z,
          RELAX_SPOT.position[2],
          Math.min(1, dt * 6)
        );
        compPosRef.current.x = THREE.MathUtils.lerp(
          compPosRef.current.x,
          RELAX_SPOT.position[0] + 0.3,
          Math.min(1, dt * 6)
        );
        compPosRef.current.z = THREE.MathUtils.lerp(
          compPosRef.current.z,
          RELAX_SPOT.position[2],
          Math.min(1, dt * 6)
        );
        if (sudikshaGroupRef.current) {
          sudikshaGroupRef.current.position.copy(posRef.current);
        }
        if (companionGroupRef.current) {
          companionGroupRef.current.position.copy(compPosRef.current);
        }

        tmpTargetCamRef.current.set(
          RELAX_SPOT.position[0] - 0.12,
          3.6,
          RELAX_SPOT.position[2] + 2.85
        );
        tmpTargetLookRef.current.set(
          RELAX_SPOT.position[0],
          0.36,
          RELAX_SPOT.position[2] + 0.06
        );
        applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.95, 0.85, 0.04);
        return;
      }
    }

    let vx = moveInputRef.current.x;
    let vz = moveInputRef.current.z;

    if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) vz -= 1;
    if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) vz += 1;
    if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) vx -= 1;
    if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) vx += 1;

    if (vx === 0 && vz === 0 && walkTargetRef.current) {
      const [tx, tz] = walkTargetRef.current;
      const dx = tx - posRef.current.x;
      const dz = tz - posRef.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        vx = dx / dist;
        vz = dz / dist;
      } else {
        walkTargetRef.current = null;
      }
    }

    const len = Math.hypot(vx, vz);
    const moving = len > 0.05;
    isWalkingRef.current = moving;

    const targetVx = moving ? (vx / len) * 5.4 : 0;
    const targetVz = moving ? (vz / len) * 5.4 : 0;
    walkVelXRef.current = THREE.MathUtils.damp(walkVelXRef.current, targetVx, 12, dt);
    walkVelZRef.current = THREE.MathUtils.damp(walkVelZRef.current, targetVz, 12, dt);

    if (Math.hypot(walkVelXRef.current, walkVelZRef.current) > 0.04) {
      posRef.current.x += walkVelXRef.current * dt;
      posRef.current.z += walkVelZRef.current * dt;

      const r = Math.hypot(posRef.current.x, posRef.current.z);
      if (r > ISLAND_RADIUS) {
        posRef.current.x = (posRef.current.x / r) * ISLAND_RADIUS;
        posRef.current.z = (posRef.current.z / r) * ISLAND_RADIUS;
      }

      if (moving && Math.abs(vx / len) > 0.12) {
        facingSignRef.current = vx / len < 0 ? 1 : -1;
      }
    }

    if (sudikshaGroupRef.current) {
      sudikshaGroupRef.current.position.copy(posRef.current);
    }

    if (companionGroupRef.current) {
      const nearDanceFloor =
        (lastNearbyCanvasRef.current === 'canvas-dance' ||
          lastNearbyRef.current === 'dance-floor') &&
        isDancingOnFloor;
      const desiredX = posRef.current.x - (nearDanceFloor ? 0.96 : 1.3);
      const desiredZ = posRef.current.z - (nearDanceFloor ? 0.18 : 0.85);
      const dx = desiredX - compPosRef.current.x;
      const dz = desiredZ - compPosRef.current.z;
      compWalkingRef.current = Math.hypot(dx, dz) > 0.14;
      const followLambda = nearDanceFloor ? 6.2 : 4.4;
      compPosRef.current.x = THREE.MathUtils.damp(compPosRef.current.x, desiredX, followLambda, dt);
      compPosRef.current.z = THREE.MathUtils.damp(compPosRef.current.z, desiredZ, followLambda, dt);
      companionGroupRef.current.position.copy(compPosRef.current);
      const nearbyCanvasObj = lastNearbyCanvasRef.current
        ? ISLAND_CANVASES.find((c) => c.id === lastNearbyCanvasRef.current)
        : undefined;
      const nearbyMissionObj = lastNearbyRef.current
        ? ISLAND_MISSIONS.find((m) => m.id === lastNearbyRef.current)
        : undefined;
      const nearSpotX = nearbyCanvasObj?.position[0] ?? nearbyMissionObj?.position[0] ?? null;
      if (Math.abs(dx) > 0.04) {
        compFacingSignRef.current = dx < 0 ? 1 : -1;
      } else if (nearSpotX !== null && !compWalkingRef.current) {
        compFacingSignRef.current = nearSpotX < compPosRef.current.x ? 1 : -1;
      }
    }

    tmpTargetCamRef.current.set(
      posRef.current.x * 0.72,
      8.2,
      posRef.current.z * 0.72 + 12.2
    );
    tmpTargetLookRef.current.set(
      posRef.current.x * 0.85,
      1.0,
      posRef.current.z * 0.85
    );
    if (transitionTRef.current < 1) {
      applyCurvedCameraMove(tmpTargetCamRef.current, tmpTargetLookRef.current, 0.88, 0.95, 0);
    } else {
      camera.position.lerp(tmpTargetCamRef.current, Math.min(1, dt * 4.5));
      lookAtVecRef.current.lerp(tmpTargetLookRef.current, Math.min(1, dt * 4.8));
      camera.lookAt(lookAtVecRef.current);
    }

    let closestMission: MissionId | null = null;
    let closestMissionDist = 3.25;
    for (const mission of ISLAND_MISSIONS) {
      const d = Math.hypot(
        posRef.current.x - mission.position[0],
        posRef.current.z - mission.position[2]
      );
      if (d < closestMissionDist) {
        closestMissionDist = d;
        closestMission = mission.id;
      }
    }
    if (closestMission !== lastNearbyRef.current) {
      lastNearbyRef.current = closestMission;
      onNearbyChange(closestMission);
    }

    let closestCanvas: IslandCanvasSpot | null = null;
    let closestCanvasDist = 3.35;
    for (const spot of ISLAND_CANVASES) {
      const d = Math.hypot(
        posRef.current.x - spot.position[0],
        posRef.current.z - spot.position[2]
      );
      if (d < closestCanvasDist) {
        closestCanvasDist = d;
        closestCanvas = spot;
      }
    }
    const canvasKey = closestCanvas?.id ?? null;
    if (canvasKey !== lastNearbyCanvasRef.current) {
      lastNearbyCanvasRef.current = canvasKey;
      onNearbyCanvasChange(closestCanvas);
    }

    // Proximity trigger for the Cozy 'Relax' Meadow Spot (auto-settles when pausing inside flower ring)
    const dRelax = Math.hypot(
      posRef.current.x - RELAX_SPOT.position[0],
      posRef.current.z - RELAX_SPOT.position[2]
    );
    if (dRelax > 2.45) {
      wasInsideRelaxRef.current = false;
    } else if (!wasInsideRelaxRef.current && (!moving || dRelax < 1.28)) {
      if (dRelax < 1.85) {
        wasInsideRelaxRef.current = true;
        walkTargetRef.current = null;
        onEnterRelax();
      }
    }

    // Proximity trigger for Subway-style Midnight Coffee Bar
    const dCoffee = Math.hypot(
      posRef.current.x - COFFEE_SPOT.position[0],
      posRef.current.z - COFFEE_SPOT.position[2]
    );
    const nearCoffee = dCoffee < 2.9;
    if (nearCoffee !== lastNearCoffeeRef.current) {
      lastNearCoffeeRef.current = nearCoffee;
      onNearbyCoffeeChange(nearCoffee);
    }
  });

  const isDanceProximity =
    lastNearbyCanvasRef.current === 'canvas-dance' ||
    lastNearbyRef.current === 'dance-floor';
  const sudikshaDancing =
    isDancingOnFloor &&
    (zoomedCanvas?.kind === 'dance' || isDanceProximity);
  const compAttentiveNearStation =
    Boolean(lastNearbyRef.current) ||
    Boolean(lastNearbyCanvasRef.current) ||
    lastNearCoffeeRef.current ||
    zoomedStationId === 'gift-scratch' ||
    zoomedStationId === 'coffee-bar' ||
    Boolean(zoomedCanvas && zoomedCanvas.kind === 'photo');

  useEffect(() => {
    return () => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const triggerOnce = (key: keyof typeof seenMomentsRef.current, line: string, durationMs = 3600) => {
      if (seenMomentsRef.current[key]) return;
      seenMomentsRef.current[key] = true;
      setCompanionSpeech(line);
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
      speechTimerRef.current = window.setTimeout(() => {
        setCompanionSpeech(null);
        speechTimerRef.current = null;
      }, durationMs);
    };

    if (cakeGagPhase === 'grab-slice') {
      triggerOnce('grab', 'Ruko zara, sabar karo 👀', 3400);
    } else if (cakeGagPhase === 'done') {
      triggerOnce('smudge', 'Maan jaao Mistri 😂🍰', 3600);
    } else if (coffeeBrewPhase === 'brewing') {
      triggerOnce('coffee', 'Respect 🔥☕', 3600);
    } else if (sudikshaDancing) {
      triggerOnce('dance', 'Aag lagaa di 🔥🕺', 3600);
    }
  }, [cakeGagPhase, coffeeBrewPhase, sudikshaDancing]);

  // Hide ground standing avatars while riding inside the balloon or resting on the Relax blanket
  if (balloonPhase !== 'idle' || isRelaxing) return null;

  const companionLine = companionSpeech ?? 'Companion';

  return (
    <>
      <group ref={sudikshaGroupRef} position={[0, 0.35, 0]}>
        <CharacterMesh
          avatarSrc={ASSETS.avatars.womenWalking.src}
          characterKind="women"
          borderColor="#f472b6"
          label="Sudiksha"
          isWalkingRef={isWalkingRef}
          facingSignRef={facingSignRef}
          jumpHeightRef={jumpHeightRef}
          squashRef={squashRef}
          landingBurstRef={landingBurstRef}
          landingTiltRef={landingTiltRef}
          wiggleTimerRef={wiggleTimerRef}
          isDancing={sudikshaDancing}
          hasFaceIcing={hasFaceIcing}
          scaleSize={[1.75, 2.2, 1]}
          isDark={isDark}
        />
      </group>
      <group ref={companionGroupRef} position={[-1.3, 0.35, -0.85]}>
        <CharacterMesh
          avatarSrc={ASSETS.avatars.menWalking.src}
          characterKind="men"
          borderColor="#60a5fa"
          label={companionLine}
          isWalkingRef={compWalkingRef}
          facingSignRef={compFacingSignRef}
          isAttentiveNearStation={compAttentiveNearStation}
          isDancing={sudikshaDancing}
          dancePhaseOffset={Math.PI * 0.25}
          holdingSlice={cakeGagPhase === 'grab-slice' || cakeGagPhase === 'smudge-face'}
          scaleSize={[1.6, 2.05, 1]}
          isDark={isDark}
        />
      </group>
    </>
  );
}

export function IslandWorldScene({
  completedMissions,
  unlockedCanvasIds,
  nearbyMissionId,
  zoomedCanvas,
  zoomedStationId,
  cakeStage,
  cakeGagPhase,
  hasFaceIcing,
  isDancingOnFloor,
  isRelaxing,
  isMusicPlaying,
  coffeeBrewPhase,
  jumpSignal,
  giftOpened,
  balloonPhase,
  balloonCityIndex,
  flightThrustActive,
  flightLegProgress,
  cloudWipeProgress,
  showCityTerrain,
  moveInputRef,
  walkTargetRef,
  onNearbyChange,
  onNearbyCanvasChange,
  onNearbyCoffeeChange,
  onSelectBeacon,
  onSelectCanvas,
  onSelectRelax,
  onSelectCoffee,
  onEnterRelax,
  onExitRelax,
  onBalloonLanded,
}: IslandWorldSceneProps) {
  const { isDark } = useTheme();
  const balloonGroupRef = useRef<THREE.Group | null>(null);
  const islandGroupRef = useRef<THREE.Group>(null);

  const cakeMission = ISLAND_MISSIONS.find((m) => m.id === 'cake-cut')!;
  const giftMission = ISLAND_MISSIONS.find((m) => m.id === 'gift-scratch')!;
  const balloonMission = ISLAND_MISSIONS.find((m) => m.id === 'balloon-flight')!;

  const hideIslandBelow = showCityTerrain && balloonPhase !== 'idle';

  useEffect(() => {
    if (islandGroupRef.current) {
      islandGroupRef.current.visible = !hideIslandBelow;
    }
  }, [hideIslandBelow]);

  return (
    <Canvas
      shadows
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      dpr={[1, 1.5]}
      camera={{ position: [0, 8.2, 12.2], fov: 46 }}
      style={{ width: '100%', height: '100%' }}
    >
      <color
        attach="background"
        args={[
          hideIslandBelow
            ? isDark
              ? '#0f0c1d'
              : '#1e2138'
            : isDark
              ? '#0f0c1d'
              : '#c6d7de',
        ]}
      />
      <fog
        attach="fog"
        args={[
          hideIslandBelow
            ? isDark
              ? '#151129'
              : '#262942'
            : isDark
              ? '#17122b'
              : '#e8e0d6',
          hideIslandBelow ? 110 : isDark ? 28 : 38,
          hideIslandBelow ? 260 : isDark ? 82 : 98,
        ]}
      />

      <PastelSkyDome visible={!hideIslandBelow} isDark={isDark} />

      {/* Vintage Night (Twilight Plum/Champagne) vs Vintage Daylight (Warm Ivory/Sage) Lighting */}
      <hemisphereLight
        args={isDark ? ['#b4b8db', '#1b1530', 0.85] : ['#faf3e6', '#6d9276', 0.94]}
      />
      <ambientLight intensity={isDark ? 0.42 : 0.45} color={isDark ? '#d9cee8' : '#fbf4e8'} />
      <directionalLight
        position={[16, 26, 12]}
        intensity={isDark ? 0.94 : 1.06}
        color={isDark ? '#f3d9e3' : '#fff0d4'}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={4}
        shadow-camera-far={60}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-bias={-0.0005}
      />
      {/* Cool Twilight / French-Blue Rim Light & Warm Candlelight */}
      <directionalLight
        position={[-16, 11, -16]}
        intensity={isDark ? 0.58 : 0.42}
        color={isDark ? '#5264a8' : '#9db8cc'}
      />
      <pointLight
        position={[0, 5.4, 0]}
        intensity={isDark ? 0.8 : 0.42}
        color={isDark ? '#e8c488' : '#f2d5b3'}
        distance={34}
      />

      <StarfieldAndConstellations balloonPhase={balloonPhase} isDark={isDark} />

      {/* Explicitly toggle islandGroup.visible = false when submerged over city flight */}
      <group ref={islandGroupRef} visible={!hideIslandBelow}>
        <IslandTerrain isDark={isDark} />
        <DriftingFireflies isDark={isDark} />

        {/* 4 Covered Photo Canvases + Interactive Starlight Dance Floor (No Photos on Dance Floor) */}
        {ISLAND_CANVASES.map((spot) => {
          const isUnlocked = unlockedCanvasIds.includes(spot.id);
          return spot.kind === 'photo' ? (
            <GalleryPhotoCanvas3D
              key={spot.id}
              spot={spot}
              isZoomed={zoomedCanvas?.id === spot.id}
              isUnlocked={isUnlocked}
              onSelect={onSelectCanvas}
              isDark={isDark}
            />
          ) : (
            <DanceFloorStation3D
              key={spot.id}
              spot={spot}
              isZoomed={zoomedCanvas?.id === spot.id}
              isDanceActive={
                isDancingOnFloor &&
                (zoomedCanvas?.id === spot.id ||
                  nearbyMissionId === 'dance-floor' ||
                  completedMissions.includes('dance-floor'))
              }
              onSelect={onSelectCanvas}
              isDark={isDark}
            />
          );
        })}

        {/* In-World 3D Cake Cut Station */}
        <InWorldCakeStation
          mission={cakeMission}
          completed={completedMissions.includes('cake-cut')}
          isZoomed={zoomedStationId === 'cake-cut'}
          cakeStage={cakeStage}
          onSelect={() => onSelectBeacon(cakeMission)}
          isDark={isDark}
        />

        {/* In-World 3D Gift Scratch Station */}
        <InWorldGiftStation
          mission={giftMission}
          completed={completedMissions.includes('gift-scratch')}
          isZoomed={zoomedStationId === 'gift-scratch'}
          giftOpened={giftOpened}
          onSelect={() => onSelectBeacon(giftMission)}
          isDark={isDark}
        />

        {/* Cozy 'Relax' Baby's Breath Meadow Spot */}
        <RelaxStation3D
          isRelaxing={isRelaxing}
          isMusicPlaying={isMusicPlaying}
          onSelectRelax={onSelectRelax}
          isDark={isDark}
        />

        {/* Subway-Style Coffee Maker Station */}
        <CoffeeStation3D
          isZoomed={zoomedStationId === 'coffee-bar'}
          brewPhase={coffeeBrewPhase}
          onSelectCoffee={onSelectCoffee}
          isDark={isDark}
        />
      </group>

      {/* In-World 3D Balloon Station (Rises vertically, glides across full-width city horizons & lands smoothly) */}
      <InWorldBalloonStation
        mission={balloonMission}
        completed={completedMissions.includes('balloon-flight')}
        balloonPhase={balloonPhase}
        balloonCityIndex={balloonCityIndex}
        flightThrustActive={flightThrustActive}
        flightLegProgress={flightLegProgress}
        cloudWipeProgress={cloudWipeProgress}
        showCityTerrain={showCityTerrain}
        balloonGroupRef={balloonGroupRef}
        onSelect={() => onSelectBeacon(balloonMission)}
        onLanded={onBalloonLanded}
        isDark={isDark}
      />

      <WalkableDuoAndCamera
        moveInputRef={moveInputRef}
        walkTargetRef={walkTargetRef}
        zoomedCanvas={zoomedCanvas}
        zoomedStationId={zoomedStationId}
        nearbyMissionId={nearbyMissionId}
        cakeGagPhase={cakeGagPhase}
        hasFaceIcing={hasFaceIcing}
        isDancingOnFloor={isDancingOnFloor}
        isRelaxing={isRelaxing}
        coffeeBrewPhase={coffeeBrewPhase}
        jumpSignal={jumpSignal}
        balloonPhase={balloonPhase}
        balloonGroupRef={balloonGroupRef}
        onNearbyChange={onNearbyChange}
        onNearbyCanvasChange={onNearbyCanvasChange}
        onNearbyCoffeeChange={onNearbyCoffeeChange}
        onEnterRelax={onEnterRelax}
        onExitRelax={onExitRelax}
        isDark={isDark}
      />
    </Canvas>
  );
}
