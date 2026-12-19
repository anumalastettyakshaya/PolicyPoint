import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import hi from './locales/hi.json';
import te from './locales/te.json';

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

export function getAppLanguage() {
  return (i18n.resolvedLanguage || i18n.language || localStorage.getItem('i18nextLng') || 'en').split('-')[0];
}

export function setAppLanguage(lang) {
  if (!lang) return;
  localStorage.setItem('i18nextLng', lang);
  i18n.changeLanguage(lang);
}

export default i18n;