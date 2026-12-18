export type LinkKind =
  | "youtube"
  | "instagram"
  | "maps"
  | "spotify"
  | "soundcloud"
  | "vimeo"
  | "github"
  | "x"
  | "wikipedia"
  | "pinterest"
  | "document"
  | "website";

export function classifyLink(rawUrl: string): LinkKind {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return "website";
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = url.pathname.toLowerCase();

  if (
    host === "youtu.be" ||
    host === "youtube.com" ||
    host.endsWith(".youtube.com") ||
    host.endsWith("youtube-nocookie.com")
  ) {
    return "youtube";
  }

  if (
    host === "instagram.com" ||
    host.endsWith(".instagram.com") ||
    host === "instagr.am"
  ) {
    return "instagram";
  }

  if (
    host.startsWith("maps.google.") ||
    host === "maps.app.goo.gl" ||
    host === "maps.apple.com" ||
    host === "openstreetmap.org" ||
    ((host === "google.com" ||
      host.startsWith("google.") ||
      host === "goo.gl") &&
      path.startsWith("/maps")) ||
    (host.endsWith("apple.com") && path.startsWith("/maps"))
  ) {
    return "maps";
  }

  if (host === "open.spotify.com" || host.endsWith("spotify.com")) {
    return "spotify";
  }

  if (host.endsWith("soundcloud.com")) {
    return "soundcloud";
  }

  if (host.endsWith("vimeo.com")) {
    return "vimeo";
  }

  if (host === "github.com" || host.endsWith(".github.com")) {
    return "github";
  }

  if (host === "x.com" || host === "twitter.com" || host.endsWith(".twitter.com")) {
    return "x";
  }

  if (host.endsWith("wikipedia.org")) {
    return "wikipedia";
  }

  if (host.endsWith("pinterest.com") || host.endsWith("pinterest.") || host === "pin.it") {
    return "pinterest";
  }

  if (
    host === "docs.google.com" ||
    host === "drive.google.com" ||
    host === "slides.google.com" ||
    host === "sheets.google.com" ||
    host === "notion.so" ||
    host.endsWith(".notion.so") ||
    host === "notion.site" ||
    host.endsWith(".notion.site")
  ) {
    return "document";
  }

  return "website";
}

export function linkKindLabel(kind: LinkKind): string {
  switch (kind) {
    case "youtube":
      return "YouTube";
    case "instagram":
      return "Instagram";
    case "maps":
      return "Maps";
    case "spotify":
      return "Spotify";
    case "soundcloud":
      return "SoundCloud";
    case "vimeo":
      return "Vimeo";
    case "github":
      return "GitHub";
    case "x":
      return "X";
    case "wikipedia":
      return "Wikipedia";
    case "pinterest":
      return "Pinterest";
    case "document":
      return "Document";
    default:
      return "Link";
  }
}

export function normalizeLinkInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function linkObjectType(rawUrl: string): string {
  const kind = classifyLink(rawUrl);
  if (kind === "website") return "link/website";
  return `link/${kind}`;
}

export function linkHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
}

export function youtubeVideoId(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "youtu.be") {
    return url.pathname.split("/").filter(Boolean)[0] ?? null;
  }
  if (
    host === "youtube.com" ||
    host.endsWith(".youtube.com") ||
    host.endsWith("youtube-nocookie.com")
  ) {
    const fromQuery = url.searchParams.get("v");
    if (fromQuery) return fromQuery;
    const parts = url.pathname.split("/").filter(Boolean);
    if (
      parts[0] &&
      ["shorts", "embed", "live", "v"].includes(parts[0].toLowerCase())
    ) {
      return parts[1] ?? null;
    }
  }
  return null;
}

export function youtubeThumbnail(rawUrl: string): string | null {
  const id = youtubeVideoId(rawUrl);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export function instagramHandle(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const parts = url.pathname.split("/").filter(Boolean);
    const first = parts[0];
    if (!first) return null;
    const reserved = new Set([
      "p",
      "reel",
      "reels",
      "tv",
      "stories",
      "explore",
      "accounts",
      "direct",
      "share",
    ]);
    if (reserved.has(first.toLowerCase())) return null;
    return first.startsWith("@") ? first.slice(1) : first;
  } catch {
    return null;
  }
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function mapLocationLabel(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    for (const key of ["q", "query", "address", "destination", "daddr"]) {
      const value = url.searchParams.get(key);
      if (value) {
        const cleaned = safeDecode(value.replace(/\+/g, " ")).trim();
        if (cleaned) return cleaned;
      }
    }

    const placeMatch = /\/maps\/(?:place|search|dir)\/([^/@]+)/i.exec(url.pathname);
    if (placeMatch) {
      const cleaned = safeDecode(placeMatch[1].replace(/\+/g, " ")).trim();
      if (cleaned) return cleaned;
    }

    const atMatch = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(rawUrl);
    if (atMatch) {
      return `${atMatch[1]}, ${atMatch[2]}`;
    }

    const hash = url.hash.toLowerCase();
    if (hash.includes("map=")) {
      return "OpenStreetMap";
    }
    return null;
  } catch {
    return null;
  }
}
