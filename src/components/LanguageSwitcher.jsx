import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getAppLanguage, normalizeAppLanguage, setAppLanguage } from '../i18n/i18n.js';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const lang = getAppLanguage(i18n.language);

  useEffect(() => {
    if (normalizeAppLanguage(i18n.language) !== lang) {
      void i18n.changeLanguage(lang);
    }
  }, [i18n, lang]);

  const handleLanguageChange = (e) => {
    setAppLanguage(e.target.value);
  };

  return (
    <select
      aria-label="Select language"
      value={lang}
      onChange={handleLanguageChange}
      style={{
        padding: '6px 10px',
        borderRadius: '8px',
        border: '1px solid #d1d5db',
        backgroundColor: '#fff',
        color: '#111827',
        fontSize: '14px',
        cursor: 'pointer'
      }}
    >
      <option value="en">English</option>
      <option value="hi">हिन्दी</option>
      <option value="te">తెలుగు</option>
    </select>
  );
}
