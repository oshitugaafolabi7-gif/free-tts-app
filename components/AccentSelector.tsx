import React from 'react';
import { VOICE_CATEGORIES } from '../constants';

interface AccentSelectorProps {
  selectedAccent: string;
  onAccentChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled: boolean;
}

export const AccentSelector: React.FC<AccentSelectorProps> = ({ selectedAccent, onAccentChange, disabled }) => {
  return (
    <div>
      <label htmlFor="accent-selector" className="block text-sm font-medium text-slate-300 mb-2">
        Choose an Accent
      </label>
      <div className="relative">
        <select
          id="accent-selector"
          value={selectedAccent}
          onChange={onAccentChange}
          disabled={disabled}
          className="w-full bg-slate-700 border border-slate-600 rounded-md py-2 px-3 text-white appearance-none focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {VOICE_CATEGORIES.map((category) => (
            <option key={category.name} value={category.name}>
              {category.name}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
          </svg>
        </div>
      </div>
    </div>
  );
};