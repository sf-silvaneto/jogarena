import { MolduraDoJogo } from '../Chamada';
import { kart } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'kart-dos-bichos-praia', nome: 'Praia do Farol', alt: 'Bichos em karts coloridos disputam uma curva em um dia claro' },
  { arquivo: 'kart-dos-bichos-lagoa', nome: 'Lagoa Azul', alt: 'Bichos em karts disputam a frente no fim da tarde' },
  { arquivo: 'kart-dos-bichos-largada', nome: 'Largada', alt: 'Oito bichos em karts esperam a largada, com a torcida dos dois lados' },
];

// Os números saem de jogos/kart-dos-bichos/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Rivais', texto: 'São sete. Cada um que chega depois de você vale 500 pontos.' },
  { nome: 'Caminho', texto: 'As duas voltas valem 1.000 pontos, aos poucos. Quem não chega ganha pelo que andou.' },
  { nome: 'Turbos', texto: 'Derrapar e soltar dá turbo: 40, 80 ou 130 pontos, conforme o tempo que você segurou.' },
  { nome: 'Acertos', texto: 'Acertar um rival com um objeto vale 60. Quem é atingido roda e volta a correr.' },
  { nome: 'Presentes', texto: 'As caixas dão um objeto por vez. Quem está atrás recebe os mais fortes.' },
  { nome: 'Desafio do dia', texto: 'O percurso, o bicho, a hora do dia e os rivais são iguais para todo mundo e mudam no dia seguinte.' },
];
const objetos = [
  { nome: 'Caldo de cana', texto: 'Um turbo na hora. Às vezes vêm três.' },
  { nome: 'Jaca', texto: 'Fica na pista, e quem passa por cima roda.' },
  { nome: 'Coco', texto: 'Vai reto para a frente e rebate nas grades.' },
  { nome: 'Pião', texto: 'Persegue quem está na sua frente.' },
  { nome: 'Confete', texto: 'Por 7 segundos, nada atinge você, e o carro corre mais.' },
  { nome: 'Chuva', texto: 'Molha os rivais, que ficam mais lentos por uns 4 segundos.' },
];

const sobre = { titulo: 'Oito bichos, *quatro percursos*', texto: 'Caramelo, onça, capivara, tucano, jacaré, mico, tamanduá e arara. Onça, jacaré e tamanduá correm mais na reta. Tucano, mico e arara viram melhor. Na partida livre, você escolhe o bicho e o percurso.' };

export function KartDosBichos() {
  return (
    <MolduraDoJogo jogo={kart} titulo="Larga em último e chega na frente?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Regras *da corrida*" regras={regras} />
      <ListaDeRegras titulo="O que vem *nos presentes*" regras={objetos} />
    </MolduraDoJogo>
  );
}
