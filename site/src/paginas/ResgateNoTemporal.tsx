import { MolduraDoJogo } from '../Chamada';
import { temporal } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const lugares = [
  { arquivo: 'resgate-no-temporal-bote', nome: 'Bote com sinalizador', alt: 'Pescador de colete laranja em um bote amarelo, com uma luz vermelha acesa no meio das ondas' },
  { arquivo: 'resgate-no-temporal-popa', nome: 'Resgatados a bordo', alt: 'Barco azul e vermelho visto de trás, com pescadores e um vira-lata caramelo na popa' },
  { arquivo: 'resgate-no-temporal-farol', nome: 'Vila do farol', alt: 'Casinhas coloridas sobre estacas, coqueiros e barcos de pesca em volta do farol listrado de vermelho e branco' },
];

// Os números saem de jogos/resgate-no-temporal/src/resgate.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Segundos extras', texto: 'Levar 2 pescadores de uma vez dá 4 segundos; 3 dão 8, e 4 dão 12. A soma vai até 30 por partida.' },
  { nome: 'Sempre tem mais', texto: 'Quando um bote sai, outro aparece, com 1 ou 2 pescadores. A partida só acaba no relógio.' },
  { nome: 'Pedras', texto: 'Bater só tira velocidade. O barco não quebra, e ninguém cai na água.' },
  { nome: 'Placas', texto: 'A placa do farol tem o nome Farol; as dos botes mostram quantas pessoas esperam. Quando falta pouco para outro barco levar o bote, a placa ganha borda branca e a palavra “Corre!”. Quando o seu barco enche, a placa Farol ganha “Cheio!”.' },
  { nome: 'No mar de verdade', texto: 'É diferente: não entre na água para socorrer. Chame um adulto e ligue 193, o número dos bombeiros.' },
];

const sobre = { titulo: 'Do sinalizador *ao farol*', texto: 'A partida dura 2 minutos e meio e pode ganhar até 30 segundos. Ninguém se fere: quem espera demais é buscado por outro barco. O balanço do mar e os relâmpagos fracos podem ser mudados na pausa.' };

export function ResgateNoTemporal() {
  return (
    <MolduraDoJogo jogo={temporal} titulo="Quantos pescadores você resgata?" cenas={lugares} sobre={sobre}>
      <ListaDeRegras titulo="Regras *do resgate*" regras={regras} />
    </MolduraDoJogo>
  );
}
