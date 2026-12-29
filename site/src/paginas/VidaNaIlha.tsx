import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { ilha } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'vida-na-ilha-vila', nome: 'A vila', alt: 'Vizinhos conversando em frente à Prefeitura, com flores em volta' },
  { arquivo: 'vida-na-ilha-pesca', nome: 'Pesca no rio', alt: 'Uma pessoa pescando no rio, entre árvores de outono' },
  { arquivo: 'vida-na-ilha-noite', nome: 'Noite na praia', alt: 'Vizinhos em volta de uma fogueira na praia, à noite' },
];

// Os números saem de jogos/vida-na-ilha/src/partida.ts e de src/ilha/ilha.js. Mudou lá, mude aqui.
const vida = [
  { nome: 'Relógio de verdade', texto: 'Se é noite aí, é noite na ilha. As estações seguem o calendário.' },
  { nome: 'Vizinhos', texto: 'Converse, dê presentes e faça favores. A amizade cresce e rende receitas.' },
  { nome: 'Museu', texto: 'São 47 peixes, 42 insetos e 22 fósseis para achar e doar.' },
  { nome: 'Casa', texto: 'Comece em uma barraca, aumente a casa e escolha móveis, paredes e pisos.' },
  { nome: 'Moedas', texto: 'Você começa com 1.500 e ganha mais vendendo na loja: um peixe vale de 100 a 15.000, um inseto, de 80 a 10.000, e um fóssil, de 1.000 a 6.000.' },
  { nome: 'Preços', texto: 'Um móvel custa de 900 a 300.000 moedas. Aumentar a casa custa 49.800 na primeira vez e 398.000 na última, e você paga quando quiser, sem juros.' },
  { nome: 'Passeios', texto: 'Do píer, dá para visitar ilhas misteriosas, um atol e um vulcão. A Prefeitura troca 2.000 Pontos da Maré, que você ganha nas tarefas do dia, por uma passagem.' },
  { nome: 'Sem perder', texto: 'A ilha fica salva neste aparelho e, para quem entra com Google, também na conta. Ficar dias sem jogar não estraga a coleção.' },
];
const gincana = [
  { nome: 'Peixe', texto: 'Vale de 60 a 100 pontos.' },
  { nome: 'Inseto', texto: 'Vale de 20 a 50 pontos.' },
  { nome: 'Fóssil', texto: 'Vale 30 pontos. Procure rachaduras no chão.' },
  { nome: 'Praia', texto: 'Cada concha ou vôngole vale 10 pontos.' },
  { nome: 'Bônus', texto: 'Espécie nova na partida dá mais 15 pontos. Tamanho gigante dá mais 25.' },
  { nome: 'Desafio do dia', texto: 'A ilha é igual para todo mundo. Quase todo dia, uma coisa vale o dobro.' },
];

export function VidaNaIlha() {
  return (
    <>
      <CapaDoJogo jogo={ilha} />

      <Tutorial jogo="vida-na-ilha" />

      <ListaDeRegras id="regras" titulo="Uma ilha *só sua*" regras={vida} />
      <ListaDeRegras id="regras-2" titulo="A gincana de *3 minutos*" regras={gincana} />

      <section className="faixa">
        <h2><Realce texto="Um dia *diferente do outro*" /></h2>
        <p className="intro">O tempo muda, as flores crescem, e cada hora traz peixes e insetos diferentes.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={ilha} />

      <FinalDoJogo jogo={ilha} titulo="Que cara vai ter a sua ilha?" />
      <ParaPais jogo={ilha} />
      <Creditos jogo="vida-na-ilha" />
      <Rodape />
    </>
  );
}
