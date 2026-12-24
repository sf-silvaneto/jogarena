import { Rodape, Topo } from '../Moldura';

const torres = [
  { nome: 'Arqueiros', custo: 70, texto: 'Flechas de fogo rápidas, que também acertam quem voa.' },
  { nome: 'Canhão', custo: 120, texto: 'Tiro lento que explode e pega o grupo todo. Só acerta no chão.' },
  { nome: 'Raio', custo: 110, texto: 'Salta de um monstro para outro e atrasa todos eles.' },
  { nome: 'Guardas', custo: 80, texto: 'Soldados que fecham a estrada enquanto as torres atiram.' },
];
const terras = [
  { nome: 'Vale Gelado', arquivo: 'vale-gelado', alt: 'Mapa coberto de neve, com pinheiros e uma ponte' },
  { nome: 'Rio de Lava', arquivo: 'rio-de-lava', alt: 'Mapa escuro cortado por um rio de lava' },
  { nome: 'Brejo Sombrio', arquivo: 'brejo-sombrio', alt: 'Mapa de brejo, com árvores e luzes verdes' },
  { nome: 'Dunas do Poente', arquivo: 'dunas-do-poente', alt: 'Mapa de deserto, com palmeiras' },
  { nome: 'Passo das Cinzas', arquivo: 'passo-das-cinzas', alt: 'Mapa de pedra e árvores secas' },
];
const comandos: { modo: string; nota?: string; lista: [string, string][] }[] = [
  { modo: 'Celular', lista: [['Toque na base', 'Abre as torres'], ['Arraste', 'Move o mapa'], ['Dois dedos', 'Aproxima e afasta']] },
  {
    modo: 'Computador',
    lista: [['Clique', 'Abre as torres da base'], ['1 a 4', 'Escolhe a torre'], ['Espaço', 'Chama a próxima onda'], ['U', 'Melhora a torre'], ['P', 'Pausa'], ['Tab', 'Muda a velocidade']],
  },
  {
    modo: 'Controle',
    nota: 'Em teste. Para começar a partida, clique em Jogar.',
    lista: [['Direcional', 'Escolhe a base'], ['A ou ✕', 'Abre e confirma'], ['B ou ○', 'Fecha'], ['X ou □', 'Melhora a torre'], ['Y ou △', 'Chama a próxima onda']],
  },
];

export function Brasa() {
  return (
    <>
      <div className="capa">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/capa-celular.webp" />
          <img src="/img/capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 translate="no">Brasa</h1>
          <p>Construa torres, segure as ondas de monstros e não deixe o fogo apagar.</p>
          <a className="botao" href="/jogar/brasa/">Jogar</a>
        </main>
      </div>

      <section className="faixa comandos" id="como-jogar">
        <h2>Como jogar</h2>
        <p className="intro">Escolha uma base ao lado da estrada, construa uma torre e melhore as que já tem. Cada monstro que passa enfraquece o fogo.</p>
        <div className="modos">
          {comandos.map(c => (
            <div key={c.modo}>
              <h3>{c.modo}</h3>
              <dl>
                {c.lista.map(([tecla, acao]) => <div key={tecla}><dt>{tecla}</dt><dd>{acao}</dd></div>)}
              </dl>
              {c.nota && <p className="nota">{c.nota}</p>}
            </div>
          ))}
        </div>
      </section>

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
        <a className="botao" href="/jogar/brasa/">Jogar Brasa</a>
      </section>
      <Rodape />
    </>
  );
}
