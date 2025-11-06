import React, { useState, useCallback, useRef } from 'react';
import { VoiceSelector } from './VoiceSelector';
import { TextAreaInput } from './TextAreaInput';
import { SpeakButton } from './SpeakButton';
import { ErrorMessage } from './ErrorMessage';
import { DownloadOptions } from './DownloadOptions';
import { generateSpeech } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';
import { VOICES, VOICE_CATEGORIES } from '../constants';
import { SpeechRateSlider } from './SpeechRateSlider';

type PreviewState = {
    voice: string | null;
    isLoading: boolean;
    isPlaying: boolean;
};

const TTS: React.FC = () => {
  const [text, setText] = useState<string>('Hello! I am a friendly voice powered by Gemini. You can type anything here and I will read it for you.');
  const [selectedVoice, setSelectedVoice] = useState<string>(VOICE_CATEGORIES[0].voices[0].displayName);
  const [speechRate, setSpeechRate] = useState<number>(1.4);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedAudioBuffer, setGeneratedAudioBuffer] = useState<AudioBuffer | null>(null);
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const previewSourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const stopPlayback = useCallback((source: 'main' | 'preview' = 'main') => {
    if (source === 'main' && sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
        setIsPlaying(false);
    }
    if (source === 'preview' && previewSourceNodeRef.current) {
        previewSourceNodeRef.current.stop();
        previewSourceNodeRef.current.disconnect();
        previewSourceNodeRef.current = null;
        setPreviewState(prev => prev ? { ...prev, isPlaying: false } : null);
    }
  }, []);

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSpeechRate(parseFloat(e.target.value));
  };
  
  const handleClearText = () => {
    setText('');
  };

  const initAudioContext = useCallback(() => {
     if (!audioContextRef.current) {
      try {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      } catch (e) {
        setError('AudioContext is not supported by your browser.');
        return false;
      }
    }
    if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
    }
    return true;
  }, []);

  const handlePreview = useCallback(async (voiceDisplayName: string) => {
    if (!initAudioContext()) return;

    stopPlayback('main');
    stopPlayback('preview');
    setError(null);
    setPreviewState({ voice: voiceDisplayName, isLoading: true, isPlaying: false });

    try {
        const voice = VOICES.find(v => v.displayName === voiceDisplayName);
        if (!voice || !voice.sampleText) {
            throw new Error("Voice sample not found.");
        }

        const base64Audio = await generateSpeech(voice.sampleText, voice.name, 1.0); // Previews are at normal speed
         if (!base64Audio || !audioContextRef.current) {
            throw new Error('No audio data received for preview.');
        }

        const audioData = decode(base64Audio);
        const audioBuffer = await decodeAudioData(audioData, audioContextRef.current);
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        
        source.onended = () => {
            setPreviewState(null);
            previewSourceNodeRef.current = null;
        };
        
        source.start(0);
        previewSourceNodeRef.current = source;
        setPreviewState({ voice: voiceDisplayName, isLoading: false, isPlaying: true });

    } catch (err) {
        setError("Could not play preview. Please try again.");
        setPreviewState(null);
    }
  }, [initAudioContext, stopPlayback]);

  const handleSpeak = useCallback(async () => {
    if (!text.trim()) {
      setError('Please enter some text to speak.');
      return;
    }
    if (!initAudioContext()) return;

    setIsLoading(true);
    setError(null);
    setGeneratedAudioBuffer(null);
    stopPlayback('main');
    stopPlayback('preview');

    try {
      const voiceName = VOICES.find(v => v.displayName === selectedVoice)?.name ?? VOICES[0].name;
      const base64Audio = await generateSpeech(text, voiceName, speechRate);
      
      if (!base64Audio || !audioContextRef.current) {
        throw new Error('No audio data received from the API.');
      }

      const audioData = decode(base64Audio);
      const audioBuffer = await decodeAudioData(audioData, audioContextRef.current);
      setGeneratedAudioBuffer(audioBuffer);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => {
        setIsPlaying(false);
        sourceNodeRef.current = null;
      };
      
      source.start(0);
      sourceNodeRef.current = source;
      setIsPlaying(true);

    } catch (err: any) {
      console.error("Speech generation failed:", err);
      let userFriendlyMessage = "An unexpected error occurred. Please try again.";
      if (err instanceof Error) {
        const message = err.message.toLowerCase();
        if (message.includes('api key')) {
          userFriendlyMessage = "There seems to be an issue with the API key. Please ensure it is configured correctly.";
        } else if (message.includes('network') || message.includes('failed to fetch')) {
          userFriendlyMessage = "A network error occurred. Please check your internet connection and try again.";
        } else if (message.includes('no audio data')) {
          userFriendlyMessage = "The AI could not generate audio for the provided text. Please try different wording or another voice.";
        } else if (message.includes('browser')) {
           userFriendlyMessage = "Your browser's audio system encountered an issue. Please try refreshing the page or using a different browser.";
        }
      }
      setError(userFriendlyMessage);
    } finally {
      setIsLoading(false);
    }
  }, [text, selectedVoice, speechRate, stopPlayback, initAudioContext]);

  return (
    <main className="bg-slate-800 rounded-lg shadow-2xl p-6 md:p-8 space-y-6">
        <VoiceSelector
            selectedVoice={selectedVoice}
            onVoiceSelect={setSelectedVoice}
            onPreview={handlePreview}
            disabled={isLoading || isPlaying || previewState?.isLoading || false}
            previewState={previewState}
        />
        <TextAreaInput
            value={text}
            onTextChange={(e) => setText(e.target.value)}
            onClear={handleClearText}
            disabled={isLoading || isPlaying}
        />
        <SpeechRateSlider
          rate={speechRate}
          onRateChange={handleRateChange}
          disabled={isLoading || isPlaying}
        />
        <div className="flex flex-col justify-center items-center gap-4">
            <SpeakButton
                onSpeak={handleSpeak}
                onStop={() => stopPlayback('main')}
                isLoading={isLoading}
                isPlaying={isPlaying}
            />
        </div>
        <DownloadOptions audioBuffer={generatedAudioBuffer} />
        {error && <ErrorMessage message={error} />}
    </main>
  );
};

export default TTS;