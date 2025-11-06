import React from 'react';

interface TextAreaInputProps {
  value: string;
  onTextChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onClear: () => void;
  disabled: boolean;
}

export const TextAreaInput: React.FC<TextAreaInputProps> = ({ value, onTextChange, onClear, disabled }) => {
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <label htmlFor="text-input" className="block text-sm font-medium text-slate-300">
          Enter Text
        </label>
        <button
          onClick={onClear}
          disabled={disabled || !value}
          className="text-xs text-slate-400 hover:text-white disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
        >
          Clear Text
        </button>
      </div>
      <textarea
        id="text-input"
        value={value}
        onChange={onTextChange}
        disabled={disabled}
        rows={6}
        className="w-full bg-slate-700 border border-slate-600 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed resize-none"
        placeholder="Type something here..."
      />
    </div>
  );
};