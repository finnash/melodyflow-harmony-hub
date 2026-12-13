import { useEffect, useState } from "react";
import type { Track } from "./music";
import { applyQualityToUrl, isCellularDownloadBlocked } from "./audio-quality";
import { addOfflineTrackPref, getPrefs, removeOfflineTrackPref, usePrefs } from "./store";

const DB_NAME = "cadence-offline-v1";
const DB_VERSION = 1;
const STORE_AUDIO = "audio_blobs";

type StoredAudioRecord = {
  id: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  savedAt: number;
};

const activeDownloads = new Set<string>();
const downloadListeners = new Set<() => void>();

function notifyDownloadListeners() {
  for (const listener of downloadListeners) listener();
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("Offline storage unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open offline database"));
  });
}

async function putAudioRecord(record: StoredAudioRecord): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, "readwrite");
    tx.objectStore(STORE_AUDIO).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to store audio offline"));
  });
}

async function getAudioRecord(trackId: string): Promise<StoredAudioRecord | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return null;
  try {
    const db = await openOfflineDb();
    return await new Promise<StoredAudioRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, "readonly");
      const req = tx.objectStore(STORE_AUDIO).get(trackId);
      req.onsuccess = () => resolve((req.result as StoredAudioRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function deleteAudioRecord(trackId: string): Promise<void> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return;
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, "readwrite");
      tx.objectStore(STORE_AUDIO).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore cleanup failure */
  }
}

/**
 * Downloads audio directly into Cadence's private origin-scoped IndexedDB sandbox.
 * Files stay internal to Cadence and are never written to public device storage.
 */
export async function downloadTrackOffline(
  track: Track,
): Promise<{ ok: boolean; error?: string; sizeBytes?: number }> {
  if (typeof window === "undefined" || !track.url) {
    return { ok: false, error: "Track URL unavailable" };
  }
  if (activeDownloads.has(track.id)) {
    return { ok: false, error: "Download already in progress" };
  }

  const prefs = getPrefs();
  if (await isCellularDownloadBlocked(prefs.wifiOnly ?? true)) {
    return {
      ok: false,
      error: "Wi-Fi Only is active — connect to Wi-Fi or turn it off in Settings.",
    };
  }

  activeDownloads.add(track.id);
  notifyDownloadListeners();

  try {
    const downloadUrl = applyQualityToUrl(track.url, prefs.quality ?? "high");
    const res = await fetch(downloadUrl, { mode: "cors" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const blob = await res.blob();
    if (!blob || blob.size < 1024) {
      throw new Error("Empty audio response");
    }

    await putAudioRecord({
      id: track.id,
      blob,
      mimeType: blob.type || "audio/mp4",
      sizeBytes: blob.size,
      savedAt: Date.now(),
    });
    addOfflineTrackPref(track, blob.size);
    return { ok: true, sizeBytes: blob.size };
  } catch {
    return { ok: false, error: "Could not save offline. Check connection and try again." };
  } finally {
    activeDownloads.delete(track.id);
    notifyDownloadListeners();
  }
}

export async function removeTrackOffline(trackId: string): Promise<void> {
  await deleteAudioRecord(trackId);
  removeOfflineTrackPref(trackId);
}

export async function clearAllOfflineTracks(): Promise<void> {
  if (typeof window !== "undefined" && "indexedDB" in window) {
    try {
      const db = await openOfflineDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_AUDIO, "readwrite");
        tx.objectStore(STORE_AUDIO).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      /* ignore */
    }
  }
  for (const t of getPrefs().savedOffline ?? []) {
    removeOfflineTrackPref(t.id);
  }
}

/** Returns an internal app-only blob: URL if the track audio is cached locally in IndexedDB. */
export async function getOfflineAudioUrl(trackId: string): Promise<string | null> {
  const rec = await getAudioRecord(trackId);
  if (!rec?.blob) return null;
  return URL.createObjectURL(rec.blob);
}

export function isTrackSavedOffline(trackId: string): boolean {
  return (getPrefs().savedOffline ?? []).some((t) => t.id === trackId);
}

export function formatOfflineBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${mb.toFixed(1)} MB`;
}

export function useOfflineDownloads() {
  const { prefs } = usePrefs();
  const [, setTick] = useState(0);

  useEffect(() => {
    const onUpdate = () => setTick((t) => t + 1);
    downloadListeners.add(onUpdate);
    return () => {
      downloadListeners.delete(onUpdate);
    };
  }, []);

  const savedTracks = prefs.savedOffline ?? [];
  const savedIds = new Set(savedTracks.map((t) => t.id));
  const totalBytes = savedTracks.reduce((sum, t) => sum + (t.sizeBytes ?? 0), 0);

  return {
    savedTracks,
    savedIds,
    totalBytes,
    isDownloading: (id: string) => activeDownloads.has(id),
    isSaved: (id: string) => savedIds.has(id),
  };
}
