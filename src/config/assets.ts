/**
 * Central asset registry mapped from `public/`.
 *
 * Note: The workspace photo folder is spelled `public/photoes/` and the music
 * folder is `public/background image music/`. All paths are normalized through
 * `assetUrl()` so spaces and parentheses work reliably in `<img>`, `<audio>`,
 * `<video>`, and CSS `url(...)`.
 */

export function assetUrl(publicRelativePath: string): string {
  const normalized = publicRelativePath.replace(/^\/+/, '');
  return encodeURI(`/${normalized}`);
}

function toWebpRelativePath(rawPath: string): string {
  return rawPath.replace(/\.(png|jpe?g)$/i, '.webp');
}

export interface PhotoAsset {
  id: string;
  title: string;
  fileName: string;
  rawPath: string;
  src: string;
  category: 'portrait' | 'together' | 'moment' | 'sky';
}

export interface VideoAsset {
  id: string;
  title: string;
  fileName: string;
  rawPath: string;
  src: string;
  /** True if present in the initial `public/` scan; false if awaiting upload. */
  availableInInitialScan: boolean;
}

export interface DanceAsset {
  id: string;
  title: string;
  fileName: string;
  rawPath: string;
  src: string;
  order: number;
}

export interface AvatarAsset {
  id: 'cursor' | 'chill' | 'dancingHeadphones' | 'inHerLap' | 'menWalking' | 'runningSweat' | 'womenWalking';
  label: string;
  fileName: string;
  rawPath: string;
  src: string;
}

export interface CityAsset {
  id: 'sikandarabad' | 'kota' | 'jaipur' | 'lakhnau';
  name: string;
  displayName: string;
  fileName: string;
  rawPath: string;
  src: string;
  skyFileName: string;
  skySrc: string;
}

export interface AudioTrackAsset {
  id: 'happyBirthday' | 'romantic' | 'mj';
  title: string;
  artist: string;
  mood: string;
  fileName: string;
  rawPath: string;
  src: string;
}

const makePhoto = (
  id: string,
  title: string,
  fileName: string,
  category: PhotoAsset['category']
): PhotoAsset => {
  const rawPath = `photoes/${fileName}`;
  return {
    id,
    title,
    fileName,
    rawPath,
    src: assetUrl(toWebpRelativePath(rawPath)),
    category,
  };
};

export const PHOTOS: readonly PhotoAsset[] = [
  makePhoto('pic-1', 'Memory 01', 'pic 1.jpeg', 'portrait'),
  makePhoto('pic-2', 'Memory 02', 'pic 2.jpeg', 'portrait'),
  makePhoto('pic-3', 'Memory 03', 'pic 3.jpeg', 'portrait'),
  makePhoto('pic-5', 'Memory 05', 'pic5.jpeg', 'portrait'),
  makePhoto('pic-6', 'Memory 06', 'pic 6.jpeg', 'portrait'),
  makePhoto('pic-7', 'Memory 07', 'pic 7.jpeg', 'portrait'),
  makePhoto('pic-8', 'Memory 08', 'pic 8.jpeg', 'portrait'),
  makePhoto('pic-9', 'Memory 09', 'pic 9.jpeg', 'portrait'),
  makePhoto('pic-10', 'Memory 10', 'pic 10.jpeg', 'portrait'),
  makePhoto('pic-11', 'Memory 11', 'pic 11.jpeg', 'portrait'),
  makePhoto('pic-12', 'Memory 12', 'pic 12.jpeg', 'portrait'),
  makePhoto('pic-13', 'Memory 13', 'pic 13.jpeg', 'portrait'),
  makePhoto('pic-14', 'Memory 14', 'pic 14.jpeg', 'portrait'),
  makePhoto('pic-15', 'Memory 15', 'pic 15.jpeg', 'portrait'),
  makePhoto('pic-16-us', 'Memory 16', 'pic 16.jpeg', 'portrait'),
  makePhoto('flowers', 'Memory 17', 'pic 17.jpeg', 'moment'),
  makePhoto('skyshot', 'Memory 18', 'pic 18.jpeg', 'sky'),
  makePhoto('us-together', 'Memory 19', 'pic 19.jpeg', 'portrait'),
] as const;

