import { v } from "convex/values";
import { action } from "../_generated/server";

type LinkMetadata = {
  url: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  siteName?: string;
};

type OEmbedPayload = {
  title?: string;
  thumbnail_url?: string;
  provider_name?: string;
  author_name?: string;
};

function normalizeUrl(raw: string): URL {
  let candidate = raw.trim();
  if (!candidate) {
    throw new Error("Enter a link first");
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("That does not look like a valid link");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https links are supported");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error("Local network links cannot be previewed");
  }

  return parsed;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrPattern.exec(tag)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (!(name in attrs)) {
      attrs[name] = decodeEntities(value);
    }
  }
  return attrs;
}

function cleanText(
  value: string | undefined,
  maxLength: number,
): string | undefined {
  if (!value) return undefined;
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (!cleaned) return undefined;
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 1).trimEnd()}…`
    : cleaned;
}

function resolveHttpUrl(
  candidate: string | undefined,
  base: URL,
): string | undefined {
  if (!candidate) return undefined;
  try {
    const resolved = new URL(candidate, base);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return undefined;
    }
    return resolved.toString();
  } catch {
    return undefined;
  }
}

function parseMetadata(html: string, url: URL): LinkMetadata {
  const meta = new Map<string, string>();
  const metaPattern = /<meta\b[^>]*>/gi;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = metaPattern.exec(html)) !== null) {
    const attrs = parseAttributes(tagMatch[0]);
    const key = (
      attrs.property ??
      attrs.name ??
      attrs.itemprop ??
      ""
    ).toLowerCase();
    const content = attrs.content?.trim();
    if (key && content && !meta.has(key)) {
      meta.set(key, content);
    }
  }

  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const rawTitle =
    meta.get("og:title") ??
    meta.get("twitter:title") ??
    (titleTag ? decodeEntities(titleTag[1]) : undefined);
  const rawDescription =
    meta.get("og:description") ??
    meta.get("twitter:description") ??
    meta.get("description");
  const rawImage =
    meta.get("og:image") ??
    meta.get("og:image:url") ??
    meta.get("og:image:secure_url") ??
    meta.get("twitter:image") ??
    meta.get("twitter:image:src");
  const rawSiteName = meta.get("og:site_name");

  return {
    url: url.toString(),
    title: cleanText(rawTitle, 180),
    description: cleanText(rawDescription, 320),
    imageUrl: resolveHttpUrl(rawImage, url),
    siteName: cleanText(rawSiteName, 80),
  };
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function fetchPageMetadata(url: URL): Promise<LinkMetadata | null> {
  try {
    const response = await fetch(url.toString(), {
      redirect: "follow",
      headers: {
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "User-Agent":
          "Mozilla/5.0 (compatible; SpitiLinkPreview/1.0; +https://spiti.local)",
      },
    });
    if (!response.ok) {
      return null;
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml")
    ) {
      return null;
    }
    const html = (await response.text()).slice(0, 800_000);
    return parseMetadata(html, url);
  } catch {
    return null;
  }
}

function oEmbedEndpoint(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const encoded = encodeURIComponent(url.toString());

  if (
    host === "youtu.be" ||
    host === "youtube.com" ||
    host.endsWith(".youtube.com") ||
    host.endsWith("youtube-nocookie.com")
  ) {
    return `https://www.youtube.com/oembed?format=json&url=${encoded}`;
  }
  if (host.endsWith("vimeo.com")) {
    return `https://vimeo.com/api/oembed.json?url=${encoded}`;
  }
  if (host.endsWith("spotify.com")) {
    return `https://open.spotify.com/oembed?url=${encoded}`;
  }
  if (host.endsWith("soundcloud.com")) {
    return `https://soundcloud.com/oembed?format=json&url=${encoded}`;
  }
  if (host.endsWith("instagram.com") || host === "instagr.am") {
    return `https://www.instagram.com/oembed/?url=${encoded}`;
  }
  if (host === "x.com" || host === "twitter.com") {
    return `https://publish.twitter.com/oembed?url=${encoded}`;
  }
  return null;
}

async function fetchOEmbed(url: URL): Promise<Partial<LinkMetadata> | null> {
  const endpoint = oEmbedEndpoint(url);
  if (!endpoint) return null;

  try {
    const response = await fetch(endpoint, {
      redirect: "follow",
      headers: {
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (compatible; SpitiLinkPreview/1.0; +https://spiti.local)",
      },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as OEmbedPayload;
    if (!payload || typeof payload !== "object") return null;

    const result: Partial<LinkMetadata> = {};
    const title = cleanText(
      typeof payload.title === "string" ? payload.title : undefined,
      180,
    );
    if (title) result.title = title;
    const imageUrl = resolveHttpUrl(
      typeof payload.thumbnail_url === "string"
        ? payload.thumbnail_url
        : undefined,
      url,
    );
    if (imageUrl) result.imageUrl = imageUrl;
    const siteName = cleanText(
      typeof payload.provider_name === "string"
        ? payload.provider_name
        : undefined,
      80,
    );
    if (siteName) result.siteName = siteName;
    return result;
  } catch {
    return null;
  }
}

export const fetchLinkMetadata = action({
  args: {
    url: v.string(),
  },
  handler: async (_ctx, args): Promise<LinkMetadata> => {
    const url = normalizeUrl(args.url);
    const host = url.hostname.replace(/^www\./, "");
    const fallback: LinkMetadata = {
      url: url.toString(),
      title: host,
      siteName: host,
    };

    const [page, embed] = await Promise.all([
      withTimeout(fetchPageMetadata(url), 7000),
      withTimeout(fetchOEmbed(url), 5000),
    ]);

    const metadata: LinkMetadata = page ?? fallback;
    if (!embed) return metadata;

    return {
      ...metadata,
      title: embed.title ?? metadata.title,
      description: metadata.description ?? embed.description,
      imageUrl: metadata.imageUrl ?? embed.imageUrl,
      siteName: embed.siteName ?? metadata.siteName,
    };
  },
});
