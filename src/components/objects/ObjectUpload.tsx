import { useState, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import Button from "@/components/editors/Buttons";
import Icon from "@/components/ui/Icon";

export default function ObjectUpload() {
  const generateUploadUrl = useMutation(api.functions.object.generateUploadUrl);
  const saveObject = useMutation(api.functions.object.saveObject);

  const imageInput = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;

    setIsUploading(true);
    setError(null);

    try {
      // Step 1: Get a short-lived upload URL
      const postUrl = await generateUploadUrl({});

      // Step 2: POST the file to the URL
      const result = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": selectedFile.type },
        body: selectedFile,
      });

      if (!result.ok) {
        throw new Error(`Upload failed: ${result.statusText}`);
      }

      const { storageId } = (await result.json()) as { storageId: string };

      // Step 3: Save the newly allocated storage id to the database
      await saveObject({
        storageId: storageId as never,
        name: selectedFile.name,
        type: selectedFile.type,
      });

      setSelectedFile(null);
      if (imageInput.current) imageInput.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleUpload(e)} className="space-y-4">
      <div>
        <label
          htmlFor="object-file"
          className="mb-1.5 block text-sm font-medium"
        >
          File
        </label>
        <input
          id="object-file"
          type="file"
          ref={imageInput}
          accept="image/*,video/*"
          className="file-input w-full text-sm"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          disabled={isUploading}
        />
        <p className="mt-1.5 text-xs text-base-content/65">
          Images and video from this device.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {error}
        </div>
      )}

      <Button
        type="submit"
        className="btn btn-primary w-full gap-2"
        disabled={!selectedFile || isUploading}
      >
        {isUploading ? (
          <span className="loading loading-spinner loading-xs"></span>
        ) : (
          <Icon name="upload" size={16} />
        )}
        {isUploading ? "Uploading…" : "Upload"}
      </Button>
    </form>
  );
}
