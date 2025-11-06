import React from 'react';
import { Loader } from './Loader';

interface SpeakButtonProps {
  onSpeak: () => void;
  onStop: () => void;
  isLoading: boolean;
  isPlaying: boolean;
}

const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const StopIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 10h6v4H9z" />
    </svg>
);

export const SpeakButton: React.FC<SpeakButtonProps> = ({ onSpeak, onStop, isLoading, isPlaying }) => {
  const handleClick = () => {
    if (isPlaying) {
      onStop();
    } else {
      onSpeak();
    }
  };
  
  const isDisabled = isLoading;
  let content;

  if (isLoading) {
    content = (
      <>
        <Loader />
        <span>Generating...</span>
      </>
    );
  } else if (isPlaying) {
    content = (
      <>
        <StopIcon />
        <span>Stop</span>
      </>
    );
  } else {
    content = (
      <>
        <PlayIcon />
        <span>Speak</span>
      </>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={isDisabled}
      className="inline-flex items-center justify-center gap-2 w-40 px-6 py-3 font-semibold text-white bg-cyan-600 rounded-full shadow-lg transition-transform transform hover:scale-105 hover:bg-cyan-500 focus:outline-none focus:ring-4 focus:ring-cyan-500 focus:ring-opacity-50 disabled:bg-slate-600 disabled:cursor-not-allowed disabled:transform-none"
    >
      {content}
    </button>
  );
};