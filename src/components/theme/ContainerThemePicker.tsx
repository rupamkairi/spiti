import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, type Doc } from "@/convex/_generated/dataModel";
import Icon from "@/components/ui/Icon";
import Popover from "@/components/ui/Popover";
import Button from "@/components/editors/Buttons";
import {
  CONTAINER_THEMES,
  MAX_THEME_BACKGROUND_BYTES,
  THEME_BACKGROUND_TYPES,
  containerThemeLabel,
  containerThemeOf,
  customThemeStyle,
  normalizeHexColor,
  type ContainerThemeChoice,
  type CustomPaletteMode,
} from "@/lib/containerTheme";
import { useTheme } from "@/lib/theme";

type ThemeCustomProp = Doc<"folders">["themeCustom"];

type ContainerThemePickerProps = {
  folderId: Id<"folders">;
  theme: string | undefined;
  themeCustom: ThemeCustomProp;
  backgroundUrl: string | null | undefined;
  kind: "room" | "folder";
};

export default function ContainerThemePicker(props: ContainerThemePickerProps) {
  const label = props.kind === "room" ? "Room theme" : "Folder theme";

  return (
    <Popover
      label={label}
      width={360}
      trigger={
        <>
          <Icon name="palette" size={16} />
          <span className="hidden sm:inline">Theme</span>
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-primary ring-1 ring-base-content/15"
          />
          <Icon
            name="chevronDown"
            size={14}
            className="text-base-content/50"
          />
        </>
      }
    >
      {(close) => <ThemePickerPanel {...props} close={close} />}
    </Popover>
  );
}

type TabKey = "preset" | "custom";

const FALLBACK_BASE = "#f4efe6";
const FALLBACK_ACCENT = "#3f6b57";

