// A faixa de aviso do dono e os presentes: a carta entra no álbum deste aparelho e a pessoa vê o que ganhou.
import { useEffect, useState } from 'react';
import { BICHOS, CONQUISTAS, receberPresentes } from '../../jogos/comum/album';
import type { Presente, RespostaPresentes } from '../../servidor/site';
import { useAjustes } from './ajustes';
import { ler } from './desafio';

const VISTO = 'jogarena.presentes';
const figura = (id: string) => (BICHOS.some(b => b.id === id) ? `/img/cartas/${id}.svg` : `/img/conquistas/${id}.${CONQUISTAS.find(c => c.id === id)?.jogo ? 'webp' : 'svg'}`);
const nomeDaCarta = (id: string) => [...BICHOS, ...CONQUISTAS].find(c => c.id === id)?.nome;

export function AvisoDoSite() {
  const { aviso } = useAjustes();
  return aviso ? <p className="faixa aviso-do-site" role="status">{aviso}</p> : null;
}

export function Presentes() {
  const { presenteEm } = useAjustes(), [chegaram, setChegaram] = useState<Presente[]>([]);
  useEffect(() => {
    const visto = Number(ler(VISTO)) || 0, codigo = ler('jogarena.jogador');
    if (presenteEm <= visto) return;
    let vale = true;
    fetch(`/api/presentes?desde=${visto}`, codigo ? { headers: { 'x-jogador': codigo } } : undefined)
      .then(async r => (r.ok ? ((await r.json()) as RespostaPresentes) : null))
      .then(d => {
        if (!vale || !d?.ligado) return;
        const lista = d.presentes.filter(p => nomeDaCarta(p.carta));
        // Marca antes de entregar: se o navegador não guarda nada, também não há onde pôr a carta.
        try { localStorage.setItem(VISTO, String(Math.max(presenteEm, d.ate ?? 0))); } catch { return; }
        if (!lista.length) return;
        receberPresentes(lista.map(p => p.carta));
        setChegaram(lista);
        window.dispatchEvent(new Event('jogarena:guardado'));
      }, () => {});
    return () => { vale = false; };
  }, [presenteEm]);
  if (!chegaram.length) return null;
  return (
    <section className="faixa presentes" aria-labelledby="presentes" role="status">
      <h2 id="presentes">{chegaram.length > 1 ? `Você ganhou ${chegaram.length} presentes!` : 'Você ganhou um presente!'}</h2>
      <ul role="list">{chegaram.map((p, i) => <li key={i}><img src={figura(p.carta)} alt="" width={96} height={96} /><p><strong>{nomeDaCarta(p.carta)}</strong>{p.recado && <><br />{p.recado}</>}</p></li>)}</ul>
      <p className="acoes"><button type="button" className="botao" onClick={() => setChegaram([])}>Oba!</button><a href="/cartas/">Ver minhas cartas</a></p>
    </section>
  );
}
