import type { StreamingQuality } from "./store";

/**
 * Rewrites JioSaavn CDN MP4 bitrate suffixes to honor Streaming Fidelity:
 * - standard -> 96 kbps AAC (Data Saver)
 * - high     -> 160 kbps AAC (Balanced)
 * - lossless -> max CDN stream provided by server (320 kbps AAC where available)
 */
export function applyQualityToUrl(url: string, quality: StreamingQuality = "high"): string {
  if (!url) return url;
  if (quality === "standard") {
    return url.replace(/_(160|320)\.mp4($|\?)/, "_96.mp4$2");
  }
  if (quality === "high") {
    return url.replace(/_(96|320)\.mp4($|\?)/, "_160.mp4$2");
  }
  return url;
}

/**
 * Checks whether downloads should be blocked because "Download on Wi-Fi Only"
 * is active and the device is currently on a metered cellular connection.
 */
export async function isCellularDownloadBlocked(wifiOnly: boolean): Promise<boolean> {
  if (!wifiOnly || typeof window === "undefined") return false;
  try {
    const { Network } = await import("@capacitor/network");
    const status = await Network.getStatus();
    if (status.connected && status.connectionType === "cellular") {
      return true;
    }
  } catch {
    /* Fall back to Web NetworkInformation API */
  }
  const nav = navigator as Navigator & {
    connection?: { type?: string; effectiveType?: string };
  };
  if (nav.connection?.type === "cellular") {
    return true;
  }
  return false;
}
