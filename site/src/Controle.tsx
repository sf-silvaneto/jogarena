// O que aparece para quem usa controle: o aviso de que conectou, a barra com os botões do modelo dele, a ajuda, a lista de opções e o teclado na tela.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useProntos } from './ajustes';
import { alcancaveis, criarLeitor, ehTexto, emFoco, escrever, focar, LEMBRETE, MARCAS, nomeDoBotao, primeiro, tipoDe, vizinho, type Tipo } from './leitura-do-controle';

const PAGINAS = ['/', '/cartas/', '/ranking/', '/progresso/', '/tempo/'];
type Janela = { que: 'ajuda' } | { que: 'texto'; campo: HTMLInputElement | HTMLTextAreaElement } | { que: 'lista'; campo: HTMLSelectElement };
const achar = (s: string) => alcancaveis().find(e => e.matches(s));
const rotulo = (e: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) => e.labels?.[0]?.textContent?.trim() || e.getAttribute('aria-label') || 'Escreva';
const lembrado = (): Tipo | '' => { try { return (sessionStorage.getItem(LEMBRETE) ?? '') as Tipo | ''; } catch { return ''; } };
const lembrar = (t: Tipo | '') => { try { if (t) sessionStorage.setItem(LEMBRETE, t); else sessionStorage.removeItem(LEMBRETE); } catch { /* aba anônima: as dicas voltam no primeiro botão */ } };
const Botao = ({ tipo, i }: { tipo: Tipo; i: number }) => <kbd>{nomeDoBotao(tipo, i)}</kbd>;

const LETRAS = ['1234567890', 'qwertyuiop', 'asdfghjklç', 'zxcvbnm-', 'áâãéêíóôõú'], SO_NUMEROS = ['123', '456', '789', '0'];
function Teclado({ campo, tipo, fechar }: { campo: HTMLInputElement | HTMLTextAreaElement; tipo: Tipo; fechar: () => void }) {
  const [valor, setValor] = useState(campo.value), numeros = campo.inputMode === 'numeric' || campo.type === 'number', [alto, setAlto] = useState(!numeros && !campo.value), linhas = numeros ? SO_NUMEROS : LETRAS;
  const por = (v: string) => { if (campo.maxLength > 0 && v.length > campo.maxLength) return; escrever(campo, v); setValor(campo.value); };
  const tecla = (t: string) => { por(campo.value + (alto ? t.toUpperCase() : t)); setAlto(false); };
  return <>
    <h2>{rotulo(campo)}</h2>
    <p className="escrito" translate="no" role="status">{campo.type === 'password' ? '•'.repeat(valor.length) : valor}<i aria-hidden="true" /></p>
    <div className={numeros ? 'teclas numeros' : 'teclas'}>{linhas.map(l => <div key={l}>{[...l].map(t => <button key={t} type="button" data-comeco={t === '1' ? '' : undefined} onClick={() => tecla(t)}>{alto ? t.toUpperCase() : t}</button>)}</div>)}</div>
    <div className="teclas de-acao">
      {!numeros && <button type="button" aria-pressed={alto} onClick={() => setAlto(!alto)}>Maiúscula</button>}
      {!numeros && <button type="button" data-tecla="espaco" onClick={() => por(`${campo.value} `)}>Espaço <Botao tipo={tipo} i={3} /></button>}
      <button type="button" data-tecla="apagar" onClick={() => por(campo.value.slice(0, -1))}>Apagar <Botao tipo={tipo} i={2} /></button>
      <button type="button" data-tecla="pronto" onClick={fechar}>Pronto <Botao tipo={tipo} i={9} /></button>
    </div>
  </>;
}
function Lista({ campo, fechar }: { campo: HTMLSelectElement; fechar: () => void }) {
  return <>
    <h2>{rotulo(campo)}</h2>
    <ul role="list" className="opcoes">{[...campo.options].filter(o => !o.disabled).map(o => <li key={o.index}><button type="button" aria-pressed={o.selected} data-comeco={o.selected ? '' : undefined} onClick={() => { escrever(campo, o.value); fechar(); }}>{o.text}</button></li>)}</ul>
  </>;
}

