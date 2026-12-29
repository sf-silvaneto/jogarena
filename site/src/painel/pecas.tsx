// O que mais de uma parte do painel usa: textos, datas, o segundo toque e as ações sobre uma pessoa.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BICHOS, CONQUISTAS } from '../../../jogos/comum/album';
import type { RespostaPainel } from '../../../servidor/painel';
import { prontos } from '../jogos';

/** Manda uma ação ao servidor e mostra `feito` se der certo. */
export type Agir = (corpo: Record<string, unknown>, feito: string) => Promise<boolean>;
export type Parte = { dados: RespostaPainel; agir: Agir; ocupado: boolean };

const formato = new Intl.NumberFormat('pt-BR');
export const numero = (n: number) => formato.format(Math.round(n));
/** "1 vez", "2 vezes". */
export const contar = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`;
export const nomeDoJogo = (id: string) => prontos.find(j => j.id === id)?.nome ?? id;
export const nomeDaCarta = (id: string) => [...BICHOS, ...CONQUISTAS].find(c => c.id === id)?.nome ?? id;
const PAGINAS: Record<string, string> = { '/': 'Página inicial', '/cartas/': 'Minhas cartas', '/ranking/': 'Ranking', '/progresso/': 'Meu progresso', '/tempo/': 'Tempo de jogo', '/sobre/': 'Sobre', '/contato/': 'Contato', '/denuncias/': 'Denúncias', '/privacidade/': 'Privacidade', '/termos/': 'Termos de uso', outra: 'Endereço que não existe' };
export function nomeDaPagina(p: string): string {
  const [, pasta, id = ''] = p.split('/');
  return PAGINAS[p] ?? (pasta === 'jogar' ? `${nomeDoJogo(id)} (jogo)` : pasta === 'jogos' ? `${nomeDoJogo(id)} (página)` : p);
}

/** Dia do desafio (contado desde 1970) e hora do servidor, os dois na data de Brasília. */
export const dataDoDia = (dia: number) => new Date(dia * 86_400_000).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
export const dataDaHora = (ms: number) => new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
export const tempo = (s: number) => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`);
/** O campo de data e hora não diz o fuso: vale sempre o de Brasília, que é o do site. */
export const deBrasilia = (campo: string) => Date.parse(`${campo}:00-03:00`);
export const paraBrasilia = (ms: number) => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 16);

/** A entrada venceu no meio do uso: quem ouve é PainelDoDono, que volta à porta. */
export const VENCEU = 'jogarena:painel-venceu';
export async function buscarNoPainel<T>(endereco: string): Promise<T> {
  const r = await fetch(endereco);
  if (r.status === 401) window.dispatchEvent(new Event(VENCEU));
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as T;
}
/** Pede ao servidor o que só o dono vê. `mudou` busca de novo sem apagar o que já está na tela. */
export function usePedido<T>(endereco: string): { dados: T | null; falhou: boolean; buscando: boolean; mudou: () => void } {
  const [estado, setEstado] = useState<{ de: string; dados: T } | null>(null), [falhou, setFalhou] = useState(false), [buscando, setBuscando] = useState(true), vez = useRef(0);
  const mudou = useCallback(() => {
    const esta = ++vez.current;
    setBuscando(true);
    buscarNoPainel<T>(endereco).then(dados => { if (esta === vez.current) { setEstado({ de: endereco, dados }); setFalhou(false); } }, () => { if (esta === vez.current) setFalhou(true); })
      .finally(() => { if (esta === vez.current) setBuscando(false); });
  }, [endereco]);
  useEffect(() => { mudou(); return () => { vez.current++; }; }, [mudou]);
  return { dados: estado?.dados ?? null, falhou, buscando, mudou };
}
export const Falhou = ({ deNovo }: { deNovo: () => void }) => <p role="alert">Não deu para buscar agora. <button type="button" className="simples" onClick={deNovo}>Tentar de novo</button></p>;

/** O que não tem volta fácil pede um segundo toque. */
export function DoisToques({ children, certeza, aoConfirmar, ocupado, classe = 'simples' }: { children: ReactNode; certeza: string; aoConfirmar: () => void; ocupado: boolean; classe?: string }) {
  // Falso é "já perguntou e fechou": o foco volta ao botão.
  const [pediu, pedir] = useState<boolean | null>(null);
  if (!pediu) return <button type="button" className={classe} autoFocus={pediu === false} disabled={ocupado} onClick={() => pedir(true)}>{children}</button>;
  return <span className="certeza" role="group" aria-label={certeza}><span>{certeza}</span>
    <button type="button" className="simples risco" autoFocus disabled={ocupado} onClick={() => { pedir(false); aoConfirmar(); }}>Sim</button>
    <button type="button" className="simples" onClick={() => pedir(false)}>Não</button></span>;
}
export function AcoesDaPessoa({ quem, apelido, removida, agir, ocupado }: { quem: string; apelido: string; removida: number; agir: Agir; ocupado: boolean }) {
  return <>
    <DoisToques ocupado={ocupado} certeza={`Trocar o nome “${apelido}” por um sorteado?`} aoConfirmar={() => void agir({ acao: 'trocar-nome', quem }, 'Nome trocado. O antigo não volta a ser aceito.')}>Trocar o nome</DoisToques>
    {removida ? <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'mostrar', quem }, `${apelido} voltou ao ranking.`)}>Pôr de volta no ranking</button>
      : <DoisToques ocupado={ocupado} certeza={`Tirar ${apelido} do ranking?`} aoConfirmar={() => void agir({ acao: 'esconder', quem }, `${apelido} saiu do ranking. Dá para desfazer em Histórico.`)}>Tirar do ranking</DoisToques>}
  </>;
}
