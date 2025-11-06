import React, { useState } from 'react';
import { bufferToWav, bufferToMp3, bufferToMp4 } from '../utils/audioUtils';
import { Loader } from './Loader';

interface DownloadOptionsProps {
  audioBuffer: AudioBuffer | null;
}

type DownloadState = 'idle' | 'loading' | 'error';
type Format = 'wav' | 'mp3' | 'mp4';

export const DownloadOptions: React.FC<DownloadOptionsProps> = ({ audioBuffer }) => {
  const [downloadState, setDownloadState] = useState<Record<Format, DownloadState>>({
    wav: 'idle',
    mp3: 'idle',
    mp4: 'idle',
  });
  
  const handleDownload = (format: Format) => {
    if (!audioBuffer) return;

    setDownloadState(prev => ({ ...prev, [format]: 'loading' }));

    try {
        let blob: Blob | null = null;
        if (format === 'wav') {
            blob = bufferToWav(audioBuffer);
            triggerDownload(blob, `voxy-speech.wav`);
            setDownloadState(prev => ({ ...prev, [format]: 'idle' }));
        } else if (format === 'mp3') {
            blob = bufferToMp3(audioBuffer);
            triggerDownload(blob, `voxy-speech.mp3`);
            setDownloadState(prev => ({ ...prev, [format]: 'idle' }));
        } else if (format === 'mp4') {
            bufferToMp4(audioBuffer, (mp4Blob) => {
                if (mp4Blob) {
                    triggerDownload(mp4Blob, `voxy-speech.mp4`);
                } else {
                    console.error("Failed to generate MP4");
                }
                setDownloadState(prev => ({ ...prev, [format]: 'idle' }));
            });
        }
    } catch (error) {
        console.error(`Failed to generate ${format}:`, error);
        setDownloadState(prev => ({ ...prev, [format]: 'error' }));
        setTimeout(() => setDownloadState(prev => ({ ...prev, [format]: 'idle' })), 3000);
    }
  };

  const triggerDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const isDisabled = !audioBuffer;

  return (
    <div className="space-y-4">
        <h3 className="text-sm font-medium text-slate-300 text-center">
            {isDisabled ? 'Generate speech to enable downloads' : 'Download Audio/Video'}
        </h3>
        <div className="flex justify-center items-center gap-4">
            {(['wav', 'mp3', 'mp4'] as const).map(format => (
                <button
                    key={format}
                    onClick={() => handleDownload(format)}
                    disabled={isDisabled || downloadState[format] === 'loading'}
                    className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-600 rounded-md transition hover:bg-slate-500 disabled:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {downloadState[format] === 'loading' ? <Loader /> : null}
                    <span>{format.toUpperCase()}</span>
                </button>
            ))}
        </div>
    </div>
  );
};