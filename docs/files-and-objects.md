# Files, Objects, and Access

## Naming

- **Room** / **Folder**: rows in `folders` (`kind: "room" | "folder"`). Rooms are top-level and visible to all members; folders nest inside containers.
- **File**: app-level rich content, stored in `files` with its `content` row. Replaces the old `items` naming.
- **Object**: storage-backed or linked media, stored in `objects` (`storageId` or `url`). Replaces the old `media` naming.
- **Access**: `visibility` (`"public"` / `"private"`) plus `accessGrants: [{ userId, level: "view" | "edit" }]`.
- **Owner** (`users.role: "owner"`): first signed-up user. **Node owner** (`ownerId`): creator of a folder/file/object; the only user who can delete that node.

## Bootstrap

- `convex/users.ts:createUser` makes the first user the house owner and seeds the public **Hall** room with `slug: "hall"`.
- Later users join as `member`.
- The house owner has no implicit access to private content.

## Defaults and inheritance

- Hall children default to `public`; children of other rooms default to `private`.
- Children of folders inherit the parent folder's visibility by default.
- Rooms are always visible and never cascade access to their contents.
- Explicit grants on a folder cascade to descendants (highest level wins); folder ownership cascades `edit` (not delete) to descendants.
- `public` visibility does not cascade. A private child inside a public parent still requires access.
- Delete and access management remain owner-only.

## Function modules

- `convex/functions/folder.ts`: `listRooms`, `listFolders`, `getFolder`, `createRoom`, `createFolder`, `setFolderAccess`, `deleteFolder`.
- `convex/functions/file.ts`: `listFiles`, `getFile`, `getFileObjects`, `createFile`, `editFile`, `attachObjectToFile`, `detachObjectFromFile`, `setFileAccess`, `deleteFile`.
- `convex/functions/object.ts`: `generateUploadUrl`, `saveObject`, `listObjects`, `getObject`, `deleteObject`.
- `convex/functions/user.ts`: `currentUser`, `listMembers`.
- `convex/lib/access.ts`: effective access evaluation and grant validation.
