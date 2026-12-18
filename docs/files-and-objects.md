# Files, Objects, and Access

## Naming

- **Room** / **Folder**: rows in `folders` (`kind: "room" | "folder"`). Top-level rooms live in the house; a nested room can also be created inside any container via folder creation with `kind: "room"`. Rooms, folders and files can share the same level.
- **Children**: `listChildren` returns `{ rooms, folders, files }` for one container so the UI can mix, group, and sort them together.
- **File**: app-level rich content, stored in `files` with its `content` row. Replaces the old `items` naming.
- **Object**: storage-backed or linked media, stored in `objects` (`storageId` or `url`). Replaces the old `media` naming.
- **Access**: `visibility` (`"public"` / `"private"`) plus `accessGrants: [{ userId, level: "view" | "edit" }]`.
- **House Owner** (`users.role: "owner"`): first signed-up member of the household. Can add family members (email + starting password) and manage roles; this is the only role-based difference. **Family Member** (`users.role: "member"`): shares the same content rights. **Node owner** (`ownerId`): creator of a folder/file/object. Public content gives every family member full rights (create, edit, delete, manage access); private content is limited to its node owner and explicit grantees.
- **Profile**: users manage their `name`, optional `nickname`, and optional `birthday` (`YYYY-MM-DD`); age is derived from the birthday.

## Bootstrap

- `convex/users.ts:createUser` makes the first user the house owner and seeds the public **Hall** room with `slug: "hall"`.
- Later users join as `member`.
- Authenticated users land on the **Hall** room by default (`/` redirects to Hall's room page; the navbar links Hall, Household, and Settings).
- The house owner has no implicit access to private content.

## Defaults and inheritance

- Hall children default to `public`; children of other rooms default to `private`.
- Children of folders inherit the parent folder's visibility by default.
- The create dialog preselects that default and lets the creator pick `public` (shown as House) or `private` (shown as Private) at creation.
- Room visibility and grants control access to the room itself; rooms do not cascade access to their contents.
- Explicit grants on a folder cascade to descendants (highest level wins); folder ownership cascades `edit` (not delete) to descendants. Explicit grants on a file or nested folder also allow direct access even when an ancestor was not shared.
- Creating folders, files or nested rooms inside a container requires `edit` access to that container. Nested rooms are created with the default child visibility and can be deleted by their owner when empty; top-level rooms cannot be deleted.
- `public` visibility does not cascade. A private child inside a public parent still requires access.
- Delete and access management remain owner-only.

## Function modules

- `convex/functions/folder.ts`: `getHallRoom`, `listRooms`, `listFolders`, `listChildren`, `getFolder`, `getFolderPath`, `createRoom`, `createFolder` (optional `kind: "room" | "folder"`), `setFolderAccess`, `deleteFolder`.
- `convex/functions/file.ts`: `listFiles`, `getFile`, `getFileObjects`, `createFile`, `editFile`, `attachObjectToFile`, `detachObjectFromFile`, `setFileAccess`, `deleteFile`.
- `convex/functions/object.ts`: `generateUploadUrl`, `saveObject`, `listObjects`, `getObject`, `deleteObject`.
- `convex/functions/user.ts`: `currentUser`, `listMembers`, `updateProfile`, `addMember`, `setMemberRole`.
- `/users` (**Household**): manage your family profile and, as the House Owner, family member roles.
- `convex/lib/access.ts`: effective access evaluation and grant validation.