export const VIDEOS = {
  guitar: {
    id: 'guitar',
    title: 'Guitar Session',
    fileName: 'guitar.mp4',
    rawPath: 'photoes/guitar.mp4',
    src: assetUrl('photoes/guitar.mp4'),
    // Not present in public/photoes/ during scan; mapped cleanly for when dropped in.
    availableInInitialScan: false,
  } satisfies VideoAsset,
  kathak: {
    id: 'kathak',
    title: 'Kathak Dance Loop',
    fileName: 'kathak.mp4',
    rawPath: 'dance/kathak.mp4',
    src: assetUrl('dance/kathak.mp4'),
    // Optional drop-in looping Kathak MP4 video (`public/dance/kathak.mp4`)
    availableInInitialScan: false,
  } satisfies VideoAsset,
} as const;

const makeDance = (
  id: string,
  title: string,
  fileName: string,
  order: number
): DanceAsset => {
  const rawPath = `dance/${fileName}`;
  return {
    id,
    title,
    fileName,
    rawPath,
    src: assetUrl(toWebpRelativePath(rawPath)),
    order,
  };
};

export const DANCE_FRAMES: readonly DanceAsset[] = [
  makeDance('the-flow', 'The Flow', 'the flow .png', 1),
  makeDance('dance-1', 'Dance Frame 01', 'Gemini_Generated_Image_900dg3900dg3900d.png', 2),
  makeDance('dance-2', 'Dance Frame 02', 'Gemini_Generated_Image_dnf9yidnf9yidnf9.png', 3),
  makeDance('dance-3', 'Dance Frame 03', 'Gemini_Generated_Image_ftt09hftt09hftt0.png', 4),
  makeDance('dance-4', 'Dance Frame 04', 'Gemini_Generated_Image_meu100meu100meu1.png', 5),
  makeDance('dance-5', 'Dance Frame 05', 'Gemini_Generated_Image_p5z1e6p5z1e6p5z1.png', 6),
  makeDance('dance-6', 'Dance Frame 06', 'Gemini_Generated_Image_sbsk3hsbsk3hsbsk.png', 7),
] as const;

const makeAvatar = (
  id: AvatarAsset['id'],
  label: string,
  fileName: string
): AvatarAsset => {
  const rawPath = `avatar/${fileName}`;
  return {
    id,
    label,
    fileName,
    rawPath,
    src: assetUrl(toWebpRelativePath(rawPath)),
  };
};

export const AVATARS: Record<AvatarAsset['id'], AvatarAsset> = {
  cursor: makeAvatar('cursor', 'Heart Chibi Cursor', 'cursor.png'),
  chill: makeAvatar('chill', 'Chilling Side-by-Side', 'chill.png'),
  dancingHeadphones: makeAvatar('dancingHeadphones', 'Dancing with Headphones', 'dancing headphones.png'),
  inHerLap: makeAvatar('inHerLap', 'Relaxing in Her Lap', 'in her lap.png'),
  menWalking: makeAvatar('menWalking', 'Walking (Him)', 'men walking .png'),
  runningSweat: makeAvatar('runningSweat', 'Running & Hustling', 'runnign sweat.png'),
  womenWalking: makeAvatar('womenWalking', 'Walking (Her)', 'women walking.png'),
};

const makeCity = (
  id: CityAsset['id'],
  name: string,
  displayName: string,
  fileName: string,
  skyFileName: string
): CityAsset => {
  const rawPath = `cities/${fileName}`;
  const skyRawPath = `cities/${skyFileName}`;
  return {
    id,
    name,
    displayName,
    fileName,
    rawPath,
    src: assetUrl(toWebpRelativePath(rawPath)),
    skyFileName,
    skySrc: assetUrl(toWebpRelativePath(skyRawPath)),
  };
};

