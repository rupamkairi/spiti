import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  appliedThemesEqual,
  type AppliedContainerTheme,
} from "@/lib/containerTheme";

type ContainerThemeContextValue = {
  theme: AppliedContainerTheme | undefined;
  setTheme: (theme: AppliedContainerTheme | undefined) => void;
};

const ContainerThemeContext = createContext<ContainerThemeContextValue | null>(
  null,
);

export function ContainerThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppliedContainerTheme | undefined>(
    undefined,
  );

  const setTheme = useCallback((next: AppliedContainerTheme | undefined) => {
    setThemeState((previous) =>
      appliedThemesEqual(previous, next) ? previous : next,
    );
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return (
    <ContainerThemeContext.Provider value={value}>
      {children}
    </ContainerThemeContext.Provider>
  );
}

/** The palette currently applied by the open room or folder, if any. */
export function useContainerTheme(): AppliedContainerTheme | undefined {
  const context = useContext(ContainerThemeContext);
  if (!context) {
    throw new Error(
      "useContainerTheme must be used inside a ContainerThemeProvider",
    );
  }
  return context.theme;
}

/**
 * Applies the container's palette to the whole app shell while the calling
 * room/folder view is mounted. Pass `null` while the container is still
 * loading to keep the outgoing palette until the new one is known.
 */
export function useApplyContainerTheme(
  theme: AppliedContainerTheme | undefined | null,
) {
  const context = useContext(ContainerThemeContext);
  if (!context) {
    throw new Error(
      "useApplyContainerTheme must be used inside a ContainerThemeProvider",
    );
  }
  const setTheme = context.setTheme;

  useLayoutEffect(() => {
    if (theme === null) return;
    setTheme(theme);
  }, [theme, setTheme]);

  useLayoutEffect(() => {
    return () => setTheme(undefined);
  }, [setTheme]);
}
