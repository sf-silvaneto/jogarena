import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { monstro } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'monstro-guloso-lanches', nome: 'Rua dos lanches', alt: 'Um monstro cor-de-rosa de boca aberta na frente de lanches, rosquinhas e pizzas' },
  { arquivo: 'monstro-guloso-cidade', nome: 'A cidade', alt: 'O monstro maior, comendo carros e lojas numa rua da cidade' },
  { arquivo: 'monstro-guloso-hamburguer', nome: 'O hambúrguer', alt: 'O monstro gigante correndo atrás de um hambúrguer que foge pela cidade' },
];

// Os números saem de jogos/monstro-guloso/src/jogo.ts e de ilha/island.js. Mudou lá, mude aqui.
const regras = [
  { nome: 'Tempo', texto: 'São 45 segundos, e o relógio só começa no primeiro passo.' },
  { nome: 'Tamanho', texto: 'Você começa nos lanches. A barra mostra o que vem depois: cones e latas, carros e árvores, lojas, torres e o hambúrguer.' },
  { nome: 'Hambúrguer', texto: 'Depois de comer as torres, o hambúrguer gigante foge pela cidade. A seta aponta para ele.' },
  { nome: 'Impulso', texto: 'O raio na tela, ou a barra de espaço, dá um disparo curto. Volta em pouco mais de 2 segundos.' },
];
const pontos = [
  { nome: 'Mordida', texto: 'Quanto maior a coisa, mais pontos: de 1, nos lanches, até 12, nas torres.' },
  { nome: 'Sequência', texto: 'Cada mordida seguida soma na sequência. Ela some se você parar, e multiplica os pontos até 5 vezes.' },
  { nome: 'Hambúrguer', texto: 'Pegar o hambúrguer vale 200 pontos, mais 10 para cada segundo que sobrou.' },
  { nome: 'Desafio do dia', texto: 'A cidade é a mesma para todos. A sequência e o hambúrguer são os mesmos.' },
];

export function MonstroGuloso() {
  return (
    <>
      <CapaDoJogo jogo={monstro} />

      <Tutorial jogo="monstro-guloso" />

      <ListaDeRegras id="regras" titulo="Coma a cidade em 45 segundos" regras={regras} />
      <ListaDeRegras id="regras-2" titulo="Como os *pontos* contam" regras={pontos} />

      <section className="faixa">
        <h2><Realce texto="Do lanche à *cidade inteira*" /></h2>
        <p className="intro">Comece pequeno e cresça até caber uma torre na boca.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={monstro} />

      <FinalDoJogo jogo={monstro} titulo="Consegue pegar o hambúrguer?" />
      <ParaPais jogo={monstro} />
      <Creditos jogo="monstro-guloso" />
      <Rodape />
    </>
  );
}
