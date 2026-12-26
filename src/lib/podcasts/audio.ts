import "server-only";

export type AudioFile = { type: string; bytes: number | null };

const NOT_AUDIO =
  "That link isn't an audio file. Paste a direct link to an .mp3 or .m4a file, not to the page it's on.";
const UNREACHABLE = "That audio link didn't open. Check it in a private browser window and try again.";

// MP3 and M4A are the two audio formats every podcast app plays.
function audioType(contentType: string, url: URL): string | null {
  const type = contentType.split(";")[0].trim().toLowerCase();
  if (["audio/mpeg", "audio/mp3", "audio/x-mp3", "audio/mpeg3"].includes(type)) {
    return "audio/mpeg";
  }
  if (["audio/mp4", "audio/m4a", "audio/x-m4a", "audio/aac"].includes(type)) {
    return "audio/x-m4a";
  }
  // Plenty of file hosts label every download as a generic binary.
  if (type === "" || type.endsWith("/octet-stream")) {
    if (/\.mp3$/i.test(url.pathname)) return "audio/mpeg";
    if (/\.m4a$/i.test(url.pathname)) return "audio/x-m4a";
  }
  return null;
}

/**
 * Asks the audio host for one byte of the file, which is enough to learn its
 * type and size. The feed must state both. Every hop has to be https and only
 * those two facts are returned, so an editor's link can't be used to read
 * something on the server's own network.
 */
export async function inspectAudioUrl(link: string): Promise<AudioFile | { error: string }> {
  try {
    let url = new URL(link);
    for (let hop = 0; hop < 5; hop += 1) {
      if (url.protocol !== "https:") return { error: "Audio links must start with https://." };

      const response = await fetch(url, {
        headers: { Range: "bytes=0-0" },
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      await response.body?.cancel();

      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        url = new URL(location, url);
        continue;
      }
      if (!response.ok) return { error: UNREACHABLE };

      const type = audioType(response.headers.get("content-type") ?? "", url);
      if (!type) return { error: NOT_AUDIO };

      // "bytes 0-0/12345678" when the host honours the range, else the full length.
      const total =
        response.status === 206
          ? response.headers.get("content-range")?.split("/")[1]
          : response.headers.get("content-length");
      const bytes = Number(total);
      return { type, bytes: Number.isSafeInteger(bytes) && bytes > 0 ? bytes : null };
    }
  } catch {
    // Bad address, no DNS record, timeout, broken certificate: same advice.
  }
  return { error: UNREACHABLE };
}
