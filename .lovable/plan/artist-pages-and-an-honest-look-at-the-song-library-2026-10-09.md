# Artist pages and an honest look at the song library

## Why Despacito and Shape of You are missing (tested today)
Searching our music source for "Shape of You Ed Sheeran" and "Despacito Luis Fonsi" brings back only covers, remixes and karaoke versions. The original recordings are not in the source at all. Their labels (Universal, Warner) don't license these songs to this catalogue in our region. Searching harder can't fix this, because the songs simply aren't there to find.

Estimated coverage (rough numbers, not exact):
- Latest Bollywood, Punjabi and South Indian releases: about 95-99%
- Global hits from Sony-distributed artists: decent
- Global hits from Universal and Warner (Ed Sheeran, Luis Fonsi, Taylor Swift, many others): often missing or covers only
- All recorded music in the world: well under 50%

No free source has 100% of songs. That takes paid licensing, which is the planned later change to the one catalogue file.

## What to build

### 1. Artist page (`/artist/$artistId`)
Layout follows Spotify and YouTube Music:
```text
[ blurred artist photo backdrop ]
  Round artist photo
  Artist Name            (large heading)
  Songs count · language
  [ Play ]  [ Shuffle ]
Popular        top 10 songs, using the existing song row
Latest releases   row of album covers you scroll sideways
Albums            row of album covers you scroll sideways
All songs         full list, loads more as you scroll
```
- On a phone it's one column. On a computer the header sits on the left and the songs on the right.
- The page loads instantly with grey placeholder blocks, and songs fill in as they arrive.

### 2. Ways to open it
- Tap the artist name on any song row, in the player, or in the mini player.
- Artist results appear at the top of Search as round photos.

### 3. Honest "not found" handling
- If a search only finds covers, show a quiet note: "Original not available in Cadence yet."
- Add a small, hidden-from-users log of searches that find no originals, so we can see which songs are missing most often.

## Technical
- `saavn.server.ts`: `artistDetails(id, page)` uses `artist.getArtistPageDetails` (top songs, albums, paginated songs). `searchArtists(q)` uses `autocomplete.get`. Both cached for 10 minutes.
- Add the artist ID to `Track` (`artistId?`) from `artistMap.primary_artists[0].id`.
- `music.functions.ts`: `getArtist` server function. The route loader uses `ensureQueryData`, and more songs load as the user scrolls.
- Cover detection: if the title matches but the artist doesn't, mark the result as a cover. A `missing_originals` table records the query and the time it was searched.
- The new route gets its own page title and preview tags.
