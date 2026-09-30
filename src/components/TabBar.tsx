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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-background/95 backdrop-blur-xl md:left-1/2 md:right-auto md:bottom-5 md:w-[34rem] md:-translate-x-1/2 md:rounded-xl md:border md:shadow-lift"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="flex flex-col items-center gap-1 py-2.5 text-muted-foreground transition-colors"
              activeProps={{ className: "text-primary" }}
            >
              <Icon className="size-[21px]" strokeWidth={1.75} aria-hidden />
              <span className="text-[10.5px] font-medium tracking-wide">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
