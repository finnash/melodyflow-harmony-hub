import { Link, useRouterState } from "@tanstack/react-router";
import { Compass, Home, Library, User } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", Icon: Home, id: "home" },
  { to: "/search", label: "Explore", Icon: Compass, id: "explore" },
  { to: "/library", label: "Library", Icon: Library, id: "library" },
  { to: "/profile", label: "Profile", Icon: User, id: "profile" },
] as const;

export function TabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Home screen navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 px-2 pt-2 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur-md transition-colors duration-300"
      style={{
        background: "var(--cadence-tab-bg, rgba(182, 193, 210, 0.90))",
        borderTop: "1px solid var(--cadence-tab-border, rgba(255, 255, 255, 0.25))",
      }}
    >
      {TABS.map(({ to, label, Icon, id }) => {
        const active =
          to === "/"
            ? pathname === "/"
            : pathname === to || pathname.startsWith(`${to}/`);

        return (
          <Link
            key={to}
            to={to}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 py-0.5 transition-all active:scale-90"
            style={{
              color: active
                ? "var(--cadence-tab-active, #1D2C43)"
                : "var(--cadence-tab-inactive, #4B5B73)",
            }}
          >
            <Icon
              className={`h-[18px] w-[18px] ${active && id === "home" ? "fill-current" : ""}`}
            />
            <span
              className={`text-[9.5px] tracking-tight ${
                active ? "font-bold" : "font-medium"
              }`}
            >
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
