import { Link } from "@tanstack/react-router";
import { Compass, Home, Library, UserRound } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/search", label: "Explore", Icon: Compass },
  { to: "/library", label: "Library", Icon: Library },
  { to: "/profile", label: "Profile", Icon: UserRound },
] as const;

export function TabBar() {
  return (
    <nav
      aria-label="Primary"
      className="shell-footer fixed inset-x-3 bottom-3 z-40 overflow-hidden rounded-2xl border lg:left-1/2 lg:right-auto lg:bottom-5 lg:w-[36rem] lg:-translate-x-1/2"
      style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 px-1 pt-1">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground transition-[color,background-color,transform] duration-200 active:scale-95"
              activeProps={{ className: "bg-primary/12 text-primary" }}
            >
              <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden />
              <span className="text-[10.5px] font-semibold">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
