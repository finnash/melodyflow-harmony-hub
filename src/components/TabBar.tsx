import { Link } from "@tanstack/react-router";
import { Home, Search, Zap, Library, UserRound } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/search", label: "Search", Icon: Search },
  { to: "/shorts", label: "Shorts", Icon: Zap },
  { to: "/library", label: "Library", Icon: Library },
  { to: "/profile", label: "Profile", Icon: UserRound },
] as const;

export function TabBar() {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-3 bottom-3 z-40 overflow-hidden rounded-2xl border border-hairline bg-surface/80 shadow-player backdrop-blur-2xl md:left-1/2 md:right-auto md:bottom-5 md:w-[34rem] md:-translate-x-1/2"
      style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5 px-1 pt-1">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground transition-[color,background-color,transform] duration-200 active:scale-95"
              activeProps={{ className: "bg-primary/10 text-primary" }}
            >
              <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden />
              <span className="text-[10px] font-semibold">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