export const CITIES: Record<CityAsset['id'], CityAsset> = {
  sikandarabad: makeCity(
    'sikandarabad',
    'Sikandarabad',
    'Sikandarabad',
    'sikandarabad.png',
    'sikandrabad sky.png'
  ),
  kota: makeCity('kota', 'Kota', 'Kota', 'kota.png', 'kota sky.png'),
  jaipur: makeCity('jaipur', 'Jaipur', 'Jaipur', 'jaipur.png', 'jaipur sky .png'),
  lakhnau: makeCity(
    'lakhnau',
    'Lakhnau',
    'Lucknow (Lakhnau)',
    'lakhnau.png',
    'lakhnau sky.png'
  ),
};

const makeTrack = (
  id: AudioTrackAsset['id'],
  title: string,
  artist: string,
  mood: string,
  fileName: string
): AudioTrackAsset => {
  const rawPath = `background image music/${fileName}`;
  return {
    id,
    title,
    artist,
    mood,
    fileName,
    rawPath,
    src: assetUrl(rawPath),
  };
};

export const AUDIO_TRACKS: Record<AudioTrackAsset['id'], AudioTrackAsset> = {
  happyBirthday: makeTrack(
    'happyBirthday',
    'Happy Birthday',
    'The Mountain',
    'Celebration',
    'the_mountain-happy-birthday-508020.mp3'
  ),
  romantic: makeTrack(
    'romantic',
    'Midnight Chill',
    'Late-Night Synth & Strings',
    'Lo-Fi & Mellow',
    'andriig-romantic-romantics-music-632907.mp3'
  ),
  mj: makeTrack(
    'mj',
    'Can You Do a MJ',
    'Song Writing by Brad',
    'Groove & Dance',
    'song_writing_by_brad-can-you-do-a-mj-447026.mp3'
  ),
};

export const ASSETS = {
  photos: PHOTOS,
  videos: VIDEOS,
  dance: DANCE_FRAMES,
  avatars: AVATARS,
  cities: CITIES,
  audio: AUDIO_TRACKS,
} as const;

/**
 * Semantic two-track audio mapping for Sprint 2+:
 * - birthdayParty -> public/background image music/the_mountain-happy-birthday-508020.mp3
 * - ambientVibe   -> public/background image music/andriig-romantic-romantics-music-632907.mp3
 */
export const AUDIO_ROLES = {
  birthdayParty: AUDIO_TRACKS.happyBirthday,
  ambientVibe: AUDIO_TRACKS.romantic,
  danceGroove: AUDIO_TRACKS.mj,
} as const;

export function getPhotoById(id: string): PhotoAsset | undefined {
  return PHOTOS.find((photo) => photo.id === id);
}

/**
 * Safely resolves photos 1–16 (falling back from missing pic-4 to skyshot).
 */
export function getPhotoByNumber(index: number): PhotoAsset {
  const normalizedId = index === 16 ? 'pic-16-us' : `pic-${index}`;
  return (
    getPhotoById(normalizedId) ??
    getPhotoById('skyshot') ??
    PHOTOS[0]
  );
}

/**
 * Returns the 6 Polaroid collage photos (pic-1 through pic-7).
 */
export function getCollagePhotos(): PhotoAsset[] {
  const preferredIds = ['pic-1', 'pic-2', 'pic-3', 'pic-5', 'pic-6', 'pic-7'];
  const resolved = preferredIds
    .map((id) => getPhotoById(id))
    .filter((photo): photo is PhotoAsset => Boolean(photo));
  return resolved.slice(0, 6);
}

export function getCityList(): CityAsset[] {
  return [CITIES.sikandarabad, CITIES.lakhnau, CITIES.jaipur, CITIES.kota];
}

export function getDancePoses(): DanceAsset[] {
  return DANCE_FRAMES.filter((frame) => frame.id !== 'the-flow');
}

export function getAudioTrackList(): AudioTrackAsset[] {
  return [AUDIO_TRACKS.happyBirthday, AUDIO_TRACKS.romantic, AUDIO_TRACKS.mj];
}
