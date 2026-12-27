// Tudo do coração: o botão, a ordem da lista e o aviso no pé da tela. Usado no palco, na tira de miniaturas e no álbum.
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { alternarFavorito, guardarFavoritos, useFavoritos } from './guardados';
import type { JogoPronto } from './jogos';

interface Aviso { nome: string; fez: 'entrou' | 'saiu' | 'falhou'; antes: string[] }
const AVISO = 'jogarena:favorito';
const Desenho = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5L4.3 13a5 5 0 0 1 7-7.1l.7.7.7-.7a5 5 0 0 1 7 7.1z" /></svg>;
const semMovimento = () => document.documentElement.dataset.calmo !== undefined || matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Até quando uma troca de lugar conta como feita pela pessoa: ao abrir a página, nada desliza. */
let tocouAte = 0;

export function Coracao({ jogo, classe }: { jogo: JogoPronto; classe: string }) {
  const favoritos = useFavoritos(), ligado = favoritos.includes(jogo.id), diz = ligado ? 'Tirar' : 'Pôr';
  const mudar = (e: MouseEvent<HTMLButtonElement>) => {
    tocouAte = performance.now() + 500;
    const botao = e.currentTarget, guardou = alternarFavorito(favoritos, jogo.id);
    window.dispatchEvent(new CustomEvent<Aviso>(AVISO, { detail: { nome: jogo.nome, fez: guardou ? (ligado ? 'saiu' : 'entrou') : 'falhou', antes: favoritos } }));
    // O cartão muda de lugar na lista, e o navegador tira o foco de quem muda.
    requestAnimationFrame(() => { if (document.activeElement === document.body) botao.focus({ preventScroll: true }); });
  };
  return <button type="button" className={classe} data-ligado={ligado || undefined} aria-label={`${diz} ${jogo.nome} ${ligado ? 'dos' : 'nos'} favoritos`} title={`${diz} ${ligado ? 'dos' : 'nos'} favoritos`} onClick={mudar}><Desenho /></button>;
}

/** Quando a lista de favoritos muda, cada cartão desliza do lugar antigo para o novo. */
export function useDeslizar(lista: RefObject<HTMLElement | null>, favoritos: string[]) {
  const chave = favoritos.join(), antes = useRef({ chave, lugares: new Map<Element, [number, number]>() });
  useLayoutEffect(() => {
    const cartoes = [...(lista.current?.children ?? [])] as HTMLElement[], lugares = new Map<Element, [number, number]>(cartoes.map(c => [c, [c.offsetLeft, c.offsetTop]]));
    if (antes.current.chave !== chave && performance.now() < tocouAte && !semMovimento()) for (const c of cartoes) {
      const de = antes.current.lugares.get(c), x = de ? de[0] - c.offsetLeft : 0, y = de ? de[1] - c.offsetTop : 0;
      if (x || y) c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    antes.current = { chave, lugares };
  });
}

/** O aviso no pé da tela, com Desfazer. Some sozinho, menos com o mouse ou o foco em cima. */
export function AvisoDeFavorito() {
  const [aviso, setAviso] = useState<Aviso | null>(null), [parado, parar] = useState(false);
  useEffect(() => {
    const chegou = (e: Event) => setAviso((e as CustomEvent<Aviso>).detail);
    window.addEventListener(AVISO, chegou);
    return () => window.removeEventListener(AVISO, chegou);
  }, []);
  useEffect(() => { if (!aviso || parado) return; const t = setTimeout(() => setAviso(null), 6000); return () => clearTimeout(t); }, [aviso, parado]);
  const fechar = () => { parar(false); setAviso(null); };
  return (
    <div className="aviso-favorito" data-fez={aviso?.fez} onPointerEnter={e => { if (e.pointerType === 'mouse') parar(true); }} onPointerLeave={() => parar(false)} onFocus={() => parar(true)} onBlur={() => parar(false)}>
      {aviso && <span className="simbolo"><Desenho /></span>}
      <p role="status">
        {aviso?.fez === 'entrou' && <><strong><span translate="no">{aviso.nome}</span> é seu favorito</strong> Foi para o começo da lista.</>}
        {aviso?.fez === 'saiu' && <><strong><span translate="no">{aviso.nome}</span> saiu dos favoritos</strong> Voltou para o lugar de antes.</>}
        {aviso?.fez === 'falhou' && <><strong>Não deu para guardar</strong> Este navegador não deixa o site lembrar seus favoritos.</>}
      </p>
      {aviso && aviso.fez !== 'falhou' && <button type="button" onClick={() => { tocouAte = performance.now() + 500; guardarFavoritos(aviso.antes); fechar(); }}>Desfazer</button>}
    </div>
  );
}
