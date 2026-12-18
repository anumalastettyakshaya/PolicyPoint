import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { getAppLanguage, normalizeAppLanguage, setAppLanguage } from '../i18n/i18n.js';

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "te", label: "తెలుగు" },
];

export default function LanguageSwitcher({ value, onChange, className = "" }) {
  const { i18n } = useTranslation();
  const lang = getAppLanguage(value ?? i18n.language);

  useEffect(() => {
    if (value === undefined && normalizeAppLanguage(i18n.language) !== lang) {
      void i18n.changeLanguage(lang);
    }
  }, [i18n, lang, value]);

  const handleLanguageChange = (event) => {
    if (onChange) {
      onChange(event.target.value);
    } else {
      setAppLanguage(event.target.value);
    }
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Globe className="pointer-events-none absolute left-3 h-4 w-4 text-abhaya-orange" />
      <select
        aria-label="Select language"
        value={lang}
        onChange={handleLanguageChange}
        className="cursor-pointer appearance-none rounded-full border border-abhaya-peach bg-[#FFF8F0] py-1.5 pl-9 pr-8 text-xs font-bold text-abhaya-maroon shadow-sm transition hover:border-abhaya-orange focus:border-abhaya-orange focus:outline-none focus:ring-2 focus:ring-abhaya-orange/25"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-white text-abhaya-maroon">
            {lang.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 text-[10px] font-bold text-abhaya-maroon/70">
        ▾
      </span>
    </div>
  );
}