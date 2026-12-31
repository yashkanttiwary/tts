import React from 'react';
import { Languages, Check } from 'lucide-react';

interface LanguageSelectorProps {
  selectedLanguage: string;
  onSelect: (lang: string) => void;
  disabled?: boolean;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage,
  onSelect,
  disabled,
}) => {
  const options = [
    { id: 'en', label: 'English', sub: 'Standard', flag: '🇺🇸', colSpan: 'col-span-1' },
    { id: 'hi', label: 'Hindi', sub: 'हिंदी', flag: '🇮🇳', colSpan: 'col-span-1' },
    { id: 'hinglish', label: 'Hinglish', sub: 'Conversational Mix', flag: '🇮🇳', colSpan: 'col-span-2' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-700/60">
        <Languages className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
          Language
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Speech language">
        {options.map((opt) => {
          const isSelected = selectedLanguage === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(opt.id)}
              disabled={disabled}
              className={`relative ${opt.colSpan} p-3 rounded-xl border transition-all duration-150 text-center flex flex-col items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isSelected
                  ? 'bg-emerald-50 dark:bg-emerald-900/25 border-emerald-500 shadow-sm'
                  : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 hover:border-emerald-300 dark:hover:border-slate-600'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className="text-xl" aria-hidden="true">
                {opt.flag}
              </span>
              <div className="flex flex-col items-center">
                <span
                  className={`text-sm font-bold flex items-center gap-1 ${
                    isSelected
                      ? 'text-emerald-800 dark:text-emerald-200'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                </span>
                <span
                  className={`text-[11px] font-medium ${
                    isSelected
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {opt.sub}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguageSelector;