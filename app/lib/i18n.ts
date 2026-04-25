import en from '../locales/en.json';
import vi from '../locales/vi.json';

type Translations = Record<string, string>;

const TRANSLATIONS: Record<string, Translations> = {
  en,
  vi,
};

let cache: Record<string, Translations> = {};

export function getTranslations(lang: string): Translations {
  if (cache[lang]) {
    return cache[lang];
  }
  
  const translations = TRANSLATIONS[lang];
  if (translations) {
    cache[lang] = translations;
    return translations;
  }
  
  return cache['en'] || TRANSLATIONS['en'];
}

export function t(lang: string, key: string): string {
  const translations = getTranslations(lang);
  return translations[key] || key;
}