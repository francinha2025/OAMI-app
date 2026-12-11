export interface PreloadedImageBuffer {
  bytes: Uint8Array;
  format: 'JPEG' | 'PNG';
  mimeType: string;
}

const bufferCache = new Map<string, PreloadedImageBuffer | null>();

export function detectImageFormat(bytes: Uint8Array, mimeType?: string): 'JPEG' | 'PNG' {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return 'JPEG';
  }
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'PNG';
  }
  if (mimeType && mimeType.toLowerCase().includes('png')) {
    return 'PNG';
  }
  return 'JPEG';
}

function decodeDataUrlToBytes(dataUrl: string): PreloadedImageBuffer | null {
  try {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return null;
    const mimeType = match[1];
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return {
      bytes,
      format: detectImageFormat(bytes, mimeType),
      mimeType,
    };
  } catch {
    return null;
  }
}

export async function preloadImageBytes(url?: string | null): Promise<PreloadedImageBuffer | null> {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();

  if (bufferCache.has(trimmed)) {
    return bufferCache.get(trimmed) || null;
  }

  if (trimmed.startsWith('data:image/')) {
    const decoded = decodeDataUrlToBytes(trimmed);
    bufferCache.set(trimmed, decoded);
    return decoded;
  }

  const isExternal = /^https?:\/\//i.test(trimmed);
  const fetchUrl = isExternal
    ? `/api/proxy-image?url=${encodeURIComponent(trimmed)}`
    : trimmed;

  try {
    const response = await fetch(fetchUrl, { cache: 'force-cache' });
    if (!response.ok) {
      bufferCache.set(trimmed, null);
      return null;
    }
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) {
      bufferCache.set(trimmed, null);
      return null;
    }
    const arrayBuffer = await response.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length === 0) {
      bufferCache.set(trimmed, null);
      return null;
    }
    const result: PreloadedImageBuffer = {
      bytes,
      format: detectImageFormat(bytes, contentType),
      mimeType: contentType,
    };
    bufferCache.set(trimmed, result);
    return result;
  } catch {
    bufferCache.set(trimmed, null);
    return null;
  }
}

export function getProxiedImageUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return `/api/proxy-image?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}
