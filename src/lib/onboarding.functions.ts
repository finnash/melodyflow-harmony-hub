import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { LANGUAGES } from './music';
const ARTISTS = ['Arijit Singh', 'The Weeknd', 'Shreya Ghoshal', 'Taylor Swift', 'Diljit Dosanjh', 'Billie Eilish', 'A.R. Rahman', 'Dua Lipa', 'Anirudh Ravichander', 'Ed Sheeran', 'Badshah', 'SZA'];
export const getOnboardingVisuals = createServerFn({ method: 'GET' }).handler(async () => {
  const { searchArtists, search } = await import('./saavn.server');
  const [artists, languages] = await Promise.all([
    Promise.all(ARTISTS.map(async name => {
      const results = await searchArtists(name).catch(() => []);
      const match = results.find(artist => artist.name.toLowerCase().replace(/[^a-z]/g, '') === name.toLowerCase().replace(/[^a-z]/g, ''));
      return { name, image: match?.image || '', id: match?.id || name };
    })),
    Promise.all(LANGUAGES.map(async language => {
      const tracks = await search(`${language.id} hits`, 4).catch(() => []);
      return { id: language.id, image: tracks[0]?.image || '', covers: tracks.map(track => ({ title: track.title, image: track.image })) };
    })),
  ]);
  return { artists, languages };
});
export const searchOnboardingArtists = createServerFn({ method: 'GET' })
  .inputValidator((input: { q: string }) => z.object({ q: z.string().trim().min(2).max(60) }).parse(input))
  .handler(async ({ data }) => {
    const { searchArtists } = await import('./saavn.server');
    return searchArtists(data.q).then(artists => artists.slice(0, 12)).catch(() => []);
  });
