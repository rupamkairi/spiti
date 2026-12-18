import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@/convex/_generated/api";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Button from "@/components/editors/Buttons";
import { THEMES, useTheme } from "@/lib/theme";
import { initialOf, roleLabel, useDocumentTitle } from "@/lib/format";

export const Route = createFileRoute("/settings/")({
  component: SettingsPage,
});

function SettingsPage() {
  useDocumentTitle("Settings");
  const { preference, resolvedTheme, setPreference } = useTheme();
  const user = useQuery(api.functions.user.currentUser);
  const { signOut } = useAuthActions();
  const displayName =
    user?.nickname ?? user?.name ?? user?.username ?? "Someone at home";

  const activeTheme =
    THEMES.find((theme) => theme.id === resolvedTheme) ?? THEMES[0];
  const systemOn = preference === "system";

  return (
    <div className="space-y-10">
      <PageHeader
        title="Settings"
        description="Make Spiti feel at home. Appearance is remembered on this device."
      />

      <section aria-labelledby="appearance-heading" className="space-y-5">
        <div>
          <h2
            id="appearance-heading"
            className="font-display text-xl font-semibold"
          >
            Theme
          </h2>
          <p className="mt-1 text-sm text-base-content/65">
            Sets the house style. A room or folder with its own theme takes over
            while you are inside it.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-base-300/70 bg-base-100 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-base-200 text-base-content/65">
              <Icon name="monitor" size={18} />
            </span>
            <div>
              <p className="text-sm font-medium">Match system appearance</p>
              <p className="mt-0.5 text-xs leading-relaxed text-base-content/65">
                Follow your device's light or dark setting — Daylight for light,
                Dusk for dark.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            className="toggle toggle-primary shrink-0"
            checked={systemOn}
            onChange={(event) =>
              setPreference(event.target.checked ? "system" : activeTheme.id)
            }
            aria-label="Match system appearance"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {THEMES.map((theme) => {
            const selected =
              preference === theme.id ||
              (systemOn && resolvedTheme === theme.id);
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setPreference(theme.id)}
                aria-pressed={selected}
                className={`rounded-2xl border p-3 text-left transition-colors ${
                  selected
                    ? "border-primary bg-base-100 ring-1 ring-primary"
                    : "border-base-300/70 bg-base-100 hover:border-base-content/25"
                }`}
              >
                <div
                  data-theme={theme.id}
                  aria-hidden="true"
                  className="overflow-hidden rounded-xl border border-base-300/60 bg-base-100"
                >
                  <div className="flex h-[104px] flex-col">
                    <div className="flex items-center justify-between border-b border-base-300/60 px-3 py-2.5">
                      <span className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-md bg-primary" />
                        <span className="h-1.5 w-6 rounded-full bg-base-content/55" />
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-4 rounded-full bg-primary/60" />
                        <span className="h-1.5 w-4 rounded-full bg-base-content/20" />
                        <span className="h-1.5 w-4 rounded-full bg-base-content/15" />
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-center gap-2 px-4">
                      <span className="block h-2 w-1/2 rounded-full bg-base-content/75" />
                      <span className="block h-1.5 w-4/5 rounded-full bg-base-content/25" />
                      <span className="block h-1.5 w-3/5 rounded-full bg-base-content/15" />
                      <span className="mt-1 inline-flex h-4 w-14 items-center justify-center rounded-md bg-primary text-[7px] font-semibold text-primary-content">
                        New
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-start justify-between gap-2 px-1 pb-0.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-display text-base font-semibold">
                      {theme.name}
                      {systemOn && selected && (
                        <span className="rounded-full bg-base-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-base-content/65">
                          Auto
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-base-content/65">
                      {theme.blurb}
                    </p>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      selected
                        ? "border-primary bg-primary text-primary-content"
                        : "border-base-300 text-base-content/40"
                    }`}
                  >
                    {selected ? (
                      <Icon name="check" size={13} strokeWidth={2.25} />
                    ) : (
                      <Icon
                        name={theme.mode === "dark" ? "moon" : "sun"}
                        size={13}
                      />
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-base-content/65">
          Showing{" "}
          <span className="font-medium text-base-content/70">
            {activeTheme.name}
          </span>
          {systemOn
            ? ` — matched to your device's ${activeTheme.mode} mode.`
            : ". Pick another theme any time."}
        </p>
      </section>

      <section
        aria-labelledby="account-heading"
        className="space-y-4 border-t border-base-300/70 pt-8"
      >
        <div>
          <h2
            id="account-heading"
            className="font-display text-xl font-semibold"
          >
            Household
          </h2>
          <p className="mt-1 text-sm text-base-content/65">
            Who is home on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-base-300/70 bg-base-100 p-4">
          {user ? (
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-semibold text-primary">
                {initialOf(displayName)}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium">{displayName}</p>
                  <span className="rounded-full bg-base-200 px-2.5 py-0.5 text-xs font-medium text-base-content/65">
                    {roleLabel(user.role)}
                  </span>
                </div>
                {user.username && (
                  <p className="mt-0.5 truncate text-xs text-base-content/65">
                    {user.username}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="skeleton h-10 w-10 rounded-full" />
              <div className="space-y-1.5">
                <div className="skeleton h-3.5 w-28 rounded" />
                <div className="skeleton h-3 w-36 rounded" />
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/users" className="btn btn-outline gap-2">
              <Icon name="users" size={16} />
              Household profile
            </Link>
            <Button
              className="btn btn-outline gap-2"
              onClick={() => void signOut()}
            >
              <Icon name="logout" size={16} />
              Sign out
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
