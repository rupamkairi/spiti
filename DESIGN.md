# Spiti design system

## Identity

A quiet, editorial house commons. Warm paper surfaces, ink-dark type, deep
green accents and generous whitespace. The interface should disappear into the
task; character comes from type, copy and small details rather than effects.

## Type

- **Display:** `Bricolage Grotesque` (headings, brand, room and file titles).
- **Body / UI:** `Hanken Grotesk` (navigation, labels, controls, prose).
- Scale: 3xl–4xl page titles, xl section/panel titles (18px), base body,
  sm meta, xs helper. Tracking stops at -0.025em.
- Secondary copy uses `text-base-content/65` or higher for AA contrast on every
  theme. Placeholders are 68% content over the surface.

## Themes

Two themes are declared in `src/index.css` with daisyUI's `@plugin
"daisyui/theme"` and selected by `data-theme` on `<html>`. A tiny inline script
in `index.html` applies the stored theme before paint; `ThemeProvider`
(`src/lib/theme.tsx`) owns runtime switching and the `spiti.theme` preference.

| Theme    | Mode  | Character                         |
| -------- | ----- | --------------------------------- |
| daylight | light | Warm paper + deep green (default) |
| dusk     | dark  | Dark timber + amber lamp          |

Plus **Match system** (`preference: "system"`): daylight in light mode, dusk in
dark mode.

Tokens: `--radius-box: 1rem`, `--radius-field: 0.625rem`,
`--radius-selector: 0.5rem`, `--border: 1px`, `--depth: 0`, `--noise: 0`.

### Container themes

Rooms, folders and files can carry their own overall style. `theme` stores a
container theme id; while that page is open, the app shell renders
`data-container-theme` and `src/index.css` replaces the full palette — base
surfaces, ink, primary, secondary, accent and neutral — with light variants
under Daylight and dark variants under Dusk, so the current light/dark mode is
kept. The header, background and every panel on the page take on that palette;
leaving the page restores the house theme.

Themes cascade down the tree: a node with no `theme` of its own follows the
nearest ancestor that has one, so newly created rooms, folders and files
inherit their parent's theme automatically. Setting an explicit `"house"`
stops inheritance and uses the plain house palette; setting any preset or
custom theme overrides the parent. `convex/lib/theme.ts` resolves the effective
theme server-side (`resolveFolderTheme`, `resolveFileTheme`) and returns both
`effectiveTheme` and `inheritedTheme` from `getFolder` / `getFile`.

Presets: House (plain house palette), Clay, Cobalt, Plum, Teal, Amber, Rose.
Each preset also carries a quiet inline background pattern drawn with
`color-mix` from the palette's ink (craft-paper specks, blueprint grid,
crosshatch, ripples, sunrays, loose petals), painted on the app shell.

The picker (`ContainerThemePicker`) is used by room, folder and file pages and
lives in a popover beside the page's other controls; the popover portals into
`#app-shell` so its own chrome follows the active page's palette rather than
the house theme. It has two tabs:

- **Preset** — a 2-up grid of mini page previews (surface, pattern, ink lines,
  accent button, palette chips) that apply immediately on click. When the node
  inherits from an ancestor, an **Inherit** card previews that ancestor's theme;
  an active custom theme also appears as a card here.
- **Custom** — live preview plus two color inputs (background and accent) and
  an uploaded background image (JPEG/PNG/WebP/AVIF, up to 5 MB). The palette is
  derived in `src/lib/containerTheme.ts` from the two hex colors for the
  current light/dark mode: surfaces from the base color, ink chosen for
  contrast, accents nudged only when unreadable. The uploaded image is painted
  behind the page under a scrim of the base color so text stays legible;
  removing it falls back to the plain custom background.

Custom theme data is `themeCustom` with the image in Convex Storage;
`setFolderTheme` / `setFileTheme` delete replaced/removed blobs and folder/file
deletion cleans up its blob.

## Shell

- One calm top masthead instead of a sidebar: brand at left, quiet text links
  for Hall and Household, an icon-only Settings gear, then the signed-in member
  and sign out on desktop.
- Mobile: the same masthead with a Menu button that opens an inline panel of
  full-width links plus member info and Sign out — no horizontal scrolling tabs
  or sidebar.
- Main column: centered max-width 6xl with generous padding and whitespace.
  Auth is a centered card with the brand mark.

## Surfaces & components

- Panels: `rounded-2xl border border-base-300/70 bg-base-100` — elevation is
  declared once with a hairline, never border + heavy shadow.
- Rooms are a hairline-divided editorial index with icon tiles and "Open".
- Room and Folder pages expose one primary **New** action menu (Room / Folder /
  File) with descriptive options; choosing one opens the create dialog with that
  kind preselected. Choosing "Create as a room" on a folder makes a nested room
  with its own room page. Empty states keep explicit create shortcuts.
- Both pages use `ChildrenBrowser`: rooms, folders and files share one list.
  "Group by type" (persisted) splits them into Rooms / Folders / Files;
  ungrouped mode sorts all items together and labels each row with a kind pill.
  Sort options (persisted): Name A–Z, Name Z–A, Date newest, Date oldest.
  Room and folder tiles are editorial cards with a tinted glow, icon tile,
  kind eyebrow, title, visibility pill, creator/grantee avatar stack and an
  "Open" cue. File rows keep the compact ledger layout with a small avatar
  stack. Visibility reads **House** (public) or **Private** (private).
- Create and Access dialogs use the same selectable card: icon tile, label,
  description, and a radio on the right.
- Room and folder headers keep every control in reach: a **Theme** popover, an
  owner-only **Access** action, an owner-only delete icon, and the primary
  **New** menu. Nothing that manages the container sits below the content, so
  long item lists never push it out of view.
- A Room page presents **Folders** as a 3-up tile grid and **Files** as a
  ledger list.
- A Folder page uses breadcrumbs and one explorer panel (Folders / Files
  groups).
- A File page is a document workspace: editable display title, Save + "Saved"
  state, a bordered toolbar over the rich-text canvas, attached objects below,
  a collapsible plain-text summary, and owner-only "File settings" footer.
- Dialogs use `rounded-2xl` `modal-box` with a header, body, and footer.

## Icons & motion

- One authored stroke icon set in `src/components/ui/Icon.tsx` (1.75px, rounded
  caps). No emoji as icons.
- Motion is state-driven only: 150ms color transitions and 0.5-unit arrow
  nudges on row hover. No page-load choreography.

## View map

| Route                | View                                 |
| -------------------- | ------------------------------------ |
| `/rooms`             | `RoomsView`                          |
| `/rooms/$roomId`     | `RoomView`                           |
| `/folders/$folderId` | `FolderView`                         |
| `/files/$fileId`     | document workspace                   |
| `/users`             | Profile + members + owner add-member |
| `/settings`          | Settings (Theme + Account)           |
