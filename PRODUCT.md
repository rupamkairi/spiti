# Spiti

Spiti is a private "house commons": a shared space where a household or trusted
group keeps its shared rooms, nested folders, writing files and media objects.

## Modes

Operate. People come here to open a room, find a folder or file, write, and
manage who can see things. Familiar controls and clear hierarchy outrank
expression; character lives in type, copy and small details.

## Vocabulary

- **Room** — top-level shared space (`folders.kind: "room"`). Public by default,
  with optional private visibility and per-person grants. The seeded **Hall**
  (`slug: "hall"`) is the default landing room.
- **Folder** — nested container inside a room or folder (`kind: "folder"`).
- **File** — a rich-text document inside a room or folder, with attached media.
- **Object** — uploaded media or a saved link (`objects`), reusable across files.
- **Access** — `public` (shown as **House**) / `private` (shown as **Private**)
  visibility plus per-person view/edit grants. House content is shared equally
  by every member (create, edit, delete, manage access). Private content is
  limited to its node owner and explicit
  grantees. Only the house owner can add members or change member roles.

## Product truth

- Navigation: Hall (home), Household, Settings. The authenticated
  root `/` redirects to Hall.
- Creating: a room at the top level; folders and files inside any room or folder
  with a default visibility inherited from the parent.
- Files hold rich text, attached objects and a plain-text summary.
- Rooms and folders can be renamed from their page title with a pencil
  affordance; files have an editable title in the file workspace.
- Access management is owner-only and lives with the room, folder or file it
  governs; on room and folder pages it is reached from the header, never below
  the item list.
- Rooms, folders and files can pick their own overall theme from a popover with
  **Preset** and **Custom** tabs. Presets show mini page previews with their
  pattern and colors. Custom lets you pick a background and accent color and
  upload a background image. New rooms, folders and files inherit their
  parent's theme by default and can be changed at any time; **Inherit** goes
  back to following the parent and **House** opts out to the plain house
  palette. While inside a themed page, the whole page takes on that style;
  leaving returns the house theme. The choice is shared with everyone who can
  open it.
- Household members manage their family profile (name, nickname, birthday/age)
  under Household (`/users`). The House Owner can add family members with an
  email and starting password and manage roles.
- Settings holds per-device appearance (theme) and account actions.

## Design constraints

- Light and dark are both first-class; two curated house themes: Daylight and
  Dusk, plus a "Match system" option.
- Must stay effortless on mobile widths as well as desktop.
- Existing routes, Convex functions, access rules and data shapes remain intact.
