import { usePlayer } from "@/lib/player";

/** Public track metadata only. Never expose sessions, friends or profile details. */
export function PlaybackActivityBridge() {
  const { current, playing, loading, position, duration } = usePlayer();
  return <span
    id="cadence-playback-activity"
    hidden
    aria-hidden="true"
    data-version="1"
    data-track-id={current?.id ?? ""}
    data-title={current?.title ?? ""}
    data-artist={current?.artist ?? ""}
    data-album={current?.album ?? ""}
    data-artwork={current?.image ?? ""}
    data-playing={String(playing)}
    data-loading={String(loading)}
    data-position={Number.isFinite(position) ? position : 0}
    data-duration={Number.isFinite(duration) ? duration : 0}
  />;
}