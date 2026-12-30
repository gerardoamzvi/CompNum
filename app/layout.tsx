import './style.css';
import Link from 'next/link';
import { House, ListChecks, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';

export const metadata = { title: 'CompNum', description: 'Révisions de compétences numériques' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="fr"><body>
    <nav aria-label="Navigation principale">
      <Link href="/" className="brand">CompNum</Link>
      <Link href="/"><House size={20} aria-hidden /> Accueil</Link>
      <Link href="/quiz"><ListChecks size={20} aria-hidden /> Réviser</Link>
      <Link href="/compte"><UserRound size={20} aria-hidden /> Compte</Link>
    </nav>
    {children}
  </body></html>;
}
