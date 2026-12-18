<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

# Spiti

## Project description

Spiti is a private **house commons**: a shared web app where a household or
trusted group keeps shared **rooms**, nested **folders**, rich-text **files**
and media **objects**, with member-based access control. It is a full-stack
Convex + React (Vite) app.

## The idea

- **House roles**: the first account to sign up is the house **Owner**
  (`users.role: "owner"`); everyone else is a **member**. The first owner also
  seeds **Hall** — a public room with `slug: "hall"` that is the default home
  after login. The house Owner can add members (email + starting password,
  min 10 chars), promote/demote roles (at least one owner must remain), and
  has **no implicit access** to private content.
- **Containers and content**: `folders` hold both **rooms** and **folders**
  (`kind: "room" | "folder"`). Rooms can be top-level or nested inside any
  container; folders are nestable and live inside a room or folder. Rooms,
  folders, and files can share the same level. **Files** are rich-text
  documents; **Objects** are uploaded media or saved links, reusable across
  files.
- **Naming convention**: in code and DB, app content is `File` (table `files`)
  and storage-backed media is `Object` (table `objects`, Convex Storage).
  "Items as Files, Files as Objects." The creator field is `ownerId`
  everywhere; the house-level role is `users.role`.
- **Access model**: every folder/room/file has `visibility`
  (`"public" | "private"`) and `accessGrants: [{ userId, level: "view" |
  "edit" }]`.
  - **Roles are equal in the house**: house Owner and members have the same
    content rights; only the Owner can add members or change roles.
  - **Public content is fully shared**: every member gets full rights on
    public rooms/folders/files (view, edit, create children, delete, manage
    access). Private content is limited to its node owner and explicit
    grantees; only the node owner can delete or change access on private nodes
    (folders only when empty).
  - `view` = read-only. `edit` = edit content/names, attach/detach objects,
    and create children inside a folder/container.
  - Defaults: Hall children are `public` by default (creator can still choose
    private); children of other rooms are `private` by default; nested folder
    children inherit the parent's visibility. Creation lets the creator pick
    public/private.
  - Explicit grants and folder ownership cascade `edit`/`view` down to
    descendants (highest wins); rooms do not cascade access. Public visibility
    never cascades to private children. Explicit grants on a private child
    work even if the parent is not shared.
  - Rooms (top-level) are visible to all members; a room can also be made
    private with grants. Top-level rooms cannot be deleted. A private room's
    contents are accessible to those with access to the room/descendants.
  - Deletion is owner-only. Folder deletion requires an empty folder.
- **Profiles**: users manage `name`, optional `nickname`, and optional
  `birthday` (`YYYY-MM-DD`); age is derived. House Owner manages members/roles.
- **UX**: login lands on Hall (`/` redirects to the hall room). Navigation:
  Hall (Home), Household, Settings. Room and Folder pages expose
  one **New** menu (Room / Folder / File, with "Create as room" when making a
  folder), plus a **Theme** popover and owner-only **Access**/delete controls in
  the same header; children can be grouped by type or listed together and sorted
  (name A–Z/Z–A, date newest/oldest), with preferences persisted in
  `localStorage`. Design system, themes, and shell are documented in
  `DESIGN.md`; product truth in `PRODUCT.md`; data/API details in
  `docs/files-and-objects.md`.

## Technical specs

