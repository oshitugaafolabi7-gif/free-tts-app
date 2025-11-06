import React from 'react';

interface SpeechRateSliderProps {
  rate: number;
  onRateChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  disabled: boolean;
}

export const SpeechRateSlider: React.FC<SpeechRateSliderProps> = ({ rate, onRateChange, disabled }) => {
  return (
    <div>
      <label htmlFor="speech-rate-slider" className="block text-sm font-medium text-slate-300 mb-2">
        Speech Rate ({rate.toFixed(1)}x)
      </label>
      <input
        id="speech-rate-slider"
        type="range"
        min="0.5"
        max="3.0"
        step="0.1"
        value={rate}
        onChange={onRateChange}
        disabled={disabled}
        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-cyan-500"
      />
    </div>
  );
};