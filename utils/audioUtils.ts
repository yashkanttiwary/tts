/**
 * Writes an ASCII string to a DataView at a specific offset.
 */
const writeString = (view: DataView, offset: number, str: string) => {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
};

/**
 * Builds a 44-byte RIFF/WAVE header for mono 16-bit PCM audio.
 */
export const createWavHeader = (pcmByteLength: number, sampleRate = 24000): Uint8Array => {
  const headerLength = 44;
  const buffer = new ArrayBuffer(headerLength);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmByteLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, pcmByteLength, true);

  return new Uint8Array(buffer);
};

/**
 * Converts raw PCM audio data (from Gemini API) into a complete WAV ArrayBuffer.
 */
export const pcmToWav = (pcmData: ArrayBuffer, sampleRate = 24000): ArrayBuffer => {
  const header = createWavHeader(pcmData.byteLength, sampleRate);
  const buffer = new ArrayBuffer(header.byteLength + pcmData.byteLength);
  const out = new Uint8Array(buffer);
  out.set(header, 0);
  out.set(new Uint8Array(pcmData), header.byteLength);
  return buffer;
};

/**
 * Creates a WAV Blob directly from PCM chunks without allocating an extra full-file copy in memory.
 */
export const createWavBlobFromChunks = (chunks: Uint8Array[], sampleRate = 24000): Blob => {
  const totalPcmBytes = chunks.reduce((acc, c) => acc + c.byteLength, 0);
  const header = createWavHeader(totalPcmBytes, sampleRate);
  const parts: BlobPart[] = [
    header as unknown as ArrayBuffer,
    ...chunks.map((chunk) => chunk as unknown as ArrayBuffer),
  ];
  return new Blob(parts, { type: 'audio/wav' });
};

/**
 * Creates a valid 1-second silent WAV Blob URL so background audio & MediaSession
 * remain healthy across mobile and desktop browsers without broken base64 stubs.
 */
export const createSilentWavUrl = (): string => {
  const sampleRate = 8000;
  const durationSec = 1;
  const pcmBytes = sampleRate * durationSec * 2;
  const header = createWavHeader(pcmBytes, sampleRate);
  const silence = new Uint8Array(pcmBytes);
  const blob = new Blob([header as unknown as ArrayBuffer, silence as unknown as ArrayBuffer], {
    type: 'audio/wav',
  });
  return URL.createObjectURL(blob);
};

/**
 * Decodes a base64 string into a Uint8Array.
 */
export const base64ToUint8Array = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

/**
 * Merges multiple Uint8Array buffers into a single Uint8Array.
 */
export const mergeBuffers = (buffers: Uint8Array[]): Uint8Array => {
  const totalLength = buffers.reduce((acc, b) => acc + b.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const b of buffers) {
    result.set(b, offset);
    offset += b.length;
  }
  return result;
};

/**
 * Safely converts Int16 little-endian PCM bytes to Float32 for Web Audio API,
 * respecting byteOffset and trimming any trailing odd byte.
 */
export const convertInt16ToFloat32 = (pcmData: Uint8Array): Float32Array => {
  const usableBytes = pcmData.byteLength - (pcmData.byteLength % 2);
  const sampleCount = usableBytes / 2;
  const view = new DataView(pcmData.buffer, pcmData.byteOffset, usableBytes);
  const float32Data = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32Data[i] = view.getInt16(i * 2, true) / 32768.0;
  }
  return float32Data;
};

/**
 * Encodes a Uint8Array to base64 using chunked conversion to avoid main-thread stalls.
 */
export const uint8ToBase64 = (bytes: Uint8Array): string => {
  const CHUNK_SIZE = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE)));
  }
  return btoa(parts.join(''));
};