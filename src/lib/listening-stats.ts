import type { Prefs } from "./store";

export interface TopWeeklyArtistMetric {
  name: string;
  artistId?: string;
  image?: string;
  seconds: number;
  hoursLabel: string;
}

export interface ProfileListeningMetrics {
  monthSeconds: number;
  monthHoursLabel: string;
  streakDays: number;
  likedCount: number;
  topWeeklyArtist: TopWeeklyArtistMetric | null;
}

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, delta: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function formatHours(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const hours = safe / 3600;
  return `${hours.toFixed(1)}h`;
}

/**
 * Computes real listening analytics from local playback telemetry (`listeningStats.daily`),
 * playback history (`history`), and liked tracks (`library`):
 * - `monthHoursLabel`: total seconds listened in the current local calendar month.
 * - `streakDays`: consecutive local days ending today (or yesterday) with listening activity.
 * - `likedCount`: current count of liked tracks.
 * - `topWeeklyArtist`: artist with the most listening time across the trailing 7 days.
 */
export function computeProfileMetrics(
  prefs: Prefs,
  now: Date = new Date(),
): ProfileListeningMetrics {
  const daily = prefs.listeningStats?.daily ?? {};
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-`;

  let monthSeconds = 0;
  for (const [dayKey, bucket] of Object.entries(daily)) {
    if (dayKey.startsWith(monthPrefix)) {
      monthSeconds += Math.max(0, bucket?.seconds ?? 0);
    }
  }

  // Collect every local date key that had listening activity (bucket > 0s or history event)
  const activeDates = new Set<string>();
  for (const [dayKey, bucket] of Object.entries(daily)) {
    if ((bucket?.seconds ?? 0) > 0 || Object.keys(bucket?.artists ?? {}).length > 0) {
      activeDates.add(dayKey);
    }
  }
  for (const h of prefs.history ?? []) {
    if (typeof h?.at === "number" && h.at > 0) {
      activeDates.add(toLocalDateKey(new Date(h.at)));
    }
  }

  // Streak counts consecutive days starting at today (or yesterday if today hasn't started yet)
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = toLocalDateKey(addDays(now, -1));
  let streakDays = 0;
  if (activeDates.has(todayKey) || activeDates.has(yesterdayKey)) {
    let cursor = activeDates.has(todayKey) ? now : addDays(now, -1);
    while (activeDates.has(toLocalDateKey(cursor))) {
      streakDays += 1;
      cursor = addDays(cursor, -1);
      if (streakDays > 3650) break;
    }
  }

  // Trailing 7-day Top Artist aggregation
  const weekTotals = new Map<
    string,
    { name: string; seconds: number; image?: string; artistId?: string }
  >();
  for (let offset = 0; offset < 7; offset += 1) {
    const key = toLocalDateKey(addDays(now, -offset));
    const bucket = daily[key];
    if (!bucket?.artists) continue;
    for (const [artistKey, entry] of Object.entries(bucket.artists)) {
      if (!entry?.name) continue;
      const existing = weekTotals.get(artistKey);
      if (existing) {
        existing.seconds += Math.max(0, entry.seconds ?? 0);
        if (!existing.image && entry.image) existing.image = entry.image;
        if (!existing.artistId && entry.artistId) existing.artistId = entry.artistId;
      } else {
        weekTotals.set(artistKey, {
          name: entry.name,
          seconds: Math.max(0, entry.seconds ?? 0),
          ...(entry.image ? { image: entry.image } : {}),
          ...(entry.artistId ? { artistId: entry.artistId } : {}),
        });
      }
    }
  }

  // Fallback to history from the past 7 days if user played songs before telemetry accrued seconds
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  for (const h of prefs.history ?? []) {
    if (!h?.track || h.at < sevenDaysAgoMs) continue;
    const leadName = h.track.artists?.[0]?.name || h.track.artist.split(",")[0]?.trim();
    if (!leadName) continue;
    const key = leadName.toLowerCase();
    if (!weekTotals.has(key)) {
      const leadId = h.track.artistId || h.track.artists?.[0]?.id;
      weekTotals.set(key, {
        name: leadName,
        seconds: 0,
        ...(h.track.image ? { image: h.track.image } : {}),
        ...(leadId ? { artistId: leadId } : {}),
      });
    }
  }

  let topWeeklyArtist: TopWeeklyArtistMetric | null = null;
  for (const candidate of weekTotals.values()) {
    if (!topWeeklyArtist || candidate.seconds > topWeeklyArtist.seconds) {
      topWeeklyArtist = {
        name: candidate.name,
        ...(candidate.artistId ? { artistId: candidate.artistId } : {}),
        ...(candidate.image ? { image: candidate.image } : {}),
        seconds: candidate.seconds,
        hoursLabel: formatHours(candidate.seconds),
      };
    }
  }

  return {
    monthSeconds,
    monthHoursLabel: formatHours(monthSeconds),
    streakDays,
    likedCount: (prefs.library ?? []).length,
    topWeeklyArtist,
  };
}