function ThemePickerPanel({
  folderId,
  theme,
  themeCustom,
  backgroundUrl,
  kind,
  close,
}: ContainerThemePickerProps & { close: () => void }) {
  const { resolvedTheme } = useTheme();
  const mode: CustomPaletteMode = resolvedTheme === "dusk" ? "dark" : "light";
  const kindLabel = kind === "room" ? "room" : "folder";
  const label = kind === "room" ? "Room theme" : "Folder theme";

  const savedIsCustom = theme === "custom" && !!themeCustom;
  const currentChoice: ContainerThemeChoice | "custom" =
    theme === "custom" ? "custom" : (containerThemeOf(theme) ?? "house");

  const [tab, setTab] = useState<TabKey>(savedIsCustom ? "custom" : "preset");
  const [draftBase, setDraftBase] = useState(themeCustom?.base ?? FALLBACK_BASE);
  const [draftAccent, setDraftAccent] = useState(
    themeCustom?.accent ?? FALLBACK_ACCENT,
  );
  const [draftFile, setDraftFile] = useState<File | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({
    preset: null,
    custom: null,
  });
  const fileInputId = useId();

  const setFolderTheme = useMutation(
    api.functions.folder.setFolderTheme,
  ).withOptimisticUpdate((localStore, args) => {
    // Custom themes wait for the resolved background URL; presets apply live.
    if (args.theme === "custom") return;
    const current = localStore.getQuery(api.functions.folder.getFolder, {
      folderId: args.folderId,
    });
    if (!current) return;
    localStore.setQuery(
      api.functions.folder.getFolder,
      { folderId: args.folderId },
      {
        ...current,
        folder: {
          ...current.folder,
          theme: args.theme,
          themeCustom: undefined,
        },
        themeBackgroundUrl: null,
      },
    );
  });
  const generateThemeUploadUrl = useMutation(
    api.functions.folder.generateThemeUploadUrl,
  );

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  const normalizedBase = normalizeHexColor(draftBase);
  const normalizedAccent = normalizeHexColor(draftAccent);
  const colorsValid = !!normalizedBase && !!normalizedAccent;
  const previewBase = normalizedBase ?? FALLBACK_BASE;
  const previewAccent = normalizedAccent ?? FALLBACK_ACCENT;

  const savedCustomBase = normalizeHexColor(themeCustom?.base);
  const savedCustomAccent = normalizeHexColor(themeCustom?.accent);

  const previewBgUrl =
    objectUrl ?? (removeExisting ? null : (backgroundUrl ?? null));

  const savedCustomPreview = useMemo(() => {
    if (!savedIsCustom || !savedCustomBase || !savedCustomAccent) return null;
    return {
      base: savedCustomBase,
      accent: savedCustomAccent,
      backgroundUrl: backgroundUrl ?? null,
    };
  }, [
    savedIsCustom,
    savedCustomBase,
    savedCustomAccent,
    backgroundUrl,
  ]);

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next: TabKey = tab === "preset" ? "custom" : "preset";
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const choosePreset = (choice: ContainerThemeChoice) => {
    if (isBusy || currentChoice === choice) return;
    setError(null);
    setIsBusy(true);
    void setFolderTheme({
      folderId,
      theme: choice === "house" ? undefined : choice,
    })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Could not change the theme",
        );
      })
      .finally(() => {
        setIsBusy(false);
      });
  };

  const acceptFile = (file: File | null) => {
    if (!file) return;
    setError(null);
    if (
      !(THEME_BACKGROUND_TYPES as readonly string[]).includes(file.type)
    ) {
      setError("Choose a JPEG, PNG, WebP or AVIF image.");
      return;
    }
    if (file.size > MAX_THEME_BACKGROUND_BYTES) {
      setError("Background images must be 5 MB or smaller.");
      return;
    }
    setDraftFile(file);
    setRemoveExisting(false);
    setObjectUrl(URL.createObjectURL(file));
  };

  const handleRemoveBackground = () => {
    setDraftFile(null);
    setObjectUrl(null);
    setRemoveExisting(true);
    setError(null);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    acceptFile(event.dataTransfer.files?.[0] ?? null);
  };

  const applyCustom = () => {
    if (isBusy) return;
    const base = normalizeHexColor(draftBase);
    const accent = normalizeHexColor(draftAccent);
    if (!base || !accent) {
      setError("Enter colors as 6-digit hex values, like #f4efe6.");
      return;
    }
    setError(null);
    setIsBusy(true);
    void (async () => {
      try {
        let backgroundStorageId: Id<"_storage"> | undefined;
        if (draftFile) {
          const uploadUrl = await generateThemeUploadUrl({ folderId });
          const response = await fetch(uploadUrl, {
            method: "POST",
            headers: { "Content-Type": draftFile.type },
            body: draftFile,
          });
          if (!response.ok) {
            throw new Error(
              "Background upload failed. Try a smaller image.",
            );
          }
          const payload = (await response.json()) as {
            storageId?: Id<"_storage">;
          };
          if (!payload.storageId) {
            throw new Error("Background upload did not return a file.");
          }
          backgroundStorageId = payload.storageId;
        } else if (
          !removeExisting &&
          theme === "custom" &&
          themeCustom?.backgroundStorageId
        ) {
          backgroundStorageId = themeCustom.backgroundStorageId;
        }

        await setFolderTheme({
          folderId,
          theme: "custom",
          customTheme: {
            base,
            accent,
            ...(backgroundStorageId ? { backgroundStorageId } : {}),
          },
        });
        close();
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Could not save this theme",
        );
      } finally {
        setIsBusy(false);
      }
    })();
  };

  return (
    <div>
      <div className="px-2.5 pb-2 pt-1.5">
        <p className="font-display text-sm font-semibold">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-base-content/65">
          While you are inside this {kindLabel}, the whole page takes on this
          style. The rest of the house keeps its own theme.
        </p>
      </div>

      <div
        role="tablist"
        aria-label={`${label} options`}
        className="mx-1 grid grid-cols-2 gap-1 rounded-xl bg-base-200/60 p-1"
      >
        {(["preset", "custom"] as const).map((key) => {
          const selected = tab === key;
          return (
            <button
              key={key}
              ref={(node) => {
                tabRefs.current[key] = node;
              }}
              id={`theme-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`theme-panel-${key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(key)}
              onKeyDown={handleTabKeyDown}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                selected
                  ? "bg-base-100 text-base-content shadow-sm"
                  : "text-base-content/65 hover:text-base-content"
              }`}
            >
              {key === "preset" ? "Preset" : "Custom"}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`theme-panel-${tab}`}
        aria-labelledby={`theme-tab-${tab}`}
        className="mt-2.5"
      >
        {tab === "preset" ? (
          <div
            role="radiogroup"
            aria-label={`${label} presets`}
            className="grid grid-cols-2 gap-2"
          >
            {CONTAINER_THEMES.map((option) => {
              const isSelected = currentChoice === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isBusy}
                  onClick={() => choosePreset(option.id)}
                  className={`flex flex-col rounded-2xl border p-1.5 text-left transition-colors disabled:cursor-wait disabled:opacity-80 ${
                    isSelected
                      ? "border-primary bg-primary/[0.06] ring-1 ring-primary/40"
                      : "border-base-300/70 hover:border-base-content/20 hover:bg-base-200/40"
                  }`}
                >
                  <PresetPreviewTile themeId={option.id} />
                  <span className="flex items-start justify-between gap-1.5 px-1 pb-0.5 pt-2">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium">
                        {option.name}
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-base-content/60">
                        {option.blurb}
                      </span>
                    </span>
                    {isSelected && (
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-content">
                        <Icon name="check" size={10} strokeWidth={2.5} />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

            {savedCustomPreview && (
              <button
                type="button"
                role="radio"
                aria-checked
                onClick={() => {
                  setError(null);
                  setTab("custom");
                }}
                className="flex flex-col rounded-2xl border border-primary bg-primary/[0.06] p-1.5 text-left ring-1 ring-primary/40 transition-colors"
              >
                <CustomPreview
                  base={savedCustomPreview.base}
                  accent={savedCustomPreview.accent}
                  mode={mode}
                  backgroundUrl={savedCustomPreview.backgroundUrl}
                  className="h-[78px] w-full"
                />
                <span className="flex items-start justify-between gap-1.5 px-1 pb-0.5 pt-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">
                      Custom
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-base-content/60">
                      Your colors · edit in Custom
                    </span>
                  </span>
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-content">
                    <Icon name="check" size={10} strokeWidth={2.5} />
                  </span>
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3 px-1">
            <div className="overflow-hidden rounded-2xl border border-base-300/70">
              <CustomPreview
                base={previewBase}
                accent={previewAccent}
                mode={mode}
                backgroundUrl={previewBgUrl}
                className="h-[104px] w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ColorField
                id="theme-base-color"
                label="Background color"
                value={draftBase}
                onChange={setDraftBase}
                disabled={isBusy}
              />
              <ColorField
                id="theme-accent-color"
                label="Accent color"
                value={draftAccent}
                onChange={setDraftAccent}
                disabled={isBusy}
              />
            </div>
            {!colorsValid && (
              <p className="text-[11px] leading-relaxed text-error">
                Colors need to be 6-digit hex values, like #f4efe6.
              </p>
            )}

            <div>
              <p className="mb-1.5 text-xs font-medium">Background image</p>
              <input
                id={fileInputId}
                type="file"
                accept={THEME_BACKGROUND_TYPES.join(",")}
                className="sr-only"
                disabled={isBusy}
                onChange={(event) => {
                  acceptFile(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
              {previewBgUrl || draftFile ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-base-300/80 p-2">
                  {previewBgUrl && (
                    <img
                      src={previewBgUrl}
                      alt=""
                      className="h-11 w-16 shrink-0 rounded-lg border border-base-300/60 object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">
                      {draftFile?.name ?? "Saved background"}
                    </p>
                    <p className="mt-0.5 text-[10px] text-base-content/60">
                      Tinted behind the page so text stays readable.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <label
                      htmlFor={fileInputId}
                      aria-disabled={isBusy}
                      className={`btn btn-outline btn-xs cursor-pointer ${
                        isBusy ? "pointer-events-none opacity-60" : ""
                      }`}
                    >
                      Replace
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs text-error hover:bg-error/10"
                      onClick={handleRemoveBackground}
                      disabled={isBusy}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`rounded-xl border border-dashed px-3 py-4 text-center transition-colors ${
                    isDragging
                      ? "border-primary bg-primary/[0.06]"
                      : "border-base-300/80 hover:border-base-content/25 hover:bg-base-200/40"
                  }`}
                >
                  <label
                    htmlFor={fileInputId}
                    className={`flex cursor-pointer flex-col items-center gap-1 ${
                      isBusy ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-base-200 text-base-content/65">
                      <Icon name="upload" size={16} />
                    </span>
                    <span className="text-xs font-medium">
                      Upload a background
                    </span>
                    <span className="text-[10px] leading-relaxed text-base-content/60">
                      Drop an image here or click to choose · JPEG, PNG, WebP
                      or AVIF up to 5 MB
                    </span>
                  </label>
                </div>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-error/30 bg-error/10 px-2.5 py-2 text-xs text-error"
              >
                {error}
              </p>
            )}

            <Button
              className="btn btn-primary w-full gap-2"
              onClick={applyCustom}
              disabled={isBusy || !colorsValid}
            >
              {isBusy ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Icon name="check" size={16} />
              )}
              {draftFile ? "Upload & apply theme" : "Apply theme"}
            </Button>
          </div>
        )}
      </div>

      {tab === "preset" && error && (
        <p
          role="alert"
          className="mx-2.5 mt-2 rounded-lg border border-error/30 bg-error/10 px-2.5 py-2 text-xs text-error"
        >
          {error}
        </p>
      )}

      <p className="px-2.5 pb-1 pt-2.5 text-[10px] leading-relaxed text-base-content/55">
        {containerThemeLabel(theme === "custom" ? "custom" : theme)} · Everyone
        who can open this {kindLabel} sees its theme.
      </p>
    </div>
  );
}

