// As partes da página do jogo em abas: só uma aparece por vez, e o endereço (#comandos, #ranking) abre a certa.
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface Aba { id: string; nome: string; conteudo: ReactNode; /** Só monta quando a pessoa abre: o ranking não busca nada antes disso. */ aoAbrir?: boolean }

export function Abas({ rotulo, abas }: { /** O que o leitor de tela diz do grupo. */ rotulo: string; abas: readonly Aba[] }) {
  const [atual, mudar] = useState(abas[0]?.id), [vistas, ver] = useState<string[]>([]), lista = useRef<HTMLDivElement>(null);
  const abrir = (id: string) => { mudar(id); ver(v => (v.includes(id) ? v : [...v, id])); };

  // O endereço pode ser o da aba ou o de algo dentro dela, como #duvidas.
  useEffect(() => {
    let quadro = 0;
    const ir = () => {
      const id = decodeURIComponent(location.hash.slice(1)), alvo = id && document.getElementById(id), parte = alvo && alvo.closest<HTMLElement>('[role=tabpanel]');
      if (!parte) return;
      abrir(parte.id);
      quadro = requestAnimationFrame(() => alvo.scrollIntoView());
    };
    ir();
    addEventListener('hashchange', ir);
    return () => { cancelAnimationFrame(quadro); removeEventListener('hashchange', ir); };
  }, []);

  // No celular, a fila de abas rola de lado: a escolhida fica à vista. Só a fila anda, e não a página.
  useEffect(() => {
    const fila = lista.current, aba = fila?.querySelector<HTMLElement>('[aria-selected=true]');
    if (fila && aba) fila.scrollLeft = aba.offsetLeft - (fila.clientWidth - aba.offsetWidth) / 2;
  }, [atual]);

  // Troca o endereço sem encher o histórico: o Voltar continua saindo da página.
  const escolher = (id: string) => { abrir(id); history.replaceState(history.state, '', `#${id}`); };
  const teclas = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    const para = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: abas.length - 1 }[e.key];
    if (para === undefined) return;
    e.preventDefault();
    const id = abas.at(para % abas.length)!.id;
    escolher(id);
    document.getElementById(`aba-${id}`)?.focus();
  };
  return (
    <div className="partes-do-jogo">
      <div className="fila-de-abas" role="tablist" aria-label={rotulo} ref={lista}>
        {abas.map(({ id, nome }, n) => (
          <button key={id} type="button" role="tab" id={`aba-${id}`} aria-controls={id} aria-selected={id === atual} tabIndex={id === atual ? 0 : -1} onClick={() => escolher(id)} onKeyDown={e => teclas(e, n)}>{nome}</button>
        ))}
      </div>
      {abas.map(({ id, conteudo, aoAbrir }) => (
        <div key={id} className="faixa parte-do-jogo" role="tabpanel" id={id} aria-labelledby={`aba-${id}`} hidden={id !== atual}>
          {(!aoAbrir || vistas.includes(id)) && conteudo}
        </div>
      ))}
    </div>
  );
}
