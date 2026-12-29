import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { canion } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'saltos-no-canion-largada', nome: 'Largada', alt: 'A plataforma de madeira da largada vista de dentro do capacete, com o cânion ao fundo' },
  { arquivo: 'saltos-no-canion-salto', nome: 'No ar', alt: 'Um ciclista de vermelho no meio de um salto, com as pedras do cânion ao fundo' },
  { arquivo: 'saltos-no-canion-crista', nome: 'Na crista', alt: 'A trilha estreita no alto da pedra, com queda dos dois lados' },
];

// Os números saem de jogos/saltos-no-canion/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Nota dos juízes', texto: 'São cinco notas: trilha, altura, manobras, controle e ritmo. Juntas, valem até 9.000 pontos.' },
  { nome: 'Painel', texto: 'O painel de cima mostra o nome e a distância do próximo trecho. Quando a velocidade importa, ele escreve o que fazer, com a faixa em km/h, como “Pedale: 57 a 62”, “Freie: 63 a 70” ou “Velocidade certa: 57 a 62”. A barra da velocidade acende a mesma faixa.' },
  { nome: 'Embalo', texto: 'Segure o embalo na subida da rampa e solte na ponta, logo antes de sair do chão: o pulo sai mais alto. Na Boca do Cânion, o vão mais largo da trilha Ventania, o painel também lembra: “segure o embalo”.' },
  { nome: 'Pouso', texto: 'Solte a manobra e deixe a bike reta antes do chão. Pouso torto vale menos ou vira queda.' },
  { nome: 'Repetir', texto: 'A mesma manobra vale cada vez menos. Misture.' },
  { nome: 'Manobra da vez', texto: 'Cada partida pede uma manobra. Acertar vale 500 pontos a mais, até duas vezes.' },
  { nome: 'Queda', texto: 'Tira 200 pontos e devolve você ao último ponto. Na terceira queda no mesmo lugar, o jogo leva você adiante.' },
  { nome: 'Desafio do dia', texto: 'A trilha, a roupa e a manobra da vez são iguais para todo mundo e mudam no dia seguinte.' },
];
const escolhas = [
  { nome: 'Colmeia', texto: 'A trilha mais aberta, boa para começar.' },
  { nome: 'Lasca', texto: 'Mais estreita, com curvas na beira da pedra.' },
  { nome: 'Ventania', texto: 'A mais difícil, com os maiores vãos.' },
  { nome: 'Câmeras', texto: 'De dentro do capacete, de perto ou de trás da bike.' },
  { nome: 'Treino', texto: 'Comece direto em qualquer salto. Não vale pontos, mas é o melhor jeito de aprender.' },
];

export function SaltosNoCanion() {
  return (
    <>
      <CapaDoJogo jogo={canion} />

      <Tutorial jogo="saltos-no-canion" />

      <ListaDeRegras id="regras" titulo="Como ganhar *pontos*" regras={regras} />
      <ListaDeRegras id="regras-2" titulo="O que dá *para escolher*" regras={escolhas} />

      <section className="faixa">
        <h2><Realce texto="Três trilhas, *do alto do cânion até a chegada*" /></h2>
        <p className="intro">São 340 metros de descida, com rampas, degraus e vãos. Tem torcida na chegada e helicóptero filmando.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={canion} />

      <FinalDoJogo jogo={canion} titulo="Que nota os juízes dão?" />
      <ParaPais jogo={canion} />
      <Creditos jogo="saltos-no-canion" />
      <Rodape />
    </>
  );
}
