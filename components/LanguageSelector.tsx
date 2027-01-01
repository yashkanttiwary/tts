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
    <div className="space-y-2">
      <h2 className="text-[12px] font-medium text-[var(--studio-ink-muted)] px-1">
        Language
      </h2>

      <div
        className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[var(--studio-well)]"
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
              title={`${opt.label} (${opt.sub})`}
              className={`px-1 py-1.5 min-h-[32px] rounded-md transition-all text-center flex items-center justify-center active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-[var(--studio-paper)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] text-[var(--studio-ink)] font-semibold'
                  : 'text-[var(--studio-ink-muted)] font-medium hover:text-[var(--studio-ink)]'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className="text-xs truncate w-full leading-tight">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguageSelector;