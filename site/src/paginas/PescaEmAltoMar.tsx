import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { pesca } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'pesca-em-alto-mar-banca', nome: 'A banca do Joe', alt: 'Uma banca de madeira na areia, com a placa Peixe Fresco do Joe' },
  { arquivo: 'pesca-em-alto-mar-recife', nome: 'O recife', alt: 'Corais e esponjas coloridas no fundo do mar' },
  { arquivo: 'pesca-em-alto-mar-baleia', nome: 'A baleia', alt: 'Uma baleia soltando água na superfície, com a ilha ao fundo' },
];

// Os números saem de jogos/pesca-em-alto-mar/src/partida.ts e de src/mar/game/. Mudou lá, mude aqui.
const vida = [
  { nome: 'Lugares', texto: 'Pesque do píer, vá de barco até o recife ou procure os grandes no mar fundo.' },
  { nome: 'Espécies', texto: 'São 18, de peixe-rei a camurupim. Cada uma tem o seu lugar e a sua hora.' },
  { nome: 'Joe', texto: 'Compra os peixes na banca perto do píer e paga na hora.' },
  { nome: 'Marta', texto: 'Vende linha, molinete, vara, motor, sonar, luzes e diesel.' },
  { nome: 'Barco', texto: 'Suba com E, pegue o timão e navegue pela ilha inteira.' },
  { nome: 'Sem perder', texto: 'Moedas, equipamento e caderno ficam salvos neste aparelho.' },
];
const rapida = [
  { nome: 'Peixe', texto: 'Os maiores e mais raros valem mais pontos.' },
  { nome: 'Espécie nova', texto: 'Cada uma na mesma pescaria dá mais 15 pontos.' },
  { nome: 'Dos grandes', texto: 'Peixe grande para a espécie dá mais 25 pontos.' },
  { nome: 'Peixe do dia', texto: 'Uma espécie vale o dobro. O começo da partida diz qual.' },
  { nome: 'Equipamento', texto: 'É igual para todo mundo. As compras da vida de pescador não entram.' },
  { nome: 'Desafio do dia', texto: 'O lugar, o mar e as mordidas são os mesmos para todos.' },
];

export function PescaEmAltoMar() {
  return (
    <>
      <CapaDoJogo jogo={pesca} />

      <Tutorial jogo="pesca-em-alto-mar" />

      <ListaDeRegras titulo="Vida de *pescador*" regras={vida} />
      <ListaDeRegras titulo="A pescaria de *4 minutos*" regras={rapida} />

      <section className="faixa">
        <h2><Realce texto="Uma ilha *para explorar*" /></h2>
        <p className="intro">Dá para andar pela vila, mergulhar no recife e navegar em volta da ilha.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={pesca} />

      <FinalDoJogo jogo={pesca} titulo="Vai voltar com que peixe?" />
      <ParaPais jogo={pesca} />
      <Creditos jogo="pesca-em-alto-mar" />
      <Rodape />
    </>
  );
}
