import type { ReactNode } from 'react';
import { Par } from './Realce';

/** O recorde da pessoa, sempre no mesmo quadro com troféu. Com `curto`, o nome fica só para o leitor de tela. */
export const Recorde = ({ children, curto }: { children: ReactNode; curto?: boolean }) => (
  <p className="recorde">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5a3.5 3.5 0 0 0 4 4.5M17 6h3.5a3.5 3.5 0 0 1-4 4.5M12 14v4M8 20.5h8" /></svg>
    <span>{curto ? <><span className="so-leitor">Seu recorde: </span><strong>{children}</strong></> : <Par nome="Seu recorde"><strong>{children}</strong></Par>}</span>
  </p>
);
