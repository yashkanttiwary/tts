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
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono mr-1">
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
            className={`px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-lg transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed ${
              isActive
                ? 'bg-blue-700 dark:bg-cyan-500 border-blue-700 dark:border-cyan-500 text-white dark:text-slate-950 font-bold shadow-sm'
                : 'bg-white dark:bg-[#090D16] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-500/60 dark:hover:border-cyan-400/60'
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
          className="px-2.5 py-1.5 min-h-[40px] text-xs font-medium rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-blue-500/60 transition-colors disabled:opacity-50"
        >
          Reset Style
        </button>
      )}
    </div>
  );
};

export default StylePresets;