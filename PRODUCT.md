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
- **Access** — `public` / `private` visibility plus per-person view/edit grants.
  The node owner is the only person who can delete or change access.

## Product truth

- Navigation: Hall (home), Rooms, Objects, Users, Settings. The authenticated
  root `/` redirects to Hall.
- Creating: a room at the top level; folders and files inside any room or folder
  with a default visibility inherited from the parent.
- Files hold rich text, attached objects and a plain-text summary.
- Access management is owner-only and lives with the room, folder or file it
  governs.
- Users manage their profile (name, nickname, birthday/age) at `/users`. House
  owners can add members with an email and starting password and manage roles.
- Settings holds per-device appearance (theme) and account actions.

## Design constraints

- Light and dark are both first-class; four curated themes: Daylight, Fjord,
  Dusk, Pine, plus a "Match system" option.
- Must stay effortless on mobile widths as well as desktop.
- Existing routes, Convex functions, access rules and data shapes remain intact.
