// Cadastro único dos jogos. A página inicial é montada a partir daqui.
interface Base {
  id: string;
  nome: string;
  imagem: string;
}
export interface JogoPronto extends Base {
  situacao: 'pronto';
  endereco: string;
  detalhes: string;
  /** O que se faz no jogo, sem termo de quem já joga. */
  resumo: string;
  /** Chave do localStorage em que o jogo guarda a melhor onda. */
  chaveRecorde: string;
}
export interface JogoFuturo extends Base {
  situacao: 'em-breve';
  genero: string;
}
export type Jogo = JogoPronto | JogoFuturo;

export const jogos: Jogo[] = [
  {
    situacao: 'pronto',
    id: 'brasa',
    nome: 'Brasa',
    imagem: '/img/brasa-figurinha.webp',
    endereco: '/jogar/brasa/',
    detalhes: '/jogos/brasa/',
    resumo: 'Construa torres e não deixe os monstros apagarem o fogo. Aqui o mapa muda a cada partida.',
    chaveRecorde: 'brasa.recorde',
  },
  { situacao: 'em-breve', id: 'barco', nome: 'Barco na tempestade', genero: 'Aventura no mar', imagem: '/img/vaga-barco.svg' },
  { situacao: 'em-breve', id: 'surfe', nome: 'Surfe', genero: 'Manobras na onda', imagem: '/img/vaga-surfe.svg' },
  { situacao: 'em-breve', id: 'ladeira', nome: 'Ladeira', genero: 'Descida de skate', imagem: '/img/vaga-ladeira.svg' },
];