function PresetPreviewTile({ themeId }: { themeId: ContainerThemeChoice }) {
  return (
    <span
      data-container-theme={themeId}
      aria-hidden="true"
      className="container-pattern-swatch flex h-[78px] w-full flex-col justify-between overflow-hidden rounded-xl border border-base-content/10 p-2 text-base-content"
    >
      <PreviewPage />
    </span>
  );
}

function CustomPreview({
  base,
  accent,
  mode,
  backgroundUrl,
  className,
}: {
  base: string;
  accent: string;
  mode: CustomPaletteMode;
  backgroundUrl: string | null;
  className: string;
}) {
  return (
    <div
      aria-hidden="true"
      style={customThemeStyle({
        base,
        accent,
        mode,
        backgroundUrl,
        variant: "preview",
      })}
      className={`flex flex-col justify-between overflow-hidden rounded-xl border border-base-content/10 p-2 text-base-content ${className}`}
    >
      <PreviewPage />
    </div>
  );
}

function PreviewPage() {
  return (
    <>
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-1">
          <span className="block h-2.5 w-2.5 rounded-md bg-primary" />
          <span className="block h-1.5 w-7 rounded-full bg-base-content/70" />
        </span>
        <span className="flex items-center gap-1">
          <span className="block h-1.5 w-4 rounded-full bg-primary/60" />
          <span className="block h-1.5 w-4 rounded-full bg-base-content/20" />
        </span>
      </span>
      <span className="block">
        <span className="block h-2 w-3/5 rounded-full bg-base-content/75" />
        <span className="mt-1.5 block h-1.5 w-4/5 rounded-full bg-base-content/25" />
        <span className="mt-1 block h-1.5 w-2/3 rounded-full bg-base-content/15" />
      </span>
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-1">
          <span className="block h-2.5 w-2.5 rounded-full border border-base-content/20 bg-base-200" />
          <span className="block h-2.5 w-2.5 rounded-full bg-primary" />
          <span className="block h-2.5 w-2.5 rounded-full bg-accent" />
        </span>
        <span className="inline-flex h-4 items-center justify-center rounded-md bg-primary px-1.5 text-[7px] font-semibold leading-none text-primary-content">
          New
        </span>
      </span>
    </>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const normalized = normalizeHexColor(value);
  return (
    <div>
      <label
        htmlFor={`${id}-hex`}
        className="mb-1 block text-xs font-medium"
      >
        {label}
      </label>
      <div
        className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 transition-colors ${
          normalized ? "border-base-300/80" : "border-error/60"
        }`}
      >
        <input
          type="color"
          value={normalized ?? "#000000"}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          aria-label={`${label} picker`}
          className="h-7 w-7 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
        />
        <input
          id={`${id}-hex`}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={!normalized}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs uppercase outline-none"
        />
      </div>
    </div>
  );
}
