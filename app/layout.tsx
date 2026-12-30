import './style.css';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { House, ListChecks, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import ThemeSelect from './theme-select';
import { authConfigured, currentUser } from '../lib/supabase';

export const metadata = { title: 'CompNum', description: 'Révisions de compétences numériques' };

export default async function Layout({ children }: { children: ReactNode }) {
  const savedTheme = (await cookies()).get('compnum-theme')?.value;
  const theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'system';
  const showNavigation = !authConfigured() || Boolean(await currentUser());
  return <html lang="fr" data-theme={theme}><body className={showNavigation ? 'with-navigation' : undefined}>
    {showNavigation && <nav aria-label="Navigation principale">
      <Link href="/" className="brand">CompNum</Link>
      <Link href="/"><House size={20} aria-hidden /> Accueil</Link>
      <Link href="/quiz"><ListChecks size={20} aria-hidden /> Réviser</Link>
      <Link href="/compte"><UserRound size={20} aria-hidden /> Compte</Link>
    </nav>}
    <header className="toolbar">
      <Link href="/" className="mobile-brand">CompNum</Link>
      <ThemeSelect initialTheme={theme} />
    </header>
    {children}
  </body></html>;
}
