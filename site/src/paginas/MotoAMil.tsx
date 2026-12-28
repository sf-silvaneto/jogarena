import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { moto } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'moto-a-mil-vila', nome: 'A vila', alt: 'Uma rua estreita entre casas, vista por cima do painel da moto' },
  { arquivo: 'moto-a-mil-serra', nome: 'A serra', alt: 'A estrada subindo por morros verdes, com o mar ao fundo' },
  { arquivo: 'moto-a-mil-largada', nome: 'A largada', alt: 'Quatro motos lado a lado, esperando a luz verde' },
];

// Os números saem de jogos/moto-a-mil/src/partida.ts. Mudou lá, mude aqui.
const trechos = [
  { nome: 'Ladeira da Largada', texto: 'Uma descida forte entre as casas, com salto no fim.' },
  { nome: 'Ponte do Salto', texto: 'A moto sai do chão na ponte. Chegue com ela reta.' },
  { nome: 'Retão do Bosque', texto: 'O lugar mais rápido da ilha, perto dos 290 km/h.' },
  { nome: 'Praça do Porto', texto: 'Freadas fortes e esquinas fechadas na cidade.' },
  { nome: 'Alto da Montanha', texto: 'Estrada aberta, com o mar lá embaixo.' },
  { nome: 'Volta inteira', texto: 'São 60 km sem parar, em uns 17 minutos.' },
];
const pontos = [
  { nome: 'Caminho', texto: 'Até 2.000 pontos, mesmo para quem para no meio.' },
  { nome: 'Posição', texto: 'Cada rival que ficou para trás vale 1.000 pontos.' },
  { nome: 'Ritmo', texto: 'Quanto mais rápida a chegada, mais perto de 2.000.' },
  { nome: 'Sem cair', texto: 'São 1.000 pontos. Cada queda tira 250.' },
  { nome: 'Queda', texto: 'A moto volta um pouco antes, e os rivais seguem.' },
  { nome: 'Desafio do dia', texto: 'O trecho e os rivais são os mesmos para todos.' },
];

export function MotoAMil() {
  return (
    <>
      <CapaDoJogo jogo={moto} />

      <Tutorial jogo="moto-a-mil" />

      <ListaDeRegras titulo="Doze trechos e *uma volta*" regras={trechos} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />

      <section className="faixa">
        <h2><Realce texto="Uma ilha *a toda velocidade*" /></h2>
        <p className="intro">São 60 km de estrada, da vila até o alto da serra.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={moto} />

      <FinalDoJogo jogo={moto} titulo="Chega na frente dos três?" />
      <ParaPais jogo={moto} />
      <Creditos jogo="moto-a-mil" />
      <Rodape />
    </>
  );
}
