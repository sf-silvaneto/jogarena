// O avatar da pessoa, sem piscar. A página chega pronta com o Caramelo; public/tema.js troca pelo desenho guardado antes de ela aparecer,
// e o React fica com esse desenho até o avatar mudar. Quem mostra o avatar de quem está usando o aparelho usa este, e não o Avatar.
import { useLayoutEffect, useRef, useState } from 'react';
import { Avatar, useMeuAvatar } from './Avatar';

const PRONTO = 'jogarena.avatar-pronto';
/** Preenchido por gerar.tsx, na montagem. No navegador fica vazio, porque a página já trouxe o desenho. */
export const padrao = { desenho: '' };
const doTamanho = (svg: string, t: number) => svg.replace(/ width="\d+" height="\d+"/, ` width="${t}" height="${t}"`);

export function MeuAvatar({ tamanho }: { tamanho: number }) {
  const valor = useMeuAvatar(), onde = useRef<HTMLSpanElement>(null), [daPagina, soltar] = useState(true);
  useLayoutEffect(() => {
    const e = onde.current!;
    if (daPagina) { if (!e.firstChild || (e.dataset.valor ?? '') !== valor) soltar(false); return; }
    try { localStorage.setItem(PRONTO, `${valor}\n${e.innerHTML}`); } catch { /* sem guardar: só pisca */ }
  }, [valor, daPagina]);
  return daPagina
    ? <span key="pagina" ref={onde} className="meu-avatar" data-tamanho={tamanho} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: doTamanho(padrao.desenho, tamanho) }} />
    : <span key="vivo" ref={onde} className="meu-avatar" data-valor={valor}><Avatar valor={valor} tamanho={tamanho} /></span>;
}
