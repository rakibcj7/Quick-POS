'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { translate, translateCategory, type Lang } from '@/lib/i18n';

type Theme = 'Light' | 'Dark' | 'System';

type AppContextValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  t: (key: string) => string;
  tc: (category: string) => string;
};

const AppContext = createContext<AppContextValue | null>(null);

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = theme === 'Dark' || (theme === 'System' && prefersDark);
  root.classList.toggle('dark', dark);
}

export default function AppProviders({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  const [theme, setThemeState] = useState<Theme>('Light');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('qpos_language');
    const savedLang: Lang = saved === 'bn' || saved === 'বাংলা' ? 'bn' : 'en';
    const savedTheme = (localStorage.getItem('qpos_theme') as Theme) || 'Light';
    setLangState(savedLang);
    setThemeState(savedTheme);
    applyTheme(savedTheme);
    document.documentElement.lang = savedLang === 'bn' ? 'bn' : 'en';

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const current = (localStorage.getItem('qpos_theme') as Theme) || 'Light';
      if (current === 'System') applyTheme('System');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('qpos_language', l === 'bn' ? 'বাংলা' : 'English');
    document.documentElement.lang = l === 'bn' ? 'bn' : 'en';
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem('qpos_theme', t);
    applyTheme(t);
  };

  if (!hydrated) return null;

  const effectiveLang: Lang = hydrated ? lang : 'en';

  return (
    <AppContext.Provider value={{ lang, setLang, theme, setTheme, t: (k) => translate(lang, k), tc: (c) => translateCategory(lang, c) }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProviders');
  return ctx;
}