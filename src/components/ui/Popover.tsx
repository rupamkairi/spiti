import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type PopoverProps = {
  /** Accessible name for the trigger and the panel. */
  label: string;
  trigger: ReactNode;
  buttonClassName?: string;
  panelClassName?: string;
  width?: number;
  align?: "left" | "right";
  children: (close: () => void) => ReactNode;
};

type PanelPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const GAP = 8;
const VIEWPORT_GUTTER = 8;

/**
 * Small, dependency-free popover: fixed-position panel rendered in a portal so
 * it escapes overflow and themed ancestors, with outside-click, Escape,
 * scroll and resize dismissal.
 */
export default function Popover({
  label,
  trigger,
  buttonClassName = "btn btn-outline gap-2",
  panelClassName = "",
  width = 288,
  align = "right",
  children,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PanelPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = () => setOpen(false);

  const openPanel = () => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const panelWidth = Math.min(width, window.innerWidth - VIEWPORT_GUTTER * 2);
    const preferredLeft =
      align === "right" ? rect.right - panelWidth : rect.left;
    const maxLeft = Math.max(
      VIEWPORT_GUTTER,
      window.innerWidth - panelWidth - VIEWPORT_GUTTER,
    );
    const left = Math.min(Math.max(VIEWPORT_GUTTER, preferredLeft), maxLeft);
    const top = rect.bottom + GAP;
    setPosition({
      top,
      left,
      width: panelWidth,
      maxHeight: Math.max(
        160,
        window.innerHeight - top - VIEWPORT_GUTTER,
      ),
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };

    const closeOnReflow = () => setOpen(false);
    const closeOnScroll = (event: Event) => {
      // Scrolling inside the panel is fine; scrolling the page would detach it.
      if (panelRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", closeOnReflow);
    window.addEventListener("scroll", closeOnScroll, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", closeOnReflow);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
  }, [open]);

  return (
    <div ref={containerRef} className="inline-flex">
      <button
        ref={triggerRef}
        type="button"
        className={buttonClassName}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        {trigger}
      </button>

      {open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className={`fixed z-50 overflow-y-auto rounded-2xl border border-base-300/70 bg-base-100 p-1.5 shadow-lg outline-none ${panelClassName}`}
          >
            {children(close)}
          </div>,
          // Portal inside the app shell so popovers inherit the active
          // folder/room palette instead of falling back to the house theme.
          document.getElementById("app-shell") ?? document.body,
        )}
    </div>
  );
}
