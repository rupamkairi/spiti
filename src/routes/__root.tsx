import {
  Link,
  Outlet,
  createRootRoute,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import Icon from "@/components/ui/Icon";
import {
  ContainerThemeProvider,
  useContainerTheme,
} from "@/components/theme/ContainerThemeProvider";
import { initialOf, roleLabel } from "@/lib/format";
import { customThemeStyle } from "@/lib/containerTheme";
import { useTheme } from "@/lib/theme";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading) return;
    const isAuthPage = location.pathname.startsWith("/auth");

    if (!isAuthenticated && !isAuthPage) {
      void navigate({ to: "/auth" });
    }
    if (isAuthenticated && isAuthPage) {
      void navigate({ to: "/" });
    }
  }, [isLoading, isAuthenticated, location.pathname, navigate]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-base-100">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  const isAuthPage = location.pathname.startsWith("/auth");

  if (isAuthPage) {
    return <Outlet />;
  }

  return (
    <ContainerThemeProvider>
      <AppShell />
    </ContainerThemeProvider>
  );
}

function AppShell() {
  const containerTheme = useContainerTheme();
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dusk" ? "dark" : "light";

  const custom = containerTheme?.kind === "custom" ? containerTheme : null;
  const presetId =
    containerTheme?.kind === "preset" ? containerTheme.id : undefined;
  const style = custom
    ? customThemeStyle({
        base: custom.config.base,
        accent: custom.config.accent,
        mode,
        backgroundUrl: custom.backgroundUrl,
        variant: "page",
      })
    : undefined;

  return (
    <div
      id="app-shell"
      className="container-surface min-h-screen text-base-content"
      data-container-theme={custom ? "custom" : presetId}
      style={style}
    >
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-7 sm:px-8 sm:pt-10 lg:px-10">
        <Outlet />
      </main>
    </div>
  );
}

function navLinkClass(active: boolean): string {
  return [
    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    active
      ? "bg-primary/10 text-primary"
      : "text-base-content/65 hover:bg-base-200/70 hover:text-base-content",
  ].join(" ");
}

function settingsLinkClass(active: boolean): string {
  return [
    "flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
    active
      ? "bg-primary/10 text-primary"
      : "text-base-content/65 hover:bg-base-200/70 hover:text-base-content",
  ].join(" ");
}

function mobileSettingsLinkClass(active: boolean): string {
  return [
    "flex h-11 w-11 items-center justify-center rounded-xl transition-colors",
    active
      ? "bg-primary/10 text-primary"
      : "text-base-content/75 hover:bg-base-200/70 hover:text-base-content",
  ].join(" ");
}

function mobileNavLinkClass(active: boolean): string {
  return [
    "flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition-colors",
    active
      ? "bg-primary/10 text-primary"
      : "text-base-content/75 hover:bg-base-200/70 hover:text-base-content",
  ].join(" ");
}

function Brand() {
  return (
    <Link to="/" className="-m-1 inline-flex items-center gap-3 rounded-xl p-1">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-content">
        <Icon name="home" size={18} strokeWidth={2} />
      </span>
      <span className="font-display text-xl font-bold tracking-[-0.02em]">
        Spiti
      </span>
    </Link>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-semibold text-primary">
      {initialOf(name)}
    </span>
  );
}

function useNavState() {
  const location = useLocation();
  const pathname = location.pathname;
  const hall = useQuery(api.functions.folder.getHallRoom);
  const hallId = hall?._id;
  const hallActive =
    pathname === "/" || (!!hallId && pathname === `/rooms/${hallId}`);
  const usersActive = pathname.startsWith("/users");
  const settingsActive = pathname.startsWith("/settings");

  return {
    hall,
    hallActive,
    usersActive,
    settingsActive,
  };
}

function HallLink({
  hallId,
  className,
  active,
  showIcon = false,
  iconSize = 16,
  onNavigate,
}: {
  hallId: Id<"folders"> | undefined;
  className: string;
  active: boolean;
  showIcon?: boolean;
  iconSize?: number;
  onNavigate?: () => void;
}) {
  const content = (
    <>
      {showIcon && <Icon name="home" size={iconSize} />}
      Hall
    </>
  );

  if (hallId) {
    return (
      <Link
        to="/rooms/$roomId"
        params={{ roomId: hallId }}
        className={className}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
      >
        {content}
      </Link>
    );
  }

  return (
    <Link
      to="/"
      className={className}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
    >
      {content}
    </Link>
  );
}

function SiteHeader() {
  const { hall, hallActive, usersActive, settingsActive } = useNavState();
  const location = useLocation();
  const user = useQuery(api.functions.user.currentUser);
  const { signOut } = useAuthActions();
  const [menuOpen, setMenuOpen] = useState(false);
  const displayName =
    user?.nickname ?? user?.name ?? user?.username ?? "Someone at home";

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b border-base-300/60 bg-base-100/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8 lg:px-10">
        <Brand />
        <div className="flex items-center gap-2 md:gap-3">
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            <HallLink
              hallId={hall?._id}
              className={navLinkClass(hallActive)}
              active={hallActive}
            />
            <Link
              to="/users"
              className={navLinkClass(usersActive)}
              aria-current={usersActive ? "page" : undefined}
            >
              Household
            </Link>
            <Link
              to="/settings"
              className={settingsLinkClass(settingsActive)}
              aria-current={settingsActive ? "page" : undefined}
              aria-label="Settings"
              title="Settings"
            >
              <Icon name="settings" size={18} />
            </Link>
          </nav>
          <div className="hidden items-center gap-2 border-l border-base-300/60 pl-3 md:flex">
            <span className="flex items-center gap-2 text-sm text-base-content/65">
              <Avatar name={displayName} />
              <span className="max-w-28 truncate">{displayName}</span>
            </span>
            {user && (
              <button
                type="button"
                onClick={() => void signOut()}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content"
              >
                <Icon name="logout" size={17} />
              </button>
            )}
          </div>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((value) => !value)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-base-300/70 px-3.5 text-sm font-medium text-base-content/75 transition-colors hover:bg-base-200/70 hover:text-base-content md:hidden"
          >
            <Icon name={menuOpen ? "x" : "menu"} size={18} />
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="site-menu"
          aria-label="Main menu"
          className="max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-t border-base-300/60 bg-base-100 px-5 pb-5 pt-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <HallLink
              hallId={hall?._id}
              className={mobileNavLinkClass(hallActive)}
              active={hallActive}
              showIcon
              iconSize={18}
              onNavigate={closeMenu}
            />
            <Link
              to="/users"
              className={mobileNavLinkClass(usersActive)}
              aria-current={usersActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <Icon name="users" size={18} />
              Household
            </Link>
            <Link
              to="/settings"
              className={mobileSettingsLinkClass(settingsActive)}
              aria-current={settingsActive ? "page" : undefined}
              aria-label="Settings"
              title="Settings"
              onClick={closeMenu}
            >
              <Icon name="settings" size={18} />
            </Link>
            <div className="mt-3 flex items-center gap-3 border-t border-base-300/60 pt-4">
              <Avatar name={displayName} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{displayName}</p>
                <p className="truncate text-xs text-base-content/65">
                  {roleLabel(user?.role)}
                </p>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    void signOut();
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content"
                >
                  <Icon name="logout" size={17} />
                  Sign out
                </button>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
