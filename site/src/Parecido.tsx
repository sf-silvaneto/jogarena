import { useEffect, useState } from 'react';
import { prontos, type JogoPronto } from './jogos';

/** Endereço digitado com letra maiúscula vai para o certo; com um jogo parecido no meio, sugere o jogo. */
export function Parecido() {
  const [jogo, mostrar] = useState<JogoPronto>();
  useEffect(() => {
    const atual = location.pathname, certo = atual.toLowerCase();
    if (certo !== atual) fetch(certo, { method: 'HEAD' }).then(r => { if (r.ok) location.replace(certo + location.search + location.hash); }).catch(() => {});
    // Sem as palavras curtas, que todos os nomes têm: "drift-serra" ainda acha Drift na Serra.
    const partes = certo.split(/[^a-z0-9]+/).filter(p => p.length > 3), nota = (j: JogoPronto) => j.pasta.split('-').filter(p => p.length > 3 && partes.includes(p)).length;
    const melhor = [...prontos].sort((a, b) => nota(b) - nota(a))[0];
    if (melhor && nota(melhor)) mostrar(melhor);
  }, []);
  return jogo ? <p role="status">Você procurava <a href={jogo.detalhes} translate="no">{jogo.nome}</a>?</p> : null;
}
