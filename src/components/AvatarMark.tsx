import { Music2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function AvatarMark({ src, name, state, size = "md" }: { src?: string | null | undefined; name: string; state?: "online" | "idle" | "offline"; size?: "sm" | "md" | "lg" }) {
  const sizes = size === "lg" ? "size-24" : size === "sm" ? "size-10" : "size-14";
  return <span className="relative shrink-0"><span className={cn("grid overflow-hidden rounded-full border border-hairline bg-surface-raised", sizes)}>{src ? <img src={src} alt={`${name} avatar`} className="size-full object-cover" /> : <span className="grid size-full place-items-center"><Music2 className="size-1/3 text-primary" /></span>}</span>{state ? <span className={cn("absolute bottom-0 right-0 size-3.5 rounded-full border-[3px] border-background", state === "online" ? "bg-emerald-500" : state === "idle" ? "bg-primary" : "bg-muted-foreground")} aria-label={state} /> : null}</span>;
}