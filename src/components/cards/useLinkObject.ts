import { useAction, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { linkHost, linkObjectType } from "@/lib/links";

export function useLinkObject() {
  const fetchLinkMetadata = useAction(api.functions.link.fetchLinkMetadata);
  const saveObject = useMutation(api.functions.object.saveObject);
  const attachObjectToFile = useMutation(api.functions.file.attachObjectToFile);

  return async (
    rawUrl: string,
    fileId?: Id<"files">,
  ): Promise<{ objectId: Id<"objects">; type: string }> => {
    const metadata = await fetchLinkMetadata({ url: rawUrl });
    const type = linkObjectType(metadata.url);
    const metadataArg = {
      ...(metadata.title ? { title: metadata.title } : {}),
      ...(metadata.description
        ? { description: metadata.description }
        : {}),
      ...(metadata.imageUrl ? { imageUrl: metadata.imageUrl } : {}),
      ...(metadata.siteName ? { siteName: metadata.siteName } : {}),
    };
    const objectId = await saveObject({
      url: metadata.url,
      name: metadata.title?.trim() || linkHost(metadata.url),
      type,
      metadata: metadataArg,
    });
    if (fileId) {
      await attachObjectToFile({ fileId, objectId });
    }
    return { objectId, type };
  };
}
