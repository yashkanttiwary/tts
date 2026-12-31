/* eslint-disable no-restricted-globals */

const writeString = (view: DataView, offset: number, str: string) => {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
};

const pcmToWav = (pcmData: ArrayBuffer, sampleRate = 24000): ArrayBuffer => {
  const headerLength = 44;
  const buffer = new ArrayBuffer(headerLength + pcmData.byteLength);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmData.byteLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, pcmData.byteLength, true);

  const pcmArray = new Uint8Array(pcmData);
  const wavArray = new Uint8Array(buffer, headerLength);
  wavArray.set(pcmArray);

  return buffer;
};

const mergeBuffers = (buffers: Uint8Array[]): Uint8Array => {
  const totalLength = buffers.reduce((acc, b) => acc + b.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const b of buffers) {
    result.set(b, offset);
    offset += b.length;
  }
  return result;
};

const convertInt16ToFloat32 = (pcmData: Uint8Array): Float32Array => {
  const usableBytes = pcmData.byteLength - (pcmData.byteLength % 2);
  const sampleCount = usableBytes / 2;
  const view = new DataView(pcmData.buffer, pcmData.byteOffset, usableBytes);
  const float32Data = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32Data[i] = view.getInt16(i * 2, true) / 32768.0;
  }
  return float32Data;
};

const base64ToUint8Array = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

function splitTextIdeally(text: string, maxLength: number): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLength) return [trimmed];

  const chunks: string[] = [];
  let currentText = trimmed;

  const sentenceEndings = [
    '. ', '! ', '? ', '.\n', '!\n', '?\n', '." ', '!" ', '?" ',
    '। ', '।\n', '॥ ', '॥\n',
  ];

  while (currentText.length > 0) {
    if (currentText.length <= maxLength) {
      chunks.push(currentText);
      break;
    }

    let splitIndex = -1;
    const minSearch = Math.floor(maxLength * 0.75);

    for (let i = maxLength; i > minSearch; i--) {
      const char = currentText[i];
      if (char === '\n' && currentText[i - 1] === '\n') {
        splitIndex = i;
        break;
      }
      for (const end of sentenceEndings) {
        if (i - end.length >= 0 && currentText.slice(i - end.length, i) === end) {
          splitIndex = i;
          break;
        }
      }
      if (splitIndex !== -1) break;
    }

    if (splitIndex <= 0) {
      splitIndex = currentText.lastIndexOf(' ', maxLength);
    }

    if (splitIndex <= 0) {
      splitIndex = maxLength;
    }

    const piece = currentText.substring(0, splitIndex).trim();
    if (piece.length > 0) {
      chunks.push(piece);
    }
    currentText = currentText.substring(splitIndex).trim();
  }

  return chunks;
}

self.onmessage = (e: MessageEvent) => {
  const { type, payload, id } = e.data;

  try {
    switch (type) {
      case 'SPLIT_TEXT': {
        const { text, chunkSize } = payload;
        const chunks = splitTextIdeally(text, chunkSize);
        self.postMessage({ type: 'SPLIT_COMPLETE', id, payload: chunks });
        break;
      }

      case 'PROCESS_PCM': {
        const { base64 } = payload;
        const pcmUint8 = base64ToUint8Array(base64);
        const float32 = convertInt16ToFloat32(pcmUint8);

        (self as any).postMessage(
          { type: 'PROCESS_COMPLETE', id, payload: { pcmUint8, float32 } },
          [pcmUint8.buffer, float32.buffer]
        );
        break;
      }

      case 'EXPORT_WAV': {
        const { chunks } = payload;
        const merged = mergeBuffers(chunks);
        const wavBuffer = pcmToWav(merged.buffer);
        (self as any).postMessage(
          { type: 'EXPORT_COMPLETE', id, payload: wavBuffer },
          [wavBuffer]
        );
        break;
      }

      default:
        console.warn('Unknown worker message type:', type);
    }
  } catch (error: any) {
    self.postMessage({ type: 'ERROR', id, payload: error.message });
  }
};