export function Controle() {
  const prontos = useProntos(), caminho = location.pathname, inicio = caminho === '/', jogo = prontos.findIndex(j => j.detalhes === caminho);
  const [tipo, setTipo] = useState<Tipo>(() => lembrado() || 'xbox'), [ativo, setAtivo] = useState(() => !!lembrado()), [aviso, setAviso] = useState(''), [janela, setJanela] = useState<Janela | null>(null), [tem, setTem] = useState({ jogar: false, coracao: false });
  const volta = useRef<HTMLElement | null>(null);
  const abrir = (j: Janela) => { volta.current = emFoco(); setJanela(j); };
  const fechar = () => { setJanela(null); requestAnimationFrame(() => { if (volta.current?.isConnected) focar(volta.current); }); };
  useEffect(() => { if (janela) { const e = primeiro(); if (e) focar(e); } }, [janela]);
  useEffect(() => { document.documentElement.toggleAttribute('data-controle', ativo); if (ativo) setTem({ jogar: !!achar('[data-jogar]'), coracao: !!achar('.painel .favorito') }); }, [ativo]);

  const passarDeJogo = (lado: 1 | -1) => {
    if (jogo >= 0) return location.assign(prontos[(jogo + lado + prontos.length) % prontos.length]!.detalhes);
    const l = [...document.querySelectorAll<HTMLButtonElement>('.elenco li>button:not(.coracao)')], novo = l[(l.findIndex(b => b.ariaPressed === 'true' || b.getAttribute('aria-pressed') === 'true') + lado + l.length) % l.length];
    if (!novo) return;
    const naFileira = !!emFoco()?.closest('.elenco');
    novo.click();
    // O painel é refeito a cada jogo: o foco volta para o botão de jogar do novo.
    requestAnimationFrame(() => { const e = naFileira ? novo : achar('.painel .jogar'); if (e) focar(e); });
  };
  const outraPagina = (lado: 1 | -1) => { const i = PAGINAS.indexOf(caminho); location.assign(PAGINAS[i < 0 ? 0 : (i + lado + PAGINAS.length) % PAGINAS.length]!); };
  const voltar = () => {
    if (janela) return fechar();
    const foco = emFoco(), cancelar = [...(foco?.closest('.pergunta,.certeza,.provando')?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find(b => /^(Cancelar|Não|Fechar)$/.test(b.textContent ?? ''));
    if (cancelar) return cancelar.click();
    const aberto = foco?.closest('details[open]'), titulo = aberto?.querySelector('summary');
    if (titulo) { titulo.click(); return focar(titulo); }
    if (inicio) { const e = primeiro(); scrollTo({ top: 0 }); const j = achar('.painel .jogar') ?? e; if (j) focar(j); return; }
    // Voltar não pode reabrir um jogo que a pessoa acabou de fechar.
    const veio = document.referrer && new URL(document.referrer);
    if (veio && veio.origin === location.origin && !veio.pathname.startsWith('/jogar/') && history.length > 1) history.back(); else location.assign('/');
  };
  const escolher = () => {
    const e = emFoco();
    if (!e) { const p = primeiro(); if (p) focar(p); return; }
    if (e instanceof HTMLSelectElement) return abrir({ que: 'lista', campo: e });
    if (ehTexto(e)) { if (!e.readOnly) abrir({ que: 'texto', campo: e }); return; }
    // Na fileira, passar já mostra o jogo no palco; escolher é jogar.
    if (e.matches('.elenco li>button:not(.coracao)[aria-pressed=true]')) { achar('.painel .jogar')?.click(); return; }
    // O navegador só deixa abrir outra aba com mouse, toque ou teclado.
    if (e instanceof HTMLAnchorElement && e.target === '_blank') return location.assign(e.href);
    e.click();
    // O item pode sumir ao ser usado, como em "Cancelar": o foco vai para o mais perto dele.
    const r = e.getBoundingClientRect();
    setTimeout(() => {
      if (emFoco()) return;
      const perto = alcancaveis().map(x => { const q = x.getBoundingClientRect(); return [Math.hypot(q.left - r.left, q.top - r.top), x] as const; }).sort((a, b) => a[0] - b[0])[0];
      if (perto) focar(perto[1]);
    }, 60);
  };
  const andar = (lado: Parameters<typeof vizinho>[1]) => {
    const e = emFoco();
    if (!e) { const p = primeiro(); if (p) focar(p); return; }
    const v = vizinho(e, lado);
    if (v) { focar(v); if (v.matches('.elenco li>button:not(.coracao)[aria-pressed=false]') && e.closest('.elenco')) v.click(); }
    else if (lado === 'cima' || lado === 'baixo') scrollBy({ top: lado === 'baixo' ? 220 : -220, behavior: document.documentElement.dataset.calmo !== undefined || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  const apertou = (i: number) => {
    if (janela?.que === 'texto' && (i === 2 || i === 3 || i === 9)) return document.querySelector<HTMLElement>(`.janela-do-controle [data-tecla=${i === 2 ? 'apagar' : i === 3 ? 'espaco' : 'pronto'}]`)?.click();
    if (i === 0) return escolher();
    if (i === 1) return voltar();
    if (janela) return i === 8 ? fechar() : undefined;
    if (i === 3) achar('.painel .favorito')?.click();
    else if (i === 4 || i === 5) { const l = i === 5 ? 1 : -1; if (inicio || jogo >= 0) passarDeJogo(l); else outraPagina(l); }
    else if (i === 6 || i === 7) outraPagina(i === 7 ? 1 : -1);
    else if (i === 8) abrir({ que: 'ajuda' });
    else if (i === 9) achar('[data-jogar]')?.click();
  };
  const agora = useRef({ apertou, andar }); agora.current = { apertou, andar };

  useEffect(() => {
    const ler = criarLeitor(); let quadro = 0, ligado = false, some = 0;
    const avisar = (t: string) => { clearTimeout(some); setAviso(t); some = window.setTimeout(() => setAviso(''), 7000); };
    const passo = (t: number) => {
      quadro = requestAnimationFrame(passo);
      const l = ler(t);
      if (!l) { if (ligado) { ligado = false; lembrar(''); setAtivo(false); setJanela(null); avisar('O controle desconectou. Ligue de novo ou use o mouse, o teclado ou o toque.'); } return; }
      if (!ligado) {
        ligado = true; const novo = tipoDe(l.id), jaSabia = lembrado() === novo;
        setTipo(novo); lembrar(novo); setAtivo(true);
        if (!jaSabia) avisar(`${MARCAS[novo]} conectado. Ande com o direcional e escolha com ${nomeDoBotao(novo, 0)}.`);
      }
      if (!l.mexeu) return;
      setAtivo(true); lembrar(tipoDe(l.id)); setTipo(tipoDe(l.id));
      if (l.rolar) (document.querySelector('.janela-do-controle') ?? window).scrollBy({ top: l.rolar * 20, behavior: 'instant' });
      if (l.lado) agora.current.andar(l.lado);
      for (const i of l.novos) agora.current.apertou(i);
    };
    quadro = requestAnimationFrame(passo);
    // Quem volta ao mouse, ao toque ou ao teclado volta ao site de sempre. O navegador inventa movimento parado quando a página rola.
    const largar = (e: Event) => { if (!e.isTrusted || (e instanceof PointerEvent && e.type === 'pointermove' && Math.abs(e.movementX) + Math.abs(e.movementY) < 4)) return; setAtivo(false); setJanela(null); lembrar(''); };
    for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, largar, { passive: true, capture: true });
    return () => { cancelAnimationFrame(quadro); clearTimeout(some); for (const n of ['pointerdown', 'pointermove', 'keydown']) removeEventListener(n, largar, { capture: true }); };
  }, []);

  const B = (p: { i: number }) => <Botao tipo={tipo} i={p.i} />, noJogo = inicio || jogo >= 0;
  const dicas: [ReactNode, string, string?][] = janela ? [[<B i={0} />, 'Escolher'], [<B i={1} />, 'Fechar']] : [
    [<B i={0} />, 'Escolher'], [<B i={1} />, 'Voltar'], ...(tem.jogar ? [[<B i={9} />, 'Jogar'] as [ReactNode, string]] : []),
    ...(noJogo ? [[<><B i={4} /><B i={5} /></>, 'Trocar de jogo', 'media'] as [ReactNode, string, string]] : []), ...(tem.coracao ? [[<B i={3} />, 'Favoritar', 'larga'] as [ReactNode, string, string]] : []),
    [<><B i={6} /><B i={7} /></>, 'Outras páginas', 'larga'], [<B i={8} />, 'Ajuda', 'media'],
  ];
  return createPortal(<>
    <p className={aviso && !janela ? 'aviso-do-controle' : 'so-leitor'} role="status">{aviso}</p>
    {ativo && <div className="barra-do-controle" aria-hidden="true">{dicas.map(([b, t, onde]) => <span key={t} className={onde}>{b} {t}</span>)}</div>}
    {janela && <div className="fundo-do-controle"><section className="janela-do-controle" role="dialog" aria-modal="true" aria-label={janela.que === 'ajuda' ? 'Botões do controle' : rotulo(janela.campo)}>
      {janela.que === 'texto' && <Teclado campo={janela.campo} tipo={tipo} fechar={fechar} />}
      {janela.que === 'lista' && <Lista campo={janela.campo} fechar={fechar} />}
      {janela.que === 'ajuda' && <>
        <h2>Botões do controle</h2>
        <dl>{([[<>Direcional ou analógico esquerdo</>, 'Anda pela página'], [<>Analógico direito</>, 'Rola a página'], [<B i={0} />, 'Escolhe; em um campo, abre o teclado na tela'], [<B i={1} />, 'Volta ou fecha'], [<B i={9} />, 'Joga o desafio do jogo na tela'], [<><B i={4} /><B i={5} /></>, 'Troca de jogo; nas outras páginas, troca de página'], [<B i={3} />, 'Favorita o jogo na tela'], [<><B i={6} /><B i={7} /></>, 'Vai para outra página'], [<B i={8} />, 'Abre esta ajuda']] as [ReactNode, string][]).map(([b, t]) => <div key={t}><dt>{b}</dt><dd>{t}</dd></div>)}</dl>
        <button type="button" className="botao ipe" data-comeco="" onClick={fechar}>Entendi</button>
      </>}
    </section></div>}
  </>, document.body);
}
