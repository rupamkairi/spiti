import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export function useObjectUpload() {
  const generateUploadUrl = useMutation(api.functions.object.generateUploadUrl);
  const saveObject = useMutation(api.functions.object.saveObject);
  const attachObjectToFile = useMutation(api.functions.file.attachObjectToFile);

  return async (file: File, fileId?: Id<"files">): Promise<Id<"objects">> => {
    const uploadUrl = await generateUploadUrl({});
    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!response.ok) {
      throw new Error(`Upload failed for ${file.name}`);
    }
    const { storageId } = (await response.json()) as { storageId: string };
    const objectId = await saveObject({
      storageId: storageId as Id<"_storage">,
      name: file.name,
      type: file.type || "application/octet-stream",
    });
    if (fileId) {
      await attachObjectToFile({ fileId, objectId });
    }
    return objectId;
  };
}
