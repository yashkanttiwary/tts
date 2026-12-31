import React from 'react';
import { PresetOption } from '../types';
import { Wand2 } from 'lucide-react';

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
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-700/60">
        <Wand2 className="w-4 h-4 text-indigo-500" />
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
          Quick Styles
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {presets.map((preset) => {
          const isActive = selectedInstruction.trim() === preset.prompt.trim();
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(preset.prompt)}
              disabled={disabled}
              className={`p-2.5 min-h-[40px] text-xs font-semibold rounded-lg text-left transition-all border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-500 text-indigo-700 dark:text-indigo-200'
                  : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-slate-600'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelect('')}
          disabled={disabled}
          className="col-span-2 p-2.5 min-h-[40px] text-xs font-medium rounded-lg transition-all border border-dashed bg-slate-50 dark:bg-slate-800/30 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Reset Style
        </button>
      </div>
    </div>
  );
};

export default StylePresets;