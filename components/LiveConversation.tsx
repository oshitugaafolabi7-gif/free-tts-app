
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { decode, encode, decodeAudioData } from '../utils/audioUtils';
import { ErrorMessage } from './ErrorMessage';
import { Loader } from './Loader';

// Define a local interface for the LiveSession object to provide type safety,
// as the session object type from the SDK is not explicitly exported.
interface LiveSession {
    close(): void;
    sendRealtimeInput(input: { media: { data: string; mimeType: string; } }): void;
}

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';
type TranscriptItem = { speaker: 'user' | 'model'; text: string };

const LiveConversation: React.FC = () => {
    const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
    const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
    const [error, setError] = useState<string | null>(null);
    
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const transcriptEndRef = useRef<HTMLDivElement | null>(null);

    // For seamless audio playback
    const sources = useRef<Set<AudioBufferSourceNode>>(new Set()).current;
    const nextStartTime = useRef(0);

    // For accumulating transcription
    const currentInputTranscription = useRef('');
    const currentOutputTranscription = useRef('');


    const stopConversation = useCallback(() => {
        console.log('Stopping conversation...');
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if(mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close().catch(console.error);
            inputAudioContextRef.current = null;
        }
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close().catch(console.error);
            outputAudioContextRef.current = null;
        }
        
        sources.forEach(source => source.stop());
        sources.clear();
        nextStartTime.current = 0;

        setConnectionState('disconnected');
    }, [sources]);

    const startConversation = useCallback(async () => {
        setConnectionState('connecting');
        setError(null);
        setTranscript([]);

        try {
            if (!process.env.API_KEY) {
                throw new Error("API_KEY environment variable not set.");
            }
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        console.log('Connection opened.');
                        setConnectionState('connected');
                        if (!streamRef.current || !inputAudioContextRef.current) return;
                        
                        mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);

                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                int16[i] = inputData[i] * 32768;
                            }
                            const pcmBlob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            
                            if (sessionPromiseRef.current) {
                                sessionPromiseRef.current.then((session) => {
                                    session.sendRealtimeInput({ media: pcmBlob });
                                });
                            }
                        };
                        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.outputTranscription) {
                            const text = message.serverContent.outputTranscription.text;
                            currentOutputTranscription.current += text;
                        } else if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            currentInputTranscription.current += text;
                        }

                        if (message.serverContent?.turnComplete) {
                            if (currentInputTranscription.current.trim()) {
                                setTranscript(prev => [...prev, { speaker: 'user', text: currentInputTranscription.current.trim() }]);
                            }
                             if (currentOutputTranscription.current.trim()) {
                                setTranscript(prev => [...prev, { speaker: 'model', text: currentOutputTranscription.current.trim() }]);
                            }
                            currentInputTranscription.current = '';
                            currentOutputTranscription.current = '';
                        }

                        const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64EncodedAudioString && outputAudioContextRef.current) {
                            nextStartTime.current = Math.max(nextStartTime.current, outputAudioContextRef.current.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64EncodedAudioString), outputAudioContextRef.current);
                            
                            const source = outputAudioContextRef.current.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputAudioContextRef.current.destination);
                            
                            source.addEventListener('ended', () => sources.delete(source));
                            source.start(nextStartTime.current);
                            nextStartTime.current += audioBuffer.duration;
                            sources.add(source);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Connection error:', e);
                        setError(`Connection error: ${e.message}`);
                        stopConversation();
                    },
                    onclose: (e: CloseEvent) => {
                        console.log('Connection closed.');
                        stopConversation();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });

        } catch (err: any) {
            console.error("Failed to start conversation:", err);
            setError(`Failed to start: ${err.message}`);
            stopConversation();
        }
    }, [stopConversation, sources]);
    
    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    useEffect(() => {
        // Cleanup on component unmount
        return () => {
            stopConversation();
        };
    }, [stopConversation]);

    const renderContent = () => {
        if (connectionState === 'connected' || connectionState === 'connecting') {
            return (
                <div className="w-full h-64 bg-slate-700 rounded-lg p-4 overflow-y-auto flex flex-col gap-4">
                    {transcript.map((item, index) => (
                        <div key={index} className={`flex flex-col ${item.speaker === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`max-w-xs md:max-w-md px-4 py-2 rounded-xl ${item.speaker === 'user' ? 'bg-cyan-700' : 'bg-slate-600'}`}>
                                <p className="text-white">{item.text}</p>
                            </div>
                            <p className="text-xs text-slate-400 mt-1 capitalize">{item.speaker}</p>
                        </div>
                    ))}
                    <div ref={transcriptEndRef} />
                </div>
            );
        }
        return (
            <div className="w-full h-64 bg-slate-700 rounded-lg p-4 flex items-center justify-center">
                <p className="text-slate-400">Your conversation will appear here.</p>
            </div>
        );
    };

    return (
        <main className="bg-slate-800 rounded-lg shadow-2xl p-6 md:p-8 space-y-6">
            <div className="text-center text-slate-400">
                <p>
                    {connectionState === 'connecting' && 'Connecting to Gemini...'}
                    {connectionState === 'connected' && 'You are connected. Start speaking.'}
                    {connectionState === 'disconnected' && 'Press "Start" to begin a conversation.'}
                    {connectionState === 'error' && 'An error occurred. Please try again.'}
                </p>
            </div>
            
            {renderContent()}

            <div className="flex justify-center">
                {connectionState === 'disconnected' || connectionState === 'error' ? (
                    <button onClick={startConversation} className="px-8 py-3 font-semibold text-white bg-green-600 rounded-full shadow-lg hover:bg-green-500">
                        Start Conversation
                    </button>
                ) : (
                    <button onClick={stopConversation} className="px-8 py-3 font-semibold text-white bg-red-600 rounded-full shadow-lg hover:bg-red-500 flex items-center gap-2">
                        {connectionState === 'connecting' ? <Loader /> : null}
                        {connectionState === 'connecting' ? 'Connecting...' : 'Stop Conversation'}
                    </button>
                )}
            </div>

            {error && <ErrorMessage message={error} />}
        </main>
    );
};

export default LiveConversation;