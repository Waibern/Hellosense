import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  type AppLanguage,
  getStoredLanguage,
  persistLanguage,
  tr as translate,
} from '@/lib/i18n';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  tr: (en: string, id: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  tr: (en) => en,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => getStoredLanguage());

  useEffect(() => {
    persistLanguage(language);
  }, [language]);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    persistLanguage(next);
  }, []);

  const tr = useCallback((en: string, id: string) => translate(language, en, id), [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      tr,
    }),
    [language, setLanguage, tr]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
