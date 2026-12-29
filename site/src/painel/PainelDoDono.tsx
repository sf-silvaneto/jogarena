// O painel por dentro. Cada ação vai para /api/painel, que confere de novo quem é e devolve tudo atualizado.
import { useEffect, useRef, useState, type ComponentType } from 'react';
import type { RespostaPainel } from '../../../servidor/painel';
import { anotarDenuncias, chamar } from '../conta';
import { Recado } from '../Recado';
import { Jogos, Resumo, Visitas } from './numeros';
import { Apelidos, Denuncias, PresentesDados, Ranking } from './pessoas';
import { Erros, Historico, Planilhas } from './registros';
import { Agenda, Site } from './site';
import { VENCEU, type Agir, type Parte } from './pecas';
import './painel.css';

const GRUPOS = [
  ['Números', [['resumo', 'Resumo'], ['visitas', 'Visitas'], ['jogos', 'Jogos'], ['erros', 'Erros']]],
  ['Pessoas', [['denuncias', 'Denúncias'], ['ranking', 'Ranking'], ['apelidos', 'Apelidos'], ['presentes', 'Presentes']]],
  ['Site', [['site', 'Ajustes'], ['agenda', 'Agenda'], ['historico', 'Histórico'], ['planilhas', 'Planilhas']]],
] as const;
export type Aba = (typeof GRUPOS)[number][1][number][0];
const ABAS = GRUPOS.flatMap(([, l]) => l.map(([id]): Aba => id));
const TELAS: Record<Exclude<Aba, 'resumo'>, ComponentType<Parte>> = { visitas: Visitas, jogos: Jogos, erros: Erros, denuncias: Denuncias, ranking: Ranking, apelidos: Apelidos, presentes: PresentesDados, site: Site, agenda: Agenda, historico: Historico, planilhas: Planilhas };
const daqui = () => ABAS.find(a => `#${a}` === location.hash) ?? (location.hash ? null : 'resumo');
const SAIU = 'A entrada venceu. Entre de novo; o que já estava guardado continua.';

export function PainelDoDono({ inicio, aoSair }: { inicio: RespostaPainel; aoSair: (recado?: string) => void }) {
  const [dados, setDados] = useState(inicio), [aba, setAba] = useState<Aba>(() => daqui() ?? 'resumo'), [ocupado, setOcupado] = useState(false), [recado, setRecado] = useState<{ texto: string; bom: boolean }>({ texto: '', bom: true }), menu = useRef<HTMLElement>(null), tela = useRef<HTMLDivElement>(null), sair = useRef(aoSair);
  useEffect(() => { sair.current = aoSair; });
  useEffect(() => { const f = () => sair.current(SAIU); addEventListener(VENCEU, f); return () => removeEventListener(VENCEU, f); }, []);
  const esperam = dados.denuncias?.length ?? 0;
  useEffect(() => anotarDenuncias(esperam), [esperam]);
  /** O botão tocado pode ter saído da tela ou estar travado: sem isto, o teclado e o controle voltariam ao começo da página. */
  const focar = (de: Element | null) => requestAnimationFrame(() => { if (document.activeElement && document.activeElement !== document.body) return; if (de instanceof HTMLButtonElement && de.isConnected && !de.disabled) de.focus({ preventScroll: true }); else tela.current?.focus({ preventScroll: true }); });
  // A parte aberta fica no endereço: recarregar e o botão de voltar funcionam. "Pular para o conteúdo" também muda o endereço e não troca de parte.
  useEffect(() => { const mudou = () => { const a = daqui(); if (a) setAba(a); }; addEventListener('hashchange', mudou); return () => removeEventListener('hashchange', mudou); }, []);
  useEffect(() => {
    const m = menu.current, b = m?.querySelector<HTMLElement>('[aria-current]');
    if (m && b && m.scrollWidth > m.clientWidth) m.scrollTo({ left: b.offsetLeft - (m.clientWidth - b.offsetWidth) / 2 });
  }, [aba]);
  const ir = (a: Aba) => { setRecado({ texto: '', bom: true }); focar(null); if (a !== aba) { location.hash = a; setAba(a); } if ((menu.current?.getBoundingClientRect().top ?? 0) < 0) menu.current?.scrollIntoView({ block: 'start' }); };
  const agir: Agir = async (corpo, feito) => {
    const de = document.activeElement;
    setOcupado(true); setRecado({ texto: '', bom: true });
    try {
      const r = await chamar('POST', '/api/painel', corpo), d = (await r.json()) as RespostaPainel & { erro?: { mensagem: string } };
      if (r.status === 401) { aoSair(SAIU); return false; }
      if (!r.ok) { setRecado({ texto: d.erro?.mensagem ?? 'Não deu certo. Tente de novo.', bom: false }); return false; }
      if (!d.entrou) { aoSair(); return true; }
      setDados(d); setRecado({ texto: feito, bom: true });
      return true;
    } catch { setRecado({ texto: 'Não deu para falar com o servidor. Confira a internet e tente de novo.', bom: false }); return false; } finally { setOcupado(false); focar(de); }
  };
  const conta: Partial<Record<Aba, [number, string]>> = {
    denuncias: [dados.denuncias?.length ?? 0, 'para ver'], ranking: [dados.suspeitas?.length ?? 0, 'para conferir'], erros: [(dados.erros ?? []).reduce((s, e) => s + e.hoje, 0), 'hoje'], jogos: [dados.ajustes!.fora.length, 'fora do ar'], agenda: [dados.ajustes!.agenda.length, 'na agenda'],
  };
  const partes = { dados, agir, ocupado }, Tela = aba === 'resumo' ? null : TELAS[aba];
  return (
    <div className="corpo-do-painel">
      <nav className="abas" aria-label="Partes do painel" ref={menu}>
        {GRUPOS.map(([grupo, lista]) => <div key={grupo} role="group" aria-label={grupo}><span className="grupo" aria-hidden="true">{grupo}</span>{lista.map(([id, nome]) => { const [n, o] = conta[id] ?? [0, '']; return (
          <button key={id} type="button" aria-current={aba === id ? 'page' : undefined} onClick={() => ir(id)}>{nome}{n > 0 && <b>{n}<span className="so-leitor"> {o}</span></b>}</button>
        ); })}</div>)}
        <button type="button" className="sair-do-painel" disabled={ocupado} onClick={() => void agir({ acao: 'sair' }, '')}>Sair do painel</button>
      </nav>
      <div className="tela-do-painel" ref={tela} tabIndex={-1}>
        {dados.ajustes!.manutencao && <p className="fechado"><strong>O site está em manutenção.</strong> Abra de novo em Ajustes.</p>}
        <div className="recado-do-painel"><Recado texto={recado.texto} tom={recado.bom ? 'certo' : 'erro'} /></div>
        {Tela ? <Tela key={aba} {...partes} /> : <Resumo {...partes} ir={ir} />}
        <p className="miudo">O que você muda chega a todos em até dois minutos.</p>
      </div>
    </div>
  );
}
