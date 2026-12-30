import './style.css';
import type {ReactNode} from 'react';
export const metadata={title:'CompNum',description:'Révisions de compétences numériques'};
export default function Layout({children}:{children:ReactNode}){return <html lang="fr"><body>{children}</body></html>}
