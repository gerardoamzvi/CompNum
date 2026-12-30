'use client';

import { useState } from 'react';

export type Theme = 'system' | 'light' | 'dark';

export default function ThemeSelect({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState(initialTheme);

  return <label className="theme-select">
    <span>Apparence</span>
    <select value={theme} onChange={event => {
      const selected = event.target.value as Theme;
      setTheme(selected);
      document.documentElement.dataset.theme = selected;
      document.cookie = 'compnum-theme=' + selected + '; Path=/; Max-Age=31536000; SameSite=Lax' +
        (location.protocol === 'https:' ? '; Secure' : '');
    }}>
      <option value="system">Système</option>
      <option value="light">Clair</option>
      <option value="dark">Sombre</option>
    </select>
  </label>;
}
