import React from "react";
import { Globe } from "lucide-react";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "te", label: "తెలుగు" },
];

function applyGoogleTranslate(langCode) {
  const value = `/en/${langCode}`;
  document.cookie = `googtrans=${value}; path=/`;
  document.cookie = `googtrans=${value}; path=/; domain=${window.location.hostname}`;

  const combo = document.querySelector(".goog-te-combo");
  if (combo) {
    combo.value = langCode;
    combo.dispatchEvent(new Event("change"));
  } else {
    window.location.reload();
  }
}

export default function LanguageSwitcher({ value, onChange, className = "" }) {
  const handleSelect = (e) => {
    const code = e.target.value;
    if (onChange) onChange(code);
    applyGoogleTranslate(code);
  };

  return (
    <div className={`relative inline-flex items-center notranslate ${className}`} translate="no">
      <Globe className="pointer-events-none absolute left-3 h-4 w-4 text-abhaya-orange" />
      <select
        aria-label="Language"
        value={value}
        onChange={handleSelect}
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