import React from 'react';
import { Globe } from 'lucide-react';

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
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
          <Globe className="w-3.5 h-3.5" />
        </div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono">
          Language
        </h2>
      </div>

      <div
        className="grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)]"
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
              className={`px-1 py-1.5 min-h-[38px] rounded-lg transition-all text-center flex flex-col items-center justify-center active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-[var(--studio-btn)] border border-[var(--studio-rule)] shadow-xs text-[var(--studio-accent-text)]'
                  : 'border border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className="text-xs font-semibold truncate w-full leading-tight">
                {opt.label}
              </span>
              <span className="text-[10px] text-[var(--studio-ink-muted)] truncate w-full leading-tight mt-0.5">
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