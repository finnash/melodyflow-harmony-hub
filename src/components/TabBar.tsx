import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Library, Search, User } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/search", label: "Explore", Icon: Search },
  { to: "/library", label: "Library", Icon: Library },
  { to: "/profile", label: "Profile", Icon: User },
] as const;

/** Frosted edge-to-edge bottom tab bar, matching the AI Studio Cadence design. */
export function TabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav
      aria-label="Primary"
      className="shell-footer fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md transition-colors duration-300"
      style={{ paddingBottom: "max(0.9rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 px-2 pt-2">
        {TABS.map(({ to, label, Icon }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <li key={to}>
              <Link
                to={to}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className="flex flex-col items-center justify-center gap-0.5 py-0.5 transition-all active:scale-90"
                style={{
                  color: active
                    ? "var(--cadence-tab-active, #1C314D)"
                    : "var(--cadence-tab-inactive, #3C4B63)",
                }}
              >
                <Icon
                  className={`size-[22px] ${active && to === "/" ? "fill-current" : ""}`}
                  aria-hidden
                />
                <span className={`text-[11.5px] tracking-tight ${active ? "font-bold" : "font-medium"}`}>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
