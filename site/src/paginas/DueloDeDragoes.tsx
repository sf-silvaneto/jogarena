import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { duelo } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'duelo-de-dragoes-castelo', nome: 'O castelo', alt: 'Um dragão voando rente às torres de um castelo gigante' },
  { arquivo: 'duelo-de-dragoes-combate', nome: 'Combate', alt: 'Um dragão soltando bolas de fogo em outro, entre as nuvens' },
  { arquivo: 'duelo-de-dragoes-ilhas', nome: 'Ilhas do céu', alt: 'Um dragão passando por uma ilha que flutua no céu, com um facho de luz' },
];

// Os números saem de jogos/duelo-de-dragoes/src/partida.ts e de src/batalha/shared/constants.js. Mudou lá, mude aqui.
const regras = [
  { nome: 'Derrubar', texto: 'Vale 1.000 pontos. Ajudar a derrubar vale 500.' },
  { nome: 'Dano', texto: 'Cada ponto de vida que você tira de um rival vale 2, mesmo que outro o derrube.' },
  { nome: 'Bônus', texto: 'O primeiro a cair na batalha vale 500 a mais. Vingança vale 250. Quem está em sequência vale ainda mais.' },
  { nome: 'Cair', texto: 'Não tira pontos, mas custa quase 5 segundos fora do céu.' },
  { nome: 'Ilhas do céu', texto: 'Passe pelo facho de luz para recuperar vida.' },
  { nome: 'Desafio do dia', texto: 'O dragão e os rivais são iguais para todo mundo e mudam no dia seguinte.' },
];
const escolhas = [
  { nome: 'Dragão de Fogo', texto: 'O mais equilibrado. O Rastro de Fogo queima quem vem atrás.' },
  { nome: 'Dragão de Gelo', texto: 'Aguenta mais, mas é pesado. A Onda de Gelo congela quem está perto.' },
  { nome: 'Dragão do Trovão', texto: 'O mais rápido. O Raio pula de um rival para outro.' },
  { nome: 'Dragão de Veneno', texto: 'Tem o sopro mais forte. A Nuvem Ácida envenena quem entra nela.' },
  { nome: 'Em times', texto: 'Na partida livre, também dá para lutar em times de três contra três.' },
];

export function DueloDeDragoes() {
  return (
    <>
      <CapaDoJogo jogo={duelo} />

      <Tutorial jogo="duelo-de-dragoes" />

      <ListaDeRegras id="regras" titulo="Como ganhar *pontos*" regras={regras} />
      <ListaDeRegras id="regras-2" titulo="Quatro dragões, *quatro poderes*" regras={escolhas} />

      <section className="faixa">
        <h2><Realce texto="Um céu aberto *em volta do castelo*" /></h2>
        <p className="intro">Voe entre as torres, esconda-se nas nuvens e passe pelas ilhas do céu para recuperar a vida.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={duelo} />

      <FinalDoJogo jogo={duelo} titulo="Quem manda no céu?" />
      <ParaPais jogo={duelo} />
      <Creditos jogo="duelo-de-dragoes" />
      <Rodape />
    </>
  );
}
