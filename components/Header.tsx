import React from 'react';

const SoundWaveIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 10v4" /><path d="M6 7v10" /><path d="M10 4v16" /><path d="M14 7v10" /><path d="M18 10v4" />
    </svg>
);

export const Header: React.FC = () => {
  return (
    <header className="text-center mb-8">
      <div className="flex justify-center items-center gap-4 mb-4">
        <SoundWaveIcon />
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 text-transparent bg-clip-text">
          Voxy
        </h1>
      </div>
      <p className="text-slate-400 text-lg">
        Advanced Text-to-Speech & Live Conversation Suite
      </p>
    </header>
  );
};