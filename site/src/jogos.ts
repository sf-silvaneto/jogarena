// Cadastro único dos jogos. A página inicial é montada a partir daqui.
export type Aparelho = 'celular' | 'computador' | 'controle';

interface Base {
  id: string;
  nome: string;
  genero: string;
  imagem: string;
}
export interface JogoPronto extends Base {
  situacao: 'pronto';
  endereco: string;
  detalhes: string;
  /** Só o que o jogo aceita de verdade. */
  aparelhos: Aparelho[];
  /** Chave do localStorage em que o jogo guarda a melhor onda. */
  chaveRecorde: string;
}
export interface JogoFuturo extends Base {
  situacao: 'em-breve';
}
export type Jogo = JogoPronto | JogoFuturo;

export const jogos: Jogo[] = [
  {
    situacao: 'pronto',
    id: 'brasa',
    nome: 'Brasa',
    genero: 'Defesa de torre',
    imagem: '/img/capa-celular.webp',
    endereco: '/jogar/brasa/',
    detalhes: '/jogos/brasa/',
    aparelhos: ['celular', 'computador'],
    chaveRecorde: 'brasa.recorde',
  },
  { situacao: 'em-breve', id: 'barco', nome: 'Barco na tempestade', genero: 'Aventura no mar', imagem: '/img/em-breve-barco.svg' },
  { situacao: 'em-breve', id: 'surfe', nome: 'Surfe', genero: 'Manobras na onda', imagem: '/img/em-breve-surfe.svg' },
  { situacao: 'em-breve', id: 'ladeira', nome: 'Ladeira', genero: 'Descida de skate', imagem: '/img/em-breve-ladeira.svg' },
];
