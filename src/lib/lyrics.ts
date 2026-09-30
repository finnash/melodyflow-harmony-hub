export type LyricLine = {
  time: number;
  text: string;
};

const TIMESTAMP = /\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g;

export function parseLrc(input: string): LyricLine[] {
  const parsed: Array<LyricLine & { order: number }> = [];

  input.split(/\r?\n/).forEach((rawLine, order) => {
    const stamps = [...rawLine.matchAll(TIMESTAMP)];
    if (!stamps.length) return;
    const text = rawLine.replace(TIMESTAMP, "").trim();
    if (!text) return;

    stamps.forEach((stamp) => {
      const minutes = Number(stamp[1]);
      const seconds = Number(stamp[2]);
      const time = minutes * 60 + seconds;
      if (Number.isFinite(time)) parsed.push({ time, text, order });
    });
  });

  return parsed
    .sort((a, b) => a.time - b.time || a.order - b.order)
    .map(({ time, text }) => ({ time, text }));
}

export function activeLyricIndex(lines: LyricLine[], position: number) {
  let low = 0;
  let high = lines.length - 1;
  let active = -1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const line = lines[middle];
    if (!line) break;
    if (line.time <= position) {
      active = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return active;
}