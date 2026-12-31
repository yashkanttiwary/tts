import React from 'react';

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
    { id: 'en', label: 'English', sub: 'Standard' },
    { id: 'hi', label: 'Hindi', sub: 'हिन्दी' },
    { id: 'hinglish', label: 'Hinglish', sub: 'Bilingual' },
  ];

  return (
    <div className="space-y-2.5">
      <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
        Language &amp; Accent
      </span>

      <div
        className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800"
        role="radiogroup"
        aria-label="Speech language"
      >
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
              className={`px-2 py-2 min-h-[44px] rounded-lg transition-all text-left flex flex-col justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isSelected
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm ring-1 ring-blue-600/30 dark:ring-cyan-400/50'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold truncate">{opt.label}</span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-cyan-400 shrink-0"
                  />
                )}
              </div>
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate mt-0.5">
                {opt.sub}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguageSelector;