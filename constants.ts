export const VOICE_CATEGORIES = [
    {
        name: 'American',
        voices: [
            { name: 'Zephyr', displayName: 'Zephyr (Female, Warm)', sampleText: "The quick brown fox jumps over the lazy dog." },
            { name: 'Charon', displayName: 'Charon (Male, Deep)', sampleText: "Innovation distinguishes between a leader and a follower." },
        ]
    },
    {
        name: 'British',
        voices: [
            { name: 'Puck', displayName: 'Puck (Male, Cheerful)', sampleText: "To be, or not to be, that is the question." },
        ]
    },
    {
        name: 'African',
        voices: [
            { name: 'Fenrir', displayName: 'Fenrir (Female, Assertive)', sampleText: "The sun does not forget a village just because it is small." },
            { name: 'Kore', displayName: 'Kore (Female, Melodious)', sampleText: "A single bracelet does not jingle." },
        ]
    }
];

// A flattened list for easy lookups
export const VOICES = VOICE_CATEGORIES.flatMap(category => category.voices);