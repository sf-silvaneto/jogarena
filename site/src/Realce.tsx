import type { ReactNode } from 'react';

/** Título com a parte principal em cor: o que vem entre asteriscos. "Ranking *geral*". */
export const Realce = ({ texto }: { texto: string }) => <>{texto.split('*').map((t, i) => (i % 2 ? <span key={i} className="destaque-do-titulo">{t}</span> : t))}</>;
/** "Seu recorde: onda 12": o nome em uma cor, o valor em outra. */
export const Par = ({ nome, children }: { nome: string; children: ReactNode }) => <><span className="rotulo">{nome}:</span> {children}</>;
