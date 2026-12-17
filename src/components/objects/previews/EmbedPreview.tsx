import Icon from "@/components/ui/Icon";

interface EmbedPreviewProps {
  url: string;
  type: string;
}

export function EmbedPreview({ url, type }: EmbedPreviewProps) {
  if (type === "link/youtube") {
    let videoId = "";
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname.includes("youtu.be")) {
        videoId = urlObj.pathname.slice(1);
      } else if (urlObj.hostname.includes("youtube.com")) {
        videoId =
          urlObj.searchParams.get("v") ||
          urlObj.pathname.split("/").pop() ||
          "";
      }
    } catch (e) {
      console.error("Invalid YouTube URL", e);
    }

    if (!videoId) {
      return (
        <div className="flex h-full w-full items-center justify-center p-4 text-sm text-error">
          This YouTube link could not be read.
        </div>
      );
    }

    return (
      <iframe
        className="h-full w-full"
        src={`https://www.youtube.com/embed/${videoId}`}
        title="YouTube video player"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (type === "link/instagram") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-base-200 p-4 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-base-100 text-base-content/65">
          <Icon name="link" size={20} />
        </span>
        <span className="text-sm font-medium">Instagram post</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline btn-sm gap-1.5"
        >
          Open on Instagram
          <Icon name="arrowRight" size={14} />
        </a>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-base-200 p-4 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-base-100 text-base-content/65">
        <Icon name="link" size={20} />
      </span>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="link link-primary max-w-full break-all text-xs"
      >
        {url}
      </a>
    </div>
  );
}
