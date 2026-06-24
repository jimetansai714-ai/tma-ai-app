/**
 * Utility to extract the audio track from a media file (video or audio)
 * and compress/downsample it to 16kHz mono 16-bit PCM WAV.
 */
export async function extractAndCompressAudio(
  file: File,
  onProgress: (status: string) => void
): Promise<{ base64: string; mimeType: string }> {
  onProgress("အသံလှိုင်း ဖော်ထုတ်ရန် ပြင်ဆင်နေသည်... (Initializing audio decoder...)");

  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) {
    throw new Error("Web Audio API is not supported in this browser.");
  }

  const audioCtx = new AudioContextClass();

  onProgress("မီဒီယာဖိုင်ကို ဖတ်ရှုနေသည်... (Reading media file...)");
  const arrayBuffer = await file.arrayBuffer();

  onProgress("ဗီဒီယိုထဲမှ အသံလမ်းကြောင်းကို ထုတ်ယူနေသည်... (Decoding audio stream...)");
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  } catch (err: any) {
    console.error("Audio decoding failed:", err);
    throw new Error(
      "အသံဖိုင်/ဗီဒီယိုဖိုင်မှ အသံလိုင်းကို ထုတ်ယူ၍မရပါ။ ဖိုင် ပျက်စီးနေခြင်း သို့မဟုတ် ဘရောက်ဆာမှ မထောက်ပံ့သော ပုံစံဖြစ်နိုင်ပါသည်။ (Failed to decode audio track. Make sure it is a valid format.)"
    );
  } finally {
    await audioCtx.close();
  }

  onProgress("အသံဖိုင်အရွယ်အစား ချုံ့နေသည်... (Downsampling to 16kHz mono...)");
  // Downsample to 16000Hz, Mono for tiny payload
  const targetSampleRate = 16000;
  const numberOfChannels = 1; // mono
  const duration = audioBuffer.duration;
  const targetLength = Math.floor(duration * targetSampleRate);

  const offlineCtx = new OfflineAudioContext(
    numberOfChannels,
    targetLength,
    targetSampleRate
  );

  const bufferSource = offlineCtx.createBufferSource();
  bufferSource.buffer = audioBuffer;
  bufferSource.connect(offlineCtx.destination);
  bufferSource.start();

  onProgress("အသံဖိုင်ကို စနစ်တကျ ပြန်လည်စုစည်းနေသည်... (Rendering optimized audio track...)");
  const renderedBuffer = await offlineCtx.startRendering();

  onProgress("WAVE audio ခေါင်းစဉ် တပ်ဆင်နေသည်... (Formatting WAV audio header...)");
  const wavBuffer = audioBufferToWav(renderedBuffer);

  onProgress("AI ဆီသို့ ပေးပို့ရန် ကုဒ်ပြောင်းနေသည်... (Encoding audio payload...)");
  const base64 = arrayBufferToBase64(wavBuffer);

  return {
    base64,
    mimeType: "audio/wav",
  };
}

function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numOfChan = buffer.numberOfChannels;
  const lrate = buffer.sampleRate;
  const format = 1; // raw PCM
  const bitDepth = 16;

  let result;
  if (numOfChan === 1) {
    result = buffer.getChannelData(0);
  } else {
    // Merge channels to mono
    const c0 = buffer.getChannelData(0);
    const c1 = buffer.getChannelData(1);
    result = new Float32Array(c0.length);
    for (let i = 0; i < c0.length; i++) {
      result[i] = (c0[i] + c1[i]) / 2;
    }
  }

  return encodeWAV(result, lrate, bitDepth);
}

function encodeWAV(samples: Float32Array, sampleRate: number, bitDepth: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* file length */
  view.setUint32(4, 36 + samples.length * 2, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw) */
  view.setUint16(20, 1, true);
  /* channel count */
  view.setUint16(22, 1, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * 2, true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, 2, true);
  /* bits per sample */
  view.setUint16(34, bitDepth, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* data chunk length */
  view.setUint32(40, samples.length * 2, true);

  floatTo16BitPCM(view, 44, samples);

  return buffer;
}

function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, input[i]));
    output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
