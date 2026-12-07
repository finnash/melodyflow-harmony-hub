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
      className="shell-footer fixed inset-x-3 bottom-3 z-40 overflow-hidden rounded-2xl border backdrop-blur-md lg:left-1/2 lg:right-auto lg:bottom-5 lg:w-[36rem] lg:-translate-x-1/2"
      style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 px-1 pt-1">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[var(--cadence-tab-inactive,#3C4B63)] transition-[color,background-color,transform] duration-200 active:scale-95"
              activeProps={{
                className:
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl bg-white/20 font-semibold text-[var(--cadence-tab-active,#1C314D)]",
              }}
            >
              <Icon className="size-[21px]" strokeWidth={2} aria-hidden />
              <span className="text-[10.5px] font-semibold">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
