import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json' with { type: 'json' };
import hi from './locales/hi.json' with { type: 'json' };
import te from './locales/te.json' with { type: 'json' };

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      te: { translation: te },
    },
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });

const APP_LANGUAGE_CODES = new Set(['en', 'hi', 'te']);

export function normalizeAppLanguage(language) {
  const code = String(language ?? '').split(/[-_]/)[0].toLowerCase();
  return APP_LANGUAGE_CODES.has(code) ? code : null;
}

export function getGoogleTranslateLanguage(cookie = typeof document === 'undefined' ? '' : document.cookie) {
  const match = String(cookie).match(/(?:^|;\s*)googtrans=\/en\/(en|hi|te)(?:;|$)/);
  return match?.[1] ?? null;
}

export function getAppLanguage(language = i18n.language) {
  const selected = normalizeAppLanguage(language);
  const translated = getGoogleTranslateLanguage();
  return selected && selected !== 'en' ? selected : translated ?? selected ?? 'en';
}

export function setAppLanguage(language) {
  const code = normalizeAppLanguage(language);
  if (!code) return getAppLanguage();

  if (typeof document !== 'undefined') {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname}`;
    if (code !== 'en') document.cookie = `googtrans=/en/${code}; path=/`;

    const googleSelect = document.querySelector('.goog-te-combo');
    if (googleSelect && googleSelect.value !== code) {
      googleSelect.value = code;
      googleSelect.dispatchEvent(new Event('change'));
    }
  }

  if (normalizeAppLanguage(i18n.language) !== code) {
    void i18n.changeLanguage(code);
  }
  return code;
}

export default i18n;
