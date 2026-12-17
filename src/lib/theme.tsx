import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const THEMES = [
  {
    id: "daylight",
    name: "Daylight",
    blurb: "Warm paper with deep green ink.",
    mode: "light",
  },
  {
    id: "fjord",
    name: "Fjord",
    blurb: "Cool mist with cobalt accents.",
    mode: "light",
  },
  {
    id: "dusk",
    name: "Dusk",
    blurb: "Lamplight on dark timber.",
    mode: "dark",
  },
  {
    id: "pine",
    name: "Pine",
    blurb: "A quiet forest after dark.",
    mode: "dark",
  },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type ThemePreference = ThemeId | "system";

const STORAGE_KEY = "spiti.theme";
const DEFAULT_THEME: ThemeId = "daylight";
const SYSTEM_DARK_THEME: ThemeId = "dusk";

function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

function readPreference(): ThemePreference {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "system" || isThemeId(stored)) return stored;
  } catch {
    // Storage can be unavailable in private modes; fall back to the default.
  }
  return DEFAULT_THEME;
}

export function resolveTheme(preference: ThemePreference): ThemeId {
  if (preference !== "system") return preference;
  if (typeof window === "undefined") return DEFAULT_THEME;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? SYSTEM_DARK_THEME
    : DEFAULT_THEME;
}

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ThemeId;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    readPreference(),
  );
  const [resolvedTheme, setResolvedTheme] = useState<ThemeId>(() =>
    resolveTheme(readPreference()),
  );

  useEffect(() => {
    const apply = () => {
      setResolvedTheme(resolveTheme(preference));
    };
    apply();
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    const theme = THEMES.find((item) => item.id === resolvedTheme);
    root.style.colorScheme = theme?.mode ?? "light";
  }, [resolvedTheme]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures; the theme still applies for this session.
    }
  }, []);

  const value = useMemo(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside a ThemeProvider");
  }
  return context;
}
