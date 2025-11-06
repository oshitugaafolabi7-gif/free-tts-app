import React from 'react';
import { VOICE_CATEGORIES } from '../constants';
import { Loader } from './Loader';

type PreviewState = {
    voice: string | null;
    isLoading: boolean;
    isPlaying: boolean;
};

interface VoiceSelectorProps {
    selectedVoice: string;
    onVoiceSelect: (displayName: string) => void;
    onPreview: (displayName: string) => void;
    disabled: boolean;
    previewState: PreviewState | null;
}

const PlayIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8.002v3.996a1 1 0 001.555.832l3.197-1.998a1 1 0 000-1.664l-3.197-1.998z" clipRule="evenodd" /></svg>);
const SpeakerIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 animate-pulse" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" /></svg>);

export const VoiceSelector: React.FC<VoiceSelectorProps> = ({ selectedVoice, onVoiceSelect, onPreview, disabled, previewState }) => {
    return (
        <div className="space-y-4">
            {VOICE_CATEGORIES.map(category => (
                <div key={category.name}>
                    <h3 className="text-lg font-semibold text-slate-300 mb-2">{category.name}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {category.voices.map(voice => {
                            const isSelected = selectedVoice === voice.displayName;
                            const isPreviewing = previewState?.voice === voice.displayName;
                            const isPreviewLoading = isPreviewing && previewState?.isLoading;
                            const isPreviewPlaying = isPreviewing && previewState?.isPlaying;

                            return (
                                <div
                                    key={voice.name}
                                    onClick={() => !disabled && onVoiceSelect(voice.displayName)}
                                    className={`flex justify-between items-center p-3 rounded-lg border-2 transition-all duration-200 ${
                                        isSelected ? 'bg-cyan-900/50 border-cyan-500' : 'bg-slate-700 border-slate-600'
                                    } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-cyan-600'}`}
                                >
                                    <span className="font-medium text-sm">{voice.displayName}</span>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            !disabled && onPreview(voice.displayName);
                                        }}
                                        disabled={disabled || (previewState !== null && previewState.voice !== voice.displayName)}
                                        className="flex items-center justify-center gap-1.5 text-xs px-2 py-1 rounded-full bg-slate-600 hover:bg-slate-500 text-white disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                                    >
                                        {isPreviewLoading ? <Loader /> : isPreviewPlaying ? <SpeakerIcon /> : <PlayIcon />}
                                        <span>{isPreviewPlaying ? "Playing..." : "Preview"}</span>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
};