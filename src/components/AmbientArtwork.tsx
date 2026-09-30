import { usePlayer } from "@/lib/player";

export function AmbientArtwork() {
  const { current } = usePlayer();
  if (!current?.image) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[34rem] overflow-hidden opacity-45" aria-hidden>
      <img
        key={current.id}
        src={current.image}
        alt=""
        className="ambient-art absolute -right-[8%] -top-40 size-[34rem] max-w-none rounded-full object-cover opacity-30 blur-3xl"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/80 to-background" />
    </div>
  );
}