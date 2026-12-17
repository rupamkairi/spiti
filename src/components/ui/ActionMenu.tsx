import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Icon, { type IconName } from "./Icon";

export type ActionMenuItem = {
  label: string;
  description?: string;
  icon: IconName;
  onSelect: () => void;
};

type ActionMenuProps = {
  label: string;
  icon?: IconName;
  items: ActionMenuItem[];
  align?: "left" | "right";
};

type MenuPosition = { top: number; left: number };

const MENU_WIDTH = 288;
const VIEWPORT_GUTTER = 8;

export default function ActionMenu({
  label,
  icon = "plus",
  items,
  align = "right",
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const openMenu = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(MENU_WIDTH, window.innerWidth - VIEWPORT_GUTTER * 2);
    const preferredLeft = align === "right" ? rect.right - width : rect.left;
    const maxLeft = Math.max(
      VIEWPORT_GUTTER,
      window.innerWidth - width - VIEWPORT_GUTTER,
    );
    const left = Math.min(Math.max(VIEWPORT_GUTTER, preferredLeft), maxLeft);
    setPosition({ top: rect.bottom + 8, left });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const closeOnReflow = () => setOpen(false);

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", closeOnReflow);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", closeOnReflow);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const first =
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    first?.focus();
  }, [open]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const nodes = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]',
      ) ?? [],
    );
    if (nodes.length === 0) return;
    const currentIndex = nodes.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (currentIndex + delta + nodes.length) % nodes.length;
    nodes[nextIndex]?.focus();
  };

  return (
    <div ref={containerRef} className="inline-flex">
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-primary gap-2"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openMenu())}
      >
        <Icon name={icon} size={16} />
        {label}
        <Icon
          name="chevronDown"
          size={15}
          className={`transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && position && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={label}
          onKeyDown={handleMenuKeyDown}
          style={{ top: position.top, left: position.left }}
          className="fixed z-50 w-[min(18rem,calc(100vw-1rem))] overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 p-1.5 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-base-200/70 focus-visible:bg-base-200/70"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-base-200/70 text-base-content/65">
                <Icon name={item.icon} size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{item.label}</span>
                {item.description && (
                  <span className="mt-0.5 block text-xs leading-relaxed text-base-content/65">
                    {item.description}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
