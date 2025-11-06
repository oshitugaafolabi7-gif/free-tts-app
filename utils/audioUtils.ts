declare var lamejs: any; // For lamejs loaded from CDN

/**
 * Decodes a base64 string into a Uint8Array.
 * @param base64 The base64 encoded string.
 * @returns A Uint8Array containing the decoded binary data.
 */
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a Uint8Array into a base64 string.
 * @param bytes The Uint8Array to encode.
 * @returns A base64 encoded string.
 */
export function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

/**
 * Decodes raw PCM audio data into an AudioBuffer.
 * The Gemini TTS API returns single-channel (mono), 24kHz, 16-bit raw PCM data.
 * @param data The raw PCM audio data as a Uint8Array.
 * @param ctx The AudioContext to use for creating the AudioBuffer.
 * @returns A promise that resolves to an AudioBuffer.
 */
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const channelData = buffer.getChannelData(0);

  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  
  return buffer;
}


// --- Download Utilities ---

function interleave(inputL: Float32Array): Int16Array {
    const length = inputL.length;
    const result = new Int16Array(length);
    for (let i = 0; i < length; i++) {
        const s = Math.max(-1, Math.min(1, inputL[i]));
        result[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return result;
}

function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
}

export function bufferToWav(buffer: AudioBuffer): Blob {
    const channelData = buffer.getChannelData(0);
    const samples = interleave(channelData);
    const dataView = new DataView(new ArrayBuffer(44 + samples.length * 2));
    
    // RIFF chunk descriptor
    writeString(dataView, 0, 'RIFF');
    dataView.setUint32(4, 36 + samples.length * 2, true);
    writeString(dataView, 8, 'WAVE');
    // "fmt " sub-chunk
    writeString(dataView, 12, 'fmt ');
    dataView.setUint32(16, 16, true); // subchunk1 size
    dataView.setUint16(20, 1, true); // audio format 1 = PCM
    dataView.setUint16(22, 1, true); // num channels
    dataView.setUint32(24, buffer.sampleRate, true); // sample rate
    dataView.setUint32(28, buffer.sampleRate * 2, true); // byte rate
    dataView.setUint16(32, 2, true); // block align
    dataView.setUint16(34, 16, true); // bits per sample
    // "data" sub-chunk
    writeString(dataView, 36, 'data');
    dataView.setUint32(40, samples.length * 2, true);
    // Write PCM samples
    for (let i = 0; i < samples.length; i++) {
        dataView.setInt16(44 + i * 2, samples[i], true);
    }

    return new Blob([dataView], { type: 'audio/wav' });
}

export function bufferToMp3(buffer: AudioBuffer): Blob {
    const channelData = buffer.getChannelData(0);
    const samples = interleave(channelData);
    const mp3encoder = new lamejs.Mp3Encoder(1, buffer.sampleRate, 128); // mono, 24kHz, 128kbps
    const mp3Data = [];

    const sampleBlockSize = 1152; //can be anything but make it a multiple of 576 to make encoders life easier
    for (let i = 0; i < samples.length; i += sampleBlockSize) {
        const sampleChunk = samples.subarray(i, i + sampleBlockSize);
        const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
        if (mp3buf.length > 0) {
            mp3Data.push(mp3buf);
        }
    }
    const mp3buf = mp3encoder.flush();
    if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
    }
    
    return new Blob(mp3Data.map(d => new Uint8Array(d.buffer)), { type: 'audio/mp3' });
}

export function bufferToMp4(buffer: AudioBuffer, callback: (blob: Blob | null) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d')!;
    
    const audioContext = new AudioContext();
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    
    source.connect(analyser);

    const destination = audioContext.createMediaStreamDestination();
    source.connect(destination);
    
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(destination.stream);

    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => callback(new Blob(chunks, { type: 'video/mp4' }));

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    let frameId: number;

    const draw = () => {
        analyser.getByteFrequencyData(dataArray);
        
        ctx.fillStyle = '#0f172a'; // bg-slate-900
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const avg = dataArray.reduce((a, b) => a + b) / bufferLength;
        const radius = 20 + (avg / 255) * 50;
        const opacity = 0.5 + (avg / 255) * 0.5;
        
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(22, 163, 175, ${opacity})`; // cyan-600
        ctx.fill();

        frameId = requestAnimationFrame(draw);
    };

    source.onended = () => {
        recorder.stop();
        cancelAnimationFrame(frameId);
    };

    recorder.start();
    source.start();
    draw();
}