import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

function getCurrentLangFromCookie() {
  const match = document.cookie.match(/googtrans=\/en\/([a-z]{2})/);
  return match ? match[1] : 'en';
}

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [lang, setLang] = useState(() => getCurrentLangFromCookie());

  useEffect(() => {
    const cookieLang = getCurrentLangFromCookie();
    if (i18n.language !== cookieLang) {
      i18n.changeLanguage(cookieLang);
    }
  }, [i18n]);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setLang(newLang);
    i18n.changeLanguage(newLang);

    // Clear existing cookies first
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname}`;

    if (newLang !== 'en') {
      document.cookie = `googtrans=/en/${newLang}; path=/`;
    }

    // Reload so Google Translate cleanly translates the entire React DOM
    window.location.reload();
  };

  return (
    <select
      aria-label="Select language"
      value={lang}
      onChange={handleLanguageChange}
      className="cursor-pointer rounded-lg border border-abhaya-peach bg-[#FFF9F2] px-2.5 py-1.5 text-sm text-abhaya-maroon shadow-sm transition hover:border-abhaya-orange focus:border-abhaya-orange focus:outline-none focus:ring-2 focus:ring-abhaya-peach/50"
    >
      <option value="en">English</option>
      <option value="hi">हिन्दी</option>
      <option value="te">తెలుగు</option>
    </select>
  );
}
