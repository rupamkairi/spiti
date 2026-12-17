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

Four themes are declared in `src/index.css` with daisyUI's `@plugin
"daisyui/theme"` and selected by `data-theme` on `<html>`. A tiny inline script
in `index.html` applies the stored theme before paint; `ThemeProvider`
(`src/lib/theme.tsx`) owns runtime switching and the `spiti.theme` preference.

| Theme    | Mode  | Character                         |
| -------- | ----- | --------------------------------- |
| daylight | light | Warm paper + deep green (default) |
| fjord    | light | Cool mist + cobalt                |
| dusk     | dark  | Dark timber + amber lamp          |
| pine     | dark  | Deep forest + moss                |

Plus **Match system** (`preference: "system"`): daylight in light mode, dusk in
dark mode.

Tokens: `--radius-box: 1rem`, `--radius-field: 0.625rem`,
`--radius-selector: 0.5rem`, `--border: 1px`, `--depth: 0`, `--noise: 0`.

## Shell

- Desktop: 16rem sidebar (`bg-base-200/50`), brand at top, primary nav (Hall,
  Rooms, Objects, Users), Settings and the signed-in user card at the bottom.
- Mobile: sticky top bar with brand, Settings, Sign out, and pill navigation.
- Main column: max-width 5xl, generous padding. Auth is a centered card with the
  brand mark.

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
  Rooms carry a primary-tinted door tile; folders a folder tile; files a file
  tile with an updated date.
- Create and Access dialogs use the same selectable card: icon tile, label,
  description, and a radio on the right.
- A Room page presents **Folders** as a 3-up tile grid and **Files** as a
  ledger list.
- A Folder page uses breadcrumbs and one explorer panel (Folders / Files
  groups), with owner-only "Sharing & removal" below the content.
- A File page is a document workspace: editable display title, Save + "Saved"
  state, a bordered toolbar over the rich-text canvas, attached objects below,
  a collapsible plain-text summary, and owner-only "File settings" footer.
- Objects page pairs a 300px "Add" panel (Upload / Add link tabs) with a 2-up
  library grid. Delete appears on hover/focus on desktop, always on mobile.
- Dialogs use `rounded-2xl` `modal-box` with a header, body, and footer.

## Icons & motion

- One authored stroke icon set in `src/components/ui/Icon.tsx` (1.75px, rounded
  caps). No emoji as icons.
- Motion is state-driven only: 150ms color transitions and 0.5-unit arrow
  nudges on row hover. No page-load choreography.

## View map

| Route                | View                         |
| -------------------- | ---------------------------- |
| `/rooms`             | `RoomsView`                  |
| `/rooms/$roomId`     | `RoomView`                   |
| `/folders/$folderId` | `FolderView`                 |
| `/files/$fileId`     | document workspace           |
| `/objects`           | Objects page + gallery       |
| `/users`             | Profile + members + owner add-member |
| `/settings`          | Settings (Theme + Account)   |
