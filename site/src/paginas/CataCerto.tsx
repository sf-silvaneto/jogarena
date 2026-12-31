import { MolduraDoJogo } from '../Chamada';
import { cata } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'cata-certo-esteira', nome: 'A esteira', alt: 'Uma esteira de reciclagem com cinco caçambas coloridas' },
  { arquivo: 'cata-certo-fardos', nome: 'O galpão', alt: 'Os itens chegando pela esteira, com a equipe e os fardos atrás' },
  { arquivo: 'cata-certo-turnos', nome: 'Os turnos', alt: 'O quadro de turnos, um para cada dia' },
];

// As regras saem de jogos/cata-certo/src/usina/shifts.js e game.js. Mudou lá, mude aqui.
const cacambas = [
  { nome: 'Metal e plástico', texto: 'Latas e tampas vão no metal; garrafas e potes, no plástico.' },
  { nome: 'Papel', texto: 'Papelão, jornal e caixas limpas.' },
  { nome: 'Rejeito', texto: 'O que não dá para reciclar aqui. Sacola e plástico fino enroscam a máquina e vão para lá.' },
  { nome: 'Pilhas e eletrônicos', texto: 'Pilha, celular e tudo que tem bateria.' },
];
const pontos = [
  { nome: 'Sequência', texto: 'Acertar seguido multiplica os pontos.' },
  { nome: 'Estrelas', texto: 'Acerte 70% de primeira para ganhar a primeira e abrir o próximo turno.' },
  { nome: 'Achados', texto: 'De vez em quando passa uma coisa curiosa. Guarde no álbum.' },
];

const sobre = { titulo: 'Cada coisa na sua *caçamba*', texto: 'Você chegou à esteira 3 da Cooperativa Rio Limpo. Os caminhões despejam, a esteira anda e cada item tem o seu lugar.' };

export function CataCerto() {
  return (
    <MolduraDoJogo jogo={cata} titulo="Onde vai cada coisa?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como são as *caçambas*" regras={cacambas} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