- **Stack**: React 19, Vite 8 (dev server on **http://localhost:4321**),
  TanStack Router (file-based routes, generated `src/routeTree.gen.ts`),
  Tailwind CSS 4 + daisyUI 5, TipTap 3 (rich text), Convex 1.51 backend,
  Convex Auth v2 (`@convex-dev/auth` 2.1, username-password / email as the
  username, mounted `auth`, `authUsername`, `authPassword` components).
  TypeScript 6; ESLint 10 (flat config) with `@convex-dev/eslint-plugin`;
  Prettier.
- **Commands**:
  - `bun run dev` — runs Vite frontend (port 4321) and `convex dev` in
    parallel.
  - `bunx convex dev --once` — deploy schema/functions and regenerate
    `convex/_generated/*`.
  - `bun run build` — `tsc -b && vite build`.
  - `bun run lint` — `tsc && eslint`.
- **Data model** (`convex/schema.ts`):
  - `users`: `name`, `image`, `email`, `nickname`, `birthday`, optional
    phone/verification fields, `role: "owner" | "member"`; indexes `email`,
    `phone`. Created by `convex/users.ts:createUser` (first = owner + seed
    Hall; later = member).
  - `folders`: `name`, `ownerId`, `parentId` (`Id<"folders"> | null`), `kind:
    "room" | "folder"`, `visibility`, `accessGrants`, optional `theme`
    (`house | clay | cobalt | plum | teal | amber | rose | custom`; absent =
    inherit from parent, resolved up the tree), optional `themeCustom`
    (`{ base, accent, backgroundStorageId? }` for custom themes; background
    lives in Convex Storage, 5 MB max, JPEG/PNG/WebP/AVIF), optional `slug`,
    `createdAt`, `updatedAt`; indexes `by_parentId`, `by_ownerId`, `by_slug`.
  - `files`: `name`, `ownerId`, `parentId` (`Id<"folders">`), `contentId`,
    `visibility`, `accessGrants`, optional `theme` / `themeCustom` (same
    inheritance as folders), timestamps; indexes `by_parentId`,
    `by_ownerId`, `by_contentId`.
  - `content`: `text`, `content`, `photos`, `videos`, optional `objectIds`,
    timestamps.
  - `objects`: optional `storageId`, optional `url`, `type`, `name`,
    `ownerId`, `createdAt`; index `by_ownerId`.
  - Auth component tables live in Convex Auth components, not app schema.
    Do not recreate old `items`/`media`/`item_media`/`numbers` tables.
- **Access logic**: `convex/lib/access.ts` — `getFolderAccess`,
  `getFileAccess`, `defaultChildVisibility`, grant normalization/validation;
  always enforce server-side in queries and mutations.
- **Theme logic**: `convex/lib/theme.ts` — `resolveFolderTheme` and
  `resolveFileTheme` walk ancestors to find the nearest explicit theme
  (`undefined` = inherit, `"house"` = stop), `themePayload` returns
  `effectiveTheme` + `inheritedTheme` from `getFolder` / `getFile`,
  `normalizeCustomTheme` validates colors and the uploaded background blob.
- **Convex function modules** (`convex/functions/`):
  - `folder.ts`: `getHallRoom`, `listRooms`, `listFolders`, `listChildren`,
    `getFolder`, `getFolderPath`, `createRoom`, `createFolder`, `setFolderAccess`,
    `renameFolder`, `generateThemeUploadUrl`, `setFolderTheme` (validates
    custom colors and uploaded background, deletes replaced blobs),
    `deleteFolder`.
  - `file.ts`: `listFiles`, `getFile`, `getFileObjects`, `createFile`,
    `editFile`, `attachObjectToFile`, `detachObjectFromFile`, `setFileAccess`,
    `generateThemeUploadUrl`, `setFileTheme`, `deleteFile`.
  - `object.ts`: `generateUploadUrl`, `saveObject`, `listObjects`, `getObject`,
    `deleteObject` (only owner; removes references from content).
  - `user.ts`: `currentUser`, `listMembers`, `updateProfile`, `addMember`,
    `setMemberRole`.
- **Routes** (`src/routes/`): `/` (redirects to Hall), `/rooms`,
  `/rooms/$roomId`, `/folders/$folderId`, `/files/$fileId`,
  `/users`, `/settings`, `/auth/` (sign in / sign up toggle). Shell/masthead and
  theme in `src/routes/__root.tsx`, `src/lib/theme.tsx`, `src/index.css`.
- **UI components**: `src/components/filesystem/` (RoomsView, RoomView,
  FolderView, ChildrenBrowser, CreateNodeModal), `access/` (AccessDialog),
  `editors/` (TipTap editor + Object node), `objects/` (preview),
  `ui/` (Icon, ActionMenu, Breadcrumbs, etc.). House themes: Daylight, Dusk +
  Match system (persisted in `localStorage`, applied pre-paint via
  `index.html`).
- **Local test credentials**: stored in `TESTING.local.md` (gitignored; do not
  commit).
