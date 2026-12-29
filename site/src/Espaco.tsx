// Os arquivos que os jogos pesados guardam para abrir mais rápido: quanto ocupam e como liberar, sem tocar em recordes e cartas.
import { useEffect, useState } from 'react';
import { Realce } from './Realce';
import { Recado } from './Recado';

const MB = 1048576;
async function medir(): Promise<number> {
  let total = 0;
  for (const nome of await caches.keys()) {
    const c = await caches.open(nome);
    for (const pedido of await c.keys()) total += (await (await c.match(pedido))?.blob())?.size ?? 0;
  }
  return total;
}
export function Espaco() {
  const [bytes, setBytes] = useState<number | null>(null), [recado, setRecado] = useState(''), [falhou, setFalhou] = useState(false);
  const ver = () => medir().then(setBytes, () => setBytes(null));
  useEffect(() => { void ver(); }, []);
  async function liberar() {
    try { for (const c of await caches.keys()) await caches.delete(c); setFalhou(false); setRecado('Pronto: espaço liberado. Seus recordes e suas cartas continuam aqui.'); } catch { setFalhou(true); setRecado('Este navegador não deixou liberar. Tente pelas configurações dele.'); }
    await ver();
  }
  return (
    <section className="cartao" aria-labelledby="espaco">
      <h2 id="espaco"><Realce texto="Espaço *no aparelho*" /></h2>
      <p>{bytes ? <>Os arquivos de jogo guardados ocupam <strong>{bytes < MB ? 'menos de 1 MB' : `cerca de ${Math.round(bytes / MB)} MB`}</strong>. Liberar não apaga recordes, cartas nem perfis: o jogo só baixa tudo de novo na próxima vez.</> : 'Nenhum arquivo de jogo guardado por nós agora. Só Drift no Lago guarda os dele, para abrir mais rápido. O navegador também guarda cópias por conta própria e as apaga sozinho quando falta espaço.'}</p>
      {!!bytes && <p className="acoes"><button type="button" className="botao escuro" onClick={() => void liberar()}>Liberar espaço</button></p>}
      <Recado texto={recado} tom={falhou ? 'erro' : 'certo'} />
    </section>
  );
}
