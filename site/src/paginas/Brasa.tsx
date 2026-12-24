import { linkDoDesafio, useSementeDoDia } from '../desafio';
import { Rodape, Topo } from '../Moldura';
import { brasa } from '../jogos';
import { Selos } from '../Selos';
import { Tutorial } from '../Tutorial';
import { terras } from '../terras';

const torres = [
  { nome: 'Arqueiros', custo: 70, texto: 'Flechas de fogo rápidas, que também acertam quem voa.' },
  { nome: 'Canhão', custo: 120, texto: 'Tiro lento que explode e pega o grupo todo. Só acerta no chão.' },
  { nome: 'Raio', custo: 110, texto: 'Salta de um monstro para outro e atrasa todos eles.' },
  { nome: 'Guardas', custo: 80, texto: 'Soldados que fecham a estrada enquanto as torres atiram.' },
];
export function Brasa() {
  const semente = useSementeDoDia();
  return (
    <>
      <div className="capa de-brasa">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/capa-celular.webp" />
          <img src="/img/capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 translate="no">Brasa</h1>
          <p>Construa torres, segure as ondas de monstros e não deixe o fogo apagar.</p>
          <Selos onde={brasa.onde} />
          <div className="acoes">
            <a className="botao" href="/jogar/brasa/#direto=1">Jogar</a>
            <a className="botao claro" href={linkDoDesafio(semente)}>Desafio do dia</a>
          </div>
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

      <section className="faixa final">
        <h2>Até que onda você segura?</h2>
        <a className="botao" href="/jogar/brasa/#direto=1">Jogar Brasa</a>
      </section>
      <Rodape />
    </>
  );
}
