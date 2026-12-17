import {
  Link,
  Outlet,
  createRootRoute,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useEffect } from "react";
import { api } from "@/convex/_generated/api";
import Icon from "@/components/ui/Icon";
import { initialOf, roleLabel } from "@/lib/format";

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
    <div className="min-h-screen bg-base-100 text-base-content lg:flex">
      <Sidebar />
      <MobileHeader />
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-5xl px-5 pb-16 pt-6 sm:px-8 lg:px-12 lg:pb-20 lg:pt-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function navItemClass(active: boolean): string {
  return [
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
    active
      ? "border border-base-300/70 bg-base-100 text-base-content"
      : "border border-transparent text-base-content/65 hover:bg-base-100/60 hover:text-base-content",
  ].join(" ");
}

function Brand() {
  return (
    <Link to="/" className="-m-1 inline-flex items-center gap-3 rounded-xl p-1">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-content">
        <Icon name="home" size={18} strokeWidth={2} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-bold tracking-[-0.02em]">
          Spiti
        </span>
        <span className="mt-1 text-[11px] font-medium text-base-content/65">
          House commons
        </span>
      </span>
    </Link>
  );
}

function useNavState() {
  const location = useLocation();
  const pathname = location.pathname;
  const hall = useQuery(api.functions.folder.getHallRoom);
  const hallId = hall?._id;
  const hallActive =
    pathname === "/" || (!!hallId && pathname === `/rooms/${hallId}`);
  const roomsActive =
    pathname === "/rooms" || (pathname.startsWith("/rooms/") && !hallActive);
  const objectsActive = pathname.startsWith("/objects");
  const usersActive = pathname.startsWith("/users");
  const settingsActive = pathname.startsWith("/settings");

  return {
    hall,
    hallActive,
    roomsActive,
    objectsActive,
    usersActive,
    settingsActive,
  };
}

function Sidebar() {
  const {
    hall,
    hallActive,
    roomsActive,
    objectsActive,
    usersActive,
    settingsActive,
  } = useNavState();
  const user = useQuery(api.functions.user.currentUser);
  const { signOut } = useAuthActions();
  const displayName =
    user?.nickname ?? user?.name ?? user?.username ?? "Signed in";

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-8 border-r border-base-300/70 bg-base-200/50 px-4 py-5 lg:flex">
      <div className="px-1">
        <Brand />
      </div>

      <nav aria-label="Main" className="flex flex-col gap-1">
        {hall ? (
          <Link
            to="/rooms/$roomId"
            params={{ roomId: hall._id }}
            className={navItemClass(hallActive)}
            aria-current={hallActive ? "page" : undefined}
          >
            <Icon name="home" size={18} />
            Hall
          </Link>
        ) : (
          <Link
            to="/"
            className={navItemClass(hallActive)}
            aria-current={hallActive ? "page" : undefined}
          >
            <Icon name="home" size={18} />
            Hall
          </Link>
        )}
        <Link
          to="/rooms"
          className={navItemClass(roomsActive)}
          aria-current={roomsActive ? "page" : undefined}
        >
          <Icon name="door" size={18} />
          Rooms
        </Link>
        <Link
          to="/objects"
          className={navItemClass(objectsActive)}
          aria-current={objectsActive ? "page" : undefined}
        >
          <Icon name="image" size={18} />
          Objects
        </Link>
        <Link
          to="/users"
          className={navItemClass(usersActive)}
          aria-current={usersActive ? "page" : undefined}
        >
          <Icon name="users" size={18} />
          Users
        </Link>
      </nav>

      <div className="mt-auto space-y-3">
        <Link
          to="/settings"
          className={navItemClass(settingsActive)}
          aria-current={settingsActive ? "page" : undefined}
        >
          <Icon name="settings" size={18} />
          Settings
        </Link>
        <div className="flex items-center gap-3 rounded-xl border border-base-300/70 bg-base-100 p-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-semibold text-primary">
            {initialOf(displayName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{displayName}</p>
            <p className="truncate text-xs text-base-content/65">
              {roleLabel(user?.role)}
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content"
            >
              <Icon name="logout" size={16} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

function MobileHeader() {
  const {
    hall,
    hallActive,
    roomsActive,
    objectsActive,
    usersActive,
    settingsActive,
  } = useNavState();
  const { signOut } = useAuthActions();

  const pillClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-primary/10 text-primary"
        : "text-base-content/65 hover:bg-base-200 hover:text-base-content"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-base-300/70 bg-base-100 lg:hidden">
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
        <Brand />
        <div className="flex items-center gap-1">
          <Link
            to="/settings"
            aria-label="Settings"
            aria-current={settingsActive ? "page" : undefined}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              settingsActive
                ? "bg-primary/10 text-primary"
                : "text-base-content/65 hover:bg-base-200 hover:text-base-content"
            }`}
          >
            <Icon name="settings" size={18} />
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content"
          >
            <Icon name="logout" size={18} />
          </button>
        </div>
      </div>
      <nav
        aria-label="Main"
        className="flex items-center gap-1 overflow-x-auto px-3 pb-2"
      >
        {hall ? (
          <Link
            to="/rooms/$roomId"
            params={{ roomId: hall._id }}
            className={pillClass(hallActive)}
            aria-current={hallActive ? "page" : undefined}
          >
            <Icon name="home" size={16} />
            Hall
          </Link>
        ) : (
          <Link
            to="/"
            className={pillClass(hallActive)}
            aria-current={hallActive ? "page" : undefined}
          >
            <Icon name="home" size={16} />
            Hall
          </Link>
        )}
        <Link
          to="/rooms"
          className={pillClass(roomsActive)}
          aria-current={roomsActive ? "page" : undefined}
        >
          <Icon name="door" size={16} />
          Rooms
        </Link>
        <Link
          to="/objects"
          className={pillClass(objectsActive)}
          aria-current={objectsActive ? "page" : undefined}
        >
          <Icon name="image" size={16} />
          Objects
        </Link>
        <Link
          to="/users"
          className={pillClass(usersActive)}
          aria-current={usersActive ? "page" : undefined}
        >
          <Icon name="users" size={16} />
          Users
        </Link>
      </nav>
    </header>
  );
}
