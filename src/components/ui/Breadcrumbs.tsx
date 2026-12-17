import type { ReactNode } from "react";
import Icon from "./Icon";

export function Breadcrumbs({ children }: { children: ReactNode }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-sm text-base-content/65"
    >
      {children}
    </nav>
  );
}

export function CrumbSeparator() {
  return (
    <Icon
      name="chevronRight"
      size={14}
      className="shrink-0 text-base-content/30"
    />
  );
}

export function CrumbCurrent({ children }: { children: ReactNode }) {
  return (
    <span
      aria-current="page"
      className="truncate font-medium text-base-content/80"
    >
      {children}
    </span>
  );
}
