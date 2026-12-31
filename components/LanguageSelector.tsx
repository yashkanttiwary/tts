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
    { id: 'en', code: 'EN', label: 'English', sub: 'Standard' },
    { id: 'hi', code: 'HI', label: 'Hindi', sub: 'हिन्दी' },
    { id: 'hinglish', code: 'HI·EN', label: 'Hinglish', sub: 'Bilingual' },
  ];

  return (
    <div className="space-y-2.5">
      <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
        Language &amp; Accent
      </span>

      <div
        className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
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
              className={`px-2 py-2 min-h-[44px] rounded-lg transition-all text-left flex flex-col justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                isSelected
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm ring-1 ring-zinc-200 dark:ring-zinc-700'
                  : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold truncate">{opt.label}</span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-orange-600 dark:bg-orange-500 shrink-0"
                  />
                )}
              </div>
              <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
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