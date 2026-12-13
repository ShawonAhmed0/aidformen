/**
 * Turns a YouTube or Facebook watch URL into its embed form.
 *
 * Returns null for anything unrecognised, so a pasted link is only ever
 * rendered in an iframe when we know the shape of it — an arbitrary URL in a
 * frame would let whoever stored it embed anything at all.
 *
 * Lives in its own module rather than beside the archive types so that any
 * future feature framing stored links shares this one allowlist instead of
 * growing a second copy that can drift apart.
 */
export type VideoPlatform = "youtube" | "facebook";

const facebookHosts = new Set(["facebook.com", "m.facebook.com", "web.facebook.com", "fb.watch"]);

/** Which site a link points at, by host alone; null for anything else. */
export function videoPlatform(raw: string): VideoPlatform | null {
  let host: string;
  try {
    host = new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
  if (host === "youtu.be" || host === "youtube.com" || host === "m.youtube.com") return "youtube";
  if (facebookHosts.has(host)) return "facebook";
  return null;
}

export function toEmbedUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
  }

  if (host === "youtube.com" || host === "m.youtube.com") {
    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (url.pathname.startsWith("/shorts/")) {
      const id = url.pathname.split("/")[2];
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (url.pathname.startsWith("/embed/")) return url.toString();
  }

  if (facebookHosts.has(host)) {
    // Links copied on a phone are often m. or web.facebook.com; the player
    // wants the desktop address of the same video.
    if (host !== "fb.watch") url.hostname = "www.facebook.com";
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
      url.toString()
    )}&show_text=false`;
  }

  return null;
}
