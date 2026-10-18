import { Music2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function AvatarMark({ src, name, state, size = "md" }: { src?: string | null | undefined; name: string; state?: "online" | "idle" | "offline"; size?: "sm" | "md" | "lg" }) {
  const sizes = size === "lg" ? "size-24" : size === "sm" ? "size-10" : "size-14";
  return <span className="relative inline-block shrink-0 align-middle"><span className={cn("grid overflow-hidden rounded-full border bg-surface-raised",sizes,state==="online"?"border-presence-online shadow-presence-online":state==="idle"?"border-primary":"border-hairline")}>{src ? <img src={src} alt={`${name} avatar`} className="size-full object-cover" /> : <span className="grid size-full place-items-center"><Music2 className="size-1/3 text-primary" /></span>}</span>{state ? <span className={cn("absolute bottom-0 right-0 grid size-4 place-items-center rounded-full border-[3px] border-background", state === "online" ? "bg-presence-online" : state === "idle" ? "bg-primary" : "bg-muted-foreground")} aria-label={state}><span className={cn("size-1 rounded-full bg-background",state==="offline"&&"hidden")}/></span> : null}</span>;
}