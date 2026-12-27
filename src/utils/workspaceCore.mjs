export function sanitizeExternalUrl(raw) {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return undefined;
}

export function sanitizeImageSrc(raw) {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;
  return sanitizeExternalUrl(trimmed);
}

export const DEFAULT_WORKSPACE = {
  version: 1,
  owner: 'Sudiksha',
  birthday: '2006-12-08',
  exportedAt: new Date().toISOString(),
  hugKissCount: 1,
  notes: [
    {
      id: 'welcome-dec-8',
      text: 'สุขสันต์วันเกิดนะ, Sudiksha! Turning 20 — strong black coffee, dark chocolate & peaceful good energy today.',
      mood: 'pink',
      createdAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  songs: [
    {
      id: 'song-default-blue',
      title: 'BLUE',
      artist: 'Billie Eilish',
      url: 'https://www.youtube.com/watch?v=_IjWFq1c5M4',
      imageUrl: 'https://i.ytimg.com/vi/_IjWFq1c5M4/hqdefault.jpg',
      vibeNote: 'HIT ME HARD AND SOFT',
      createdAt: '2026-12-07T00:00:00.000Z',
    },
    {
      id: 'song-default-billie',
      title: 'BIRDS OF A FEATHER / CHIHIRO',
      artist: 'Billie Eilish',
      url: 'https://open.spotify.com/artist/6qqNVTkY8uBg9cP3Jd7DAH',
      vibeNote: 'Late-night chill & headphones',
      createdAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'song-default-v',
      title: 'Ocean Eyes / WILDFLOWER',
      artist: 'Billie Eilish',
      url: 'https://open.spotify.com/artist/6qqNVTkY8uBg9cP3Jd7DAH',
      vibeNote: 'Black coffee & rain mood',
      createdAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  goals: [
    {
      id: 'goal-default-1',
      title: 'Keep building & growing cleanly in Kota',
      completed: false,
      createdAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'goal-default-2',
      title: 'Finish next Thai script & conversation milestone',
      completed: false,
      createdAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  calendarNotes: [
    {
      id: 'cal-default-1',
      date: '2026-12-08',
      text: 'Birthday — black coffee + dark chocolate day',
      mark: 'birthday',
      createdAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  thaiGlItems: [
    {
      id: 'thai-gl-uranus-2324',
      title: 'Uranus 2324',
      category: 'GL Series',
      rating: 5,
      watchNote: 'FreenBecky sci-fi GL movie — starlight & midnight rewatch.',
      url: 'https://youtu.be/sH-o_zACA20?si=c4Q6GOG3SB1TmycV',
      imageUrl: 'https://i.ytimg.com/vi/sH-o_zACA20/hqdefault.jpg',
      isFavorite: true,
      createdAt: '2026-12-07T00:00:00.000Z',
    },
    {
      id: 'thai-gl-1',
      title: '23.5 (Twenty Three Point Five)',
      category: 'GL Series',
      rating: 5,
      watchNote: 'Warm late-night Ongsa & Sun comfort smiles — zero stress rewatch.',
      url: 'https://www.youtube.com/results?search_query=23.5+GMMTV+official',
      isFavorite: true,
      createdAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'thai-gl-2',
      title: 'Gap: The Series',
      category: 'GL Series',
      rating: 5,
      watchNote: 'Iconic Mon & Sam comfort moments & pink-blue soundtrack mood.',
      url: 'https://www.youtube.com/results?search_query=Gap+The+Series+IDOLFACTORY',
      isFavorite: true,
      createdAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'thai-gl-3',
      title: 'The Secret of Us',
      category: 'GL Series',
      rating: 5,
      watchNote: 'LingOrm chemistry and soft starry emotional OST scenes.',
      url: 'https://www.youtube.com/results?search_query=The+Secret+of+Us+Ch3Thailand+LingOrm',
      isFavorite: true,
      createdAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'thai-gl-4',
      title: 'Pluto (Nitan Duangdao)',
      category: 'Thai Drama',
      rating: 4,
      watchNote: 'Midnight constellation drama queue for cozy weekend binges.',
      url: 'https://www.youtube.com/results?search_query=Pluto+The+Series+GMMTV',
      isFavorite: false,
      createdAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  profile: {
    headline: 'Sudiksha · Student, Kathak Dancer & Builder',
    city: 'Kota · From UP',
    resumeUrl: '',
    resumeSummary:
      'Keep your latest resume link, coursework highlights, and skill notes organized here.',
    skills: ['Kathak', 'Thai (ภาษาไทย)', 'Communication', 'Creative Direction'],
  },
  learningItems: [
    {
      id: 'learn-thai-1',
      title: 'Thai Script & Listening Practice (ภาษาไทย)',
      track: 'Thai',
      progress: 45,
      resourceUrl: 'https://www.youtube.com/results?search_query=learn+thai+script+for+beginners',
      note: 'Tones, everyday phrases, reading GL subtitles naturally',
      createdAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'learn-career-1',
      title: 'Resume & Portfolio Polish',
      track: 'Career',
      progress: 60,
      note: 'Update latest projects, achievements & internship links',
      createdAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  quickLinks: [
    {
      id: 'qlink-1',
      label: 'Google Drive / Resume Folder',
      category: 'Resume',
      url: 'https://drive.google.com',
    },
    {
      id: 'qlink-2',
      label: 'LinkedIn Profile',
      category: 'Portfolio',
      url: 'https://www.linkedin.com',
    },
  ],
  unlockedSecrets: [],
  completedMissions: [],
};

export function normalizeWorkspace(parsed) {
  const input = parsed && typeof parsed === 'object' ? parsed : {};

  const sanitizedNotes = Array.isArray(input.notes)
    ? input.notes
        .filter(
          (item) =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.text === 'string' &&
            typeof item.createdAt === 'string'
        )
        .map((item) => {
          const fallbackNote = DEFAULT_WORKSPACE.notes[0];
          const text =
            item.id === 'welcome-dec-8' && item.text.includes('Cadbury Fuse')
              ? fallbackNote.text
              : item.text;
          return {
            id: item.id,
            text,
            mood: item.mood === 'blue' || item.mood === 'purple' ? item.mood : 'pink',
            createdAt: item.createdAt,
          };
        })
    : DEFAULT_WORKSPACE.notes;

  const sanitizedSongs = Array.isArray(input.songs)
    ? input.songs
        .filter(
          (s) =>
            Boolean(s) &&
            typeof s.id === 'string' &&
            typeof s.title === 'string' &&
            typeof s.artist === 'string' &&
            typeof s.createdAt === 'string'
        )
        .map((s) => {
          const fallbackSong = DEFAULT_WORKSPACE.songs.find((d) => d.id === s.id);
          const isOldVSeed = s.id === 'song-default-v' && s.artist.trim() === 'V (BTS)';
          if (isOldVSeed && fallbackSong) {
            return {
              ...s,
              title: fallbackSong.title,
              artist: fallbackSong.artist,
              url: fallbackSong.url,
              vibeNote: fallbackSong.vibeNote,
              imageUrl: sanitizeImageSrc(s.imageUrl),
            };
          }
          const cleanedVibeNote =
            s.id === 'song-default-blue' && s.vibeNote === 'Her favorite track — HIT ME HARD AND SOFT'
              ? 'HIT ME HARD AND SOFT'
              : typeof s.vibeNote === 'string' && s.vibeNote.trim()
                ? s.vibeNote
                : fallbackSong?.vibeNote;
          return {
            ...s,
            url: sanitizeExternalUrl(s.url) ?? fallbackSong?.url,
            imageUrl: sanitizeImageSrc(s.imageUrl) ?? fallbackSong?.imageUrl,
            vibeNote: cleanedVibeNote,
          };
        })
    : DEFAULT_WORKSPACE.songs;

  const sanitizedGoals = Array.isArray(input.goals)
    ? input.goals.filter(
        (g) =>
          Boolean(g) &&
          typeof g.id === 'string' &&
          typeof g.title === 'string' &&
          typeof g.completed === 'boolean' &&
          typeof g.createdAt === 'string'
      )
    : DEFAULT_WORKSPACE.goals;

  const sanitizedCalendarNotes = Array.isArray(input.calendarNotes)
    ? input.calendarNotes
        .filter(
          (c) =>
            Boolean(c) &&
            typeof c.id === 'string' &&
            typeof c.date === 'string' &&
            typeof c.text === 'string' &&
            typeof c.createdAt === 'string'
        )
        .map((c) => ({
          ...c,
          mark:
            c.mark === 'birthday' || c.mark === 'coffee' || c.mark === 'music' || c.mark === 'star'
              ? c.mark
              : c.date.endsWith('-12-08')
                ? 'birthday'
                : 'star',
        }))
    : DEFAULT_WORKSPACE.calendarNotes;

  const sanitizedSecrets = Array.isArray(input.unlockedSecrets)
    ? input.unlockedSecrets.filter((s) => typeof s === 'string')
    : [];

  const sanitizedThaiGlItems = Array.isArray(input.thaiGlItems)
    ? input.thaiGlItems
        .filter(
          (item) =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.watchNote === 'string'
        )
        .map((item) => {
          const fallbackShow = DEFAULT_WORKSPACE.thaiGlItems.find((d) => d.id === item.id);
          return {
            id: item.id,
            title: item.title,
            category:
              item.category === 'Thai Drama' ||
              item.category === 'Comfort Rewatch' ||
              item.category === 'OST / Edit'
                ? item.category
                : 'GL Series',
            rating:
              typeof item.rating === 'number'
                ? Math.min(5, Math.max(1, Math.round(item.rating)))
                : 5,
            watchNote: item.watchNote,
            url: sanitizeExternalUrl(item.url) ?? fallbackShow?.url,
            imageUrl: sanitizeImageSrc(item.imageUrl) ?? fallbackShow?.imageUrl,
            isFavorite: Boolean(item.isFavorite),
            createdAt:
              typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          };
        })
    : DEFAULT_WORKSPACE.thaiGlItems;

  const rawProfile = input.profile;
  const sanitizedProfile =
    rawProfile && typeof rawProfile === 'object'
      ? {
          headline:
            typeof rawProfile.headline === 'string' && rawProfile.headline.trim()
              ? rawProfile.headline
              : DEFAULT_WORKSPACE.profile.headline,
          city:
            typeof rawProfile.city === 'string'
              ? rawProfile.city
              : DEFAULT_WORKSPACE.profile.city,
          resumeUrl: sanitizeExternalUrl(rawProfile.resumeUrl) ?? '',
          resumeSummary:
            typeof rawProfile.resumeSummary === 'string'
              ? rawProfile.resumeSummary
              : DEFAULT_WORKSPACE.profile.resumeSummary,
          skills: Array.isArray(rawProfile.skills)
            ? rawProfile.skills.filter((s) => typeof s === 'string' && s.trim().length > 0)
            : DEFAULT_WORKSPACE.profile.skills,
        }
      : DEFAULT_WORKSPACE.profile;

  const sanitizedLearningItems = Array.isArray(input.learningItems)
    ? input.learningItems
        .filter((l) => Boolean(l) && typeof l.id === 'string' && typeof l.title === 'string')
        .map((l) => ({
          id: l.id,
          title: l.title,
          track: l.track === 'Thai' || l.track === 'Creative' ? l.track : 'Career',
          progress:
            typeof l.progress === 'number' ? Math.min(100, Math.max(0, Math.round(l.progress))) : 0,
          resourceUrl: sanitizeExternalUrl(l.resourceUrl),
          note: typeof l.note === 'string' ? l.note : undefined,
          createdAt: typeof l.createdAt === 'string' ? l.createdAt : new Date().toISOString(),
        }))
    : DEFAULT_WORKSPACE.learningItems;

  const sanitizedQuickLinks = Array.isArray(input.quickLinks)
    ? input.quickLinks
        .filter(
          (q) =>
            Boolean(q) &&
            typeof q.id === 'string' &&
            typeof q.label === 'string' &&
            typeof q.url === 'string'
        )
        .map((q) => ({
          id: q.id,
          label: q.label,
          category:
            q.category === 'Resume' || q.category === 'Portfolio' || q.category === 'Study'
              ? q.category
              : 'Link',
          url: sanitizeExternalUrl(q.url) ?? q.url,
        }))
    : DEFAULT_WORKSPACE.quickLinks;

  const sanitizedMissions = Array.isArray(input.completedMissions)
    ? input.completedMissions.filter((m) => typeof m === 'string')
    : [];

  return {
    version: 1,
    owner: 'Sudiksha',
    birthday: '2006-12-08',
    exportedAt: typeof input.exportedAt === 'string' ? input.exportedAt : new Date().toISOString(),
    hugKissCount: typeof input.hugKissCount === 'number' ? input.hugKissCount : 1,
    notes: sanitizedNotes,
    songs: sanitizedSongs,
    goals: sanitizedGoals,
    calendarNotes: sanitizedCalendarNotes,
    thaiGlItems: sanitizedThaiGlItems,
    profile: sanitizedProfile,
    learningItems: sanitizedLearningItems,
    quickLinks: sanitizedQuickLinks,
    unlockedSecrets: sanitizedSecrets,
    completedMissions: sanitizedMissions,
  };
}

function mergeById(primary, fallback) {
  const seen = new Set(primary.map((item) => item.id));
  const merged = [...primary];
  for (const item of fallback) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

export function mergeWorkspaces(primary, secondary) {
  return normalizeWorkspace({
    version: 1,
    owner: 'Sudiksha',
    birthday: '2006-12-08',
    exportedAt: new Date().toISOString(),
    hugKissCount: Math.max(primary.hugKissCount, secondary.hugKissCount),
    notes: mergeById(primary.notes, secondary.notes),
    songs: mergeById(primary.songs, secondary.songs),
    goals: mergeById(primary.goals, secondary.goals),
    calendarNotes: mergeById(primary.calendarNotes, secondary.calendarNotes),
    thaiGlItems: mergeById(primary.thaiGlItems, secondary.thaiGlItems),
    learningItems: mergeById(primary.learningItems, secondary.learningItems),
    quickLinks: mergeById(primary.quickLinks, secondary.quickLinks),
    profile: {
      headline: primary.profile.headline || secondary.profile.headline,
      city: primary.profile.city || secondary.profile.city,
      resumeUrl: primary.profile.resumeUrl || secondary.profile.resumeUrl,
      resumeSummary: primary.profile.resumeSummary || secondary.profile.resumeSummary,
      skills: Array.from(new Set([...primary.profile.skills, ...secondary.profile.skills])),
    },
    unlockedSecrets: Array.from(
      new Set([...primary.unlockedSecrets, ...secondary.unlockedSecrets])
    ),
    completedMissions: Array.from(
      new Set([...primary.completedMissions, ...secondary.completedMissions])
    ),
  });
}
