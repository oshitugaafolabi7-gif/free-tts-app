import React, { useState } from 'react';
import TTS from './components/TTS';
import LiveConversation from './components/LiveConversation';
import { Header } from './components/Header';

type Mode = 'tts' | 'live';

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>('tts');

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center p-4 font-sans">
      <div className="w-full max-w-xl mx-auto">
        <Header />
        
        <div className="flex justify-center mb-6 border-b border-slate-700">
          <button
            onClick={() => setMode('tts')}
            className={`px-4 py-2 text-lg font-semibold transition-colors duration-200 ${mode === 'tts' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'}`}
          >
            Text-to-Speech
          </button>
          <button
            onClick={() => setMode('live')}
            className={`px-4 py-2 text-lg font-semibold transition-colors duration-200 ${mode === 'live' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'}`}
          >
            Live Conversation
          </button>
        </div>

        {mode === 'tts' ? <TTS /> : <LiveConversation />}

        <footer className="text-center mt-8 text-slate-500 text-sm">
            <p>Powered by Google Gemini</p>
        </footer>
      </div>
    </div>
  );
};

export default App;