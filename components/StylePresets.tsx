import React from 'react';
import { PresetOption } from '../types';

interface StylePresetsProps {
  presets: PresetOption[];
  selectedInstruction: string;
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

const StylePresets: React.FC<StylePresetsProps> = ({
  presets,
  selectedInstruction,
  onSelect,
  disabled,
}) => {
  const hasCustom = selectedInstruction.trim().length > 0;

  return (
    <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Quick Styles">
      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mr-1">
        Quick Styles
      </span>
      {presets.map((preset) => {
        const isActive = selectedInstruction.trim() === preset.prompt.trim();
        return (
          <button
            key={preset.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(preset.prompt)}
            disabled={disabled}
            className={`px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-lg transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed ${
              isActive
                ? 'bg-zinc-900 dark:bg-zinc-100 border-zinc-900 dark:border-zinc-100 text-white dark:text-zinc-900'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            {preset.label}
          </button>
        );
      })}
      {hasCustom && (
        <button
          type="button"
          onClick={() => onSelect('')}
          disabled={disabled}
          className="px-2.5 py-1.5 min-h-[40px] text-xs font-medium rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 transition-colors disabled:opacity-50"
        >
          Reset Style
        </button>
      )}
    </div>
  );
};

export default StylePresets;