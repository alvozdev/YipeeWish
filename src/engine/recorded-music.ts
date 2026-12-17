/**
 * Licensed recordings are relative, bundled asset paths, never URLs obtained
 * from card payloads. Card payloads still contain only a built-in track ID.
 */
export async function renderRecorded(
  asset: string,
  sampleRate: number,
  seconds?: number,
): Promise<AudioBuffer | null> {
  if (!/^\/audio\/[a-z0-9-]+\.mp3$/.test(asset)) return null;
  try {
    const response = await fetch(asset);
    if (!response.ok) return null;
    const decoder = new OfflineAudioContext(2, 1, sampleRate);
    const input = await decoder.decodeAudioData(await response.arrayBuffer());
    if (!input.length) return null;
    if (seconds == null) return input;
    const length = Math.max(1, Math.round(seconds * sampleRate));
    const out = new AudioBuffer({ numberOfChannels: 2, length, sampleRate });
    const fade = Math.min(length, Math.round(.55 * sampleRate));
    for (let c = 0; c < 2; c++) {
      const src = input.getChannelData(Math.min(c, input.numberOfChannels - 1)), dest = out.getChannelData(c);
      for (let i = 0; i < length; i++) dest[i] = src[i % src.length] * Math.min(1, (length - 1 - i) / Math.max(1, fade));
    }
    return out;
  } catch { return null; }
}
