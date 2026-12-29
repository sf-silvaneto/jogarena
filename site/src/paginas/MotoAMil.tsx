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
  { nome: 'Ladeira da Largada', texto: 'Descida forte entre as casas, com salto no fim. 4,6 km.' },
  { nome: 'Baixada dos Muros', texto: 'Rápido, com muro dos dois lados. 6,2 km.' },
  { nome: 'Curvas do Vale', texto: 'Uma curva atrás da outra. 3,6 km.' },
  { nome: 'Alto da Capela', texto: 'Subida e descida no campo. 5,5 km.' },
  { nome: 'Rua da Vila Velha', texto: 'Apertado, entre casas e muros. 5,2 km.' },
  { nome: 'Ponte do Salto', texto: 'A moto sai do chão na ponte: chegue com ela reta. 5,9 km.' },
  { nome: 'Retão do Bosque', texto: 'O mais rápido da ilha, perto dos 290 km/h. 4,4 km.' },
  { nome: 'Praça do Porto', texto: 'Freadas fortes e esquinas fechadas. O mais demorado. 5,7 km.' },
  { nome: 'Subida da Serra', texto: 'Curvas fechadas morro acima. 3,8 km.' },
  { nome: 'Alto da Montanha', texto: 'Estrada aberta, com o mar lá embaixo. 5 km.' },
  { nome: 'Mirante do Vento', texto: 'Curvas longas e rápidas. 6 km.' },
  { nome: 'Descida da Chegada', texto: 'Da serra até a largada. 4,7 km.' },
  { nome: 'Volta inteira', texto: 'São 60 km sem parar, em uns 17 minutos.' },
];
const pontos = [
  { nome: 'Caminho', texto: 'Até 2.000 pontos, mesmo para quem para no meio.' },
  { nome: 'Posição', texto: 'Cada rival que ficou para trás vale 1.000 pontos.' },
  { nome: 'Ritmo', texto: 'Quanto mais rápida a chegada, mais perto de 2.000.' },
  { nome: 'Sem cair', texto: 'São 1.000 pontos. Cada queda tira 250, até zerar: o bônus nunca fica negativo.' },
  { nome: 'Queda', texto: 'A moto volta um pouco antes, e os rivais seguem.' },
  { nome: 'Desafio do dia', texto: 'O trecho e os rivais são os mesmos para todos.' },
];

export function MotoAMil() {
  return (
    <>
      <CapaDoJogo jogo={moto} />

      <Tutorial jogo="moto-a-mil" />

      <ListaDeRegras id="regras" titulo="Doze trechos e *uma volta*" regras={trechos} />
      <ListaDeRegras id="regras-2" titulo="Como os *pontos* contam" regras={pontos} />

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
