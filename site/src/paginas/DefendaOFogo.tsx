import { linkDoDesafio, useSementeDoDia } from '../desafio';
import { AvisoDeConforto } from '../Conforto';
import { Creditos } from '../Creditos';
import { Rodape, Topo } from '../Moldura';
import { fogo } from '../jogos';
import { MetaDeHoje } from '../MetaDeHoje';
import { RankingDoJogo } from '../Ranking';
import { ParaPais, Peso, Selos } from '../Selos';
import { Tutorial } from '../Tutorial';
import { terras } from '../terras';

const torres = [
  { nome: 'Arqueiros', custo: 70, texto: 'Flechas de fogo rápidas, que também acertam quem voa.' },
  { nome: 'Canhão', custo: 120, texto: 'Tiro lento que explode e pega o grupo todo. Só acerta no chão.' },
  { nome: 'Raio', custo: 110, texto: 'Salta de um monstro para outro e atrasa todos eles.' },
  { nome: 'Guardas', custo: 80, texto: 'Soldados que fecham a estrada enquanto as torres atiram.' },
];
// Os números saem de 60-towers.js, 61-monsters.js e 62-game.js, em jogos/defenda-o-fogo/src/. Mudou lá, mude aqui.
const regras = [
  { nome: 'Vida do fogo', texto: 'Começa em 20. Quase todo monstro que chega tira 1; os mais pesados e o Barrileiro tiram 2, e um chefe tira 5.' },
  { nome: 'Chamar antes', texto: 'Cada segundo de espera que você pula vale 3 de ouro. Bom quando as torres estão dando conta.' },
  { nome: 'Vender', texto: 'Devolve 60% de tudo o que você gastou na torre, contando as melhorias.' },
  { nome: 'Terra nova', texto: 'As torres ficam para trás e o ouro não passa adiante. O fogo volta a 20, e cada terra começa com 80 de ouro a mais.' },
];
export function DefendaOFogo() {
  const semente = useSementeDoDia();
  return (
    <>
      <div className="capa de-defenda-o-fogo">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/defenda-o-fogo-capa-celular.webp" />
          <img src="/img/defenda-o-fogo-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 className="longo" translate="no">{fogo.nome}</h1>
          <p>{fogo.resumo}</p>
          <Selos onde={fogo.onde} />
          <Peso mb={fogo.peso} />
          <MetaDeHoje jogo={fogo.id} />
          <div className="acoes">
            <a className="botao" href="/jogar/defenda-o-fogo/#direto=1">Jogar</a>
            <a className="botao claro" href={linkDoDesafio(semente)}>Desafio do dia</a>
          </div>
          <AvisoDeConforto jogo={fogo} />
        </main>
      </div>

      <Tutorial jogo="brasa" />

      <section className="faixa torres">
        <h2>Quatro torres para defender o fogo</h2>
        <p className="intro">Você começa com 300 de ouro e ganha mais a cada monstro derrubado. Cada torre tem três níveis.</p>
        <div className="lista">
          {torres.map(t => (
            <div key={t.nome}>
              <h3>{t.nome}</h3>
              <p className="custo">{t.custo} de ouro</p>
              <p>{t.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="faixa torres" id="regras">
        <h2>Regras que ajudam a ir mais longe</h2>
        <div className="lista">
          {regras.map(r => (
            <div key={r.nome}>
              <h3>{r.nome}</h3>
              <p>{r.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="faixa">
        <h2>Cinco terras, um chefe em cada passagem</h2>
        <p className="intro">O chefe chega na quinta onda. Se você vencer, o mapa desaba e outra terra se ergue no lugar.</p>
        <div className="terras">
          {terras.map(t => (
            <figure key={t.arquivo}>
              <img src={`/img/${t.arquivo}.webp`} alt={t.alt} width={960} height={640} loading="lazy" />
              <figcaption>{t.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={fogo} />

      <section className="faixa final">
        <h2>Até que onda você segura?</h2>
        <a className="botao" href="/jogar/defenda-o-fogo/#direto=1">Jogar {fogo.nome}</a>
      </section>
      <ParaPais jogo={fogo} />
      <Creditos jogo="brasa" />
      <Rodape />
    </>
  );
}
