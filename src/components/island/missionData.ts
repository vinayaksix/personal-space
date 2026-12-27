import { CITIES } from '../../config/assets';

export type MissionId =
  | 'photo-frame'
  | 'cake-cut'
  | 'dance-floor'
  | 'balloon-flight'
  | 'gift-scratch';

export interface IslandMission {
  id: MissionId;
  title: string;
  shortLabel: string;
  description: string;
  position: [number, number, number];
  ringColor: string;
  accentBg: string;
  emoji: string;
}

export interface IslandCanvasSpot {
  id: string;
  kind: 'photo' | 'dance';
  missionId: 'photo-frame' | 'dance-floor';
  title: string;
  caption: string;
  photoId?: string;
  position: [number, number, number];
  rotationY: number;
  frameColor: string;
}

export const ISLAND_CANVASES: readonly IslandCanvasSpot[] = [
  {
    id: 'canvas-us',
    kind: 'photo',
    missionId: 'photo-frame',
    title: 'Unfiltered Energy',
    caption: 'Pure UP-style chaos, bright smiles & effortless confidence.',
    photoId: 'pic-8',
    position: [-12.6, 0.35, -7.2],
    rotationY: 0.65,
    frameColor: '#d4a66a',
  },
  {
    id: 'canvas-flowers',
    kind: 'photo',
    missionId: 'photo-frame',
    title: 'Fresh Blooms',
    caption: 'Bright petals & fresh starts for turning 20 on Dec 8.',
    photoId: 'flowers',
    position: [-14.2, 0.35, 2.2],
    rotationY: 1.35,
    frameColor: '#c46d85',
  },
  {
    id: 'canvas-skyshot',
    kind: 'photo',
    missionId: 'photo-frame',
    title: 'Midnight Skyshot',
    caption: 'Quiet twilight skies, good music & zero stress.',
    photoId: 'skyshot',
    position: [12.6, 0.35, -7.6],
    rotationY: -0.62,
    frameColor: '#7b95b5',
  },
  {
    id: 'canvas-keepsake',
    kind: 'photo',
    missionId: 'photo-frame',
    title: 'Good Days',
    caption: 'A low-key snapshot from a fun day — no heavy strings, just good vibes.',
    photoId: 'pic-16-us',
    position: [4.8, 0.35, -13.0],
    rotationY: -0.18,
    frameColor: '#d4a66a',
  },
  {
    id: 'canvas-dance',
    kind: 'dance',
    missionId: 'dance-floor',
    title: 'Starlight Dance Floor',
    caption: 'Watch Sudiksha dance directly on the glowing vintage tiles.',
    position: [13.2, 0.35, 5.2],
    rotationY: -1.18,
    frameColor: '#c46d85',
  },
];

export const ISLAND_MISSIONS: readonly IslandMission[] = [
  {
    id: 'photo-frame',
    title: 'Photo Frame Canvases',
    shortLabel: 'Photo Canvases',
    description: 'Walk to any 3D photo canvas and zoom the camera right into the memory.',
    position: [-12.6, 0, -7.2],
    ringColor: '#fbbf24',
    accentBg: '#60a5fa',
    emoji: '🖼️',
  },
  {
    id: 'dance-floor',
    title: 'Starlight Dance Floor',
    shortLabel: 'Dance Floor',
    description: 'Step onto the glowing pastel sky & blush tiles to groove under sparkles.',
    position: [13.2, 0, 5.2],
    ringColor: '#f472b6',
    accentBg: '#c084fc',
    emoji: '💃',
  },
  {
    id: 'cake-cut',
    title: 'Cake Cut Station',
    shortLabel: 'Cake Cut',
    description: 'Light & blow out candles, then slice a 3D birthday piece with confetti.',
    position: [0.2, 0, 13.6],
    ringColor: '#fbbf24',
    accentBg: '#f472b6',
    emoji: '🎂',
  },
  {
    id: 'balloon-flight',
    title: 'Balloon Flight Station',
    shortLabel: 'Balloon Flight',
    description: 'Rise through pastel clouds as Sikandrabad, Lucknow, Jaipur & Kota scroll below.',
    position: [-10.8, 0, 11.4],
    ringColor: '#60a5fa',
    accentBg: '#818cf8',
    emoji: '🎈',
  },
  {
    id: 'gift-scratch',
    title: 'Gift Scratch Station',
    shortLabel: 'Gift Scratch',
    description: 'Scratch the metallic gold-rose foil to reveal your birthday wish.',
    position: [9.2, 0, 12.6],
    ringColor: '#f472b6',
    accentBg: '#a78bfa',
    emoji: '🎁',
  },
];

export interface IslandRelaxSpot {
  id: string;
  title: string;
  caption: string;
  position: [number, number, number];
  rotationY: number;
}

export const RELAX_SPOT: IslandRelaxSpot = {
  id: 'relax-spot',
  title: 'Chill Meadow',
  caption:
    'Quiet pause in the baby’s breath clearing — soft songs, cozy blanket, and zero rush.',
  position: [7.8, 0.35, -1.6],
  rotationY: -0.45,
};

export interface IslandCoffeeSpot {
  id: string;
  title: string;
  shortLabel: string;
  caption: string;
  position: [number, number, number];
  rotationY: number;
}

export const COFFEE_SPOT: IslandCoffeeSpot = {
  id: 'coffee-bar',
  title: 'Midnight Black Coffee & Cocoa Bar',
  shortLabel: 'Coffee',
  caption:
    'Custom craft brew bar — strong black roast, double espresso & rich dark chocolate.',
  position: [-5.6, 0.35, -8.8],
  rotationY: 0.16,
};

export interface BalloonRouteStop {
  id: 'sikandarabad' | 'lakhnau' | 'jaipur' | 'kota';
  name: string;
  altitude: string;
  landmark: string;
  markerLabel: string;
  subtitle: string;
  skySrc: string;
  fallbackSrc: string;
}

export const BALLOON_ROUTE_STOPS: readonly BalloonRouteStop[] = [
  {
    id: 'sikandarabad',
    name: 'Sikandrabad',
    altitude: '1,200 ft',
    landmark: 'Home & Sudiksha Pathology Center',
    markerLabel: 'Sikandrabad · Home & Pathology Center',
    subtitle: 'Home in the distance with the Sudiksha Pathology Center board glowing warmly',
    skySrc: CITIES.sikandarabad.skySrc,
    fallbackSrc: CITIES.sikandarabad.src,
  },
  {
    id: 'lakhnau',
    name: 'Lucknow',
    altitude: '3,400 ft',
    landmark: 'Rumi Darwaza',
    markerLabel: 'Lucknow · Rumi Darwaza',
    subtitle: 'Majestic Rumi Darwaza arches rising beneath golden evening lanterns',
    skySrc: CITIES.lakhnau.skySrc,
    fallbackSrc: CITIES.lakhnau.src,
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    altitude: '5,800 ft',
    landmark: 'Hawa Mahal',
    markerLabel: 'Jaipur · Hawa Mahal',
    subtitle: 'Hawa Mahal’s glowing facade resting under starlit indigo constellations',
    skySrc: CITIES.jaipur.skySrc,
    fallbackSrc: CITIES.jaipur.src,
  },
  {
    id: 'kota',
    name: 'Kota',
    altitude: '8,200 ft',
    landmark: 'Chambal Riverfront & College Campus',
    markerLabel: 'Kota · Chambal Riverfront',
    subtitle: 'Chambal Riverfront reflections & bright college campus horizon ahead',
    skySrc: CITIES.kota.skySrc,
    fallbackSrc: CITIES.kota.src,
  },
];
