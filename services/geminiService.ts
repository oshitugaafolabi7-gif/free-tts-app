import { GoogleGenAI, Modality } from "@google/genai";

// A single, shared instance of the GoogleGenAI class.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

/**
 * Generates speech from text using the Gemini API.
 * @param text The text to convert to speech.
 * @param voice The name of the voice to use.
 * @param speechRate The speaking rate (speed) of the voice.
 * @returns A promise that resolves to a base64 encoded audio string, or null if no audio is returned.
 */
export async function generateSpeech(text: string, voice: string, speechRate: number): Promise<string | null> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }

    try {
        // FIX: The 'speakingRate' property does not exist on the 'SpeechConfig' type.
        // To control the speech rate, we use SSML with a <prosody> tag as a robust alternative.
        const textToSpeak = `<speak><prosody rate="${speechRate}">${text}</prosody></speak>`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: textToSpeak }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voice },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio ?? null;

    } catch (error) {
        console.error("Error generating speech:", error);
        if (error instanceof Error) {
            // Provide a more user-friendly error message
            if (error.message.includes('API key not valid')) {
                throw new Error('The provided API key is not valid. Please check your configuration.');
            }
            throw new Error(`Failed to call the Gemini API. Please try again.`);
        }
        throw new Error("An unknown error occurred during speech generation.");
    }
}
