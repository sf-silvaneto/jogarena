import type { ComponentType } from 'react';
import { Brasa } from './paginas/Brasa';
import { Cartas } from './paginas/Cartas';
import { Cerejeira } from './paginas/Cerejeira';
import { Contato } from './paginas/Contato';
import { Denuncias } from './paginas/Denuncias';
import { Inicio } from './paginas/Inicio';
import { MarBravo } from './paginas/MarBravo';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Poeira } from './paginas/Poeira';
import { Privacidade } from './paginas/Privacidade';
import { Progresso } from './paginas/Progresso';
import { Ranking } from './paginas/Ranking';
import { Sobre } from './paginas/Sobre';
import { Tempo } from './paginas/Tempo';
import { Termos } from './paginas/Termos';

export interface Pagina {
  Componente: ComponentType;
  /** Caminho do arquivo gerado dentro de public/. */
  arquivo: string;
  /** Endereço oficial. Sem ele, a página fica fora dos buscadores e do sitemap. */
  endereco?: string;
  titulo: string;
  descricao: string;
  /** Imagem do link compartilhado, em 1200x630. */
  capa?: string;
  capaTexto?: string;
}

const capaDoSite = { capa: 'img/capa-jogarena-2.jpg', capaTexto: 'Jogarena: um vira-lata caramelo ao lado de uma cena do jogo Defenda o Fogo' };

export const paginas: Record<string, Pagina> = {
  inicio: {
    Componente: Inicio, arquivo: 'index.html', endereco: '/', ...capaDoSite,
    titulo: 'Jogarena: jogos grátis no navegador',
    descricao: 'Jogos grátis de corrida, estratégia e aventura em um só lugar. Escolha o seu e jogue direto no navegador, no celular ou no computador, sem instalar nada.',
  },
  brasa: {
    Componente: Brasa, arquivo: 'jogos/brasa/index.html', endereco: '/jogos/brasa/', capa: 'img/capa-brasa-link-2.jpg', capaTexto: 'Cena do jogo Defenda o Fogo: torres acesas ao longo de uma estrada de pedra, à noite',
    titulo: 'Defenda o Fogo: como jogar | Jogarena',
    descricao: 'Comandos, torres e terras de Defenda o Fogo, jogo grátis de defesa de torre em 3D no navegador.',
  },
  poeira: {
    Componente: Poeira, arquivo: 'jogos/poeira/index.html', endereco: '/jogos/poeira/', capa: 'img/capa-poeira-link-2.jpg', capaTexto: 'Cena do jogo Drift na Serra: um carro verde derrapa em uma estrada de terra vermelha',
    titulo: 'Drift na Serra: como jogar | Jogarena',
    descricao: 'Comandos e dicas de Drift na Serra, jogo grátis de corrida na terra em 3D no navegador.',
  },
  cerejeira: {
    Componente: Cerejeira, arquivo: 'jogos/cerejeira/index.html', endereco: '/jogos/cerejeira/', capa: 'img/capa-cerejeira-link-2.jpg', capaTexto: 'Cena do jogo Drift no Lago: um carro azul derrapa na terra, com um lago e uma montanha nevada ao fundo',
    titulo: 'Drift no Lago: como jogar | Jogarena',
    descricao: 'Comandos e requisitos de Drift no Lago, jogo grátis de derrapagem em 3D para computador.',
  },
  marBravo: {
    Componente: MarBravo, arquivo: 'jogos/mar-bravo/index.html', endereco: '/jogos/mar-bravo/', capa: 'img/capa-mar-bravo-link-2.jpg', capaTexto: 'Cena do jogo Resgate no Temporal: um barco azul e vermelho em um temporal, com um farol ao fundo',
    titulo: 'Resgate no Temporal: como jogar | Jogarena',
    descricao: 'Comandos e dicas de Resgate no Temporal, jogo grátis de resgate no mar em 3D no navegador.',
  },
  cartas: {
    Componente: Cartas, arquivo: 'cartas/index.html', endereco: '/cartas/', ...capaDoSite,
    titulo: 'Minhas cartas | Jogarena',
    descricao: 'Vença desafios do dia nos jogos da Jogarena e junte cartas de bichos do Brasil. Grátis e sem sorteio.',
  },
  progresso: {
    Componente: Progresso, arquivo: 'progresso/index.html', endereco: '/progresso/', ...capaDoSite,
    titulo: 'Meu progresso | Jogarena',
    descricao: 'Seus recordes e cartas na Jogarena, e como levar tudo para outro aparelho.',
  },
  sobre: {
    Componente: Sobre, arquivo: 'sobre/index.html', endereco: '/sobre/', ...capaDoSite,
    titulo: 'Sobre | Jogarena',
    descricao: 'O que é a Jogarena, por que ela existe e o que você encontra e não encontra aqui.',
  },
  contato: {
    Componente: Contato, arquivo: 'contato/index.html', endereco: '/contato/', ...capaDoSite,
    titulo: 'Contato | Jogarena',
    descricao: 'Como mandar uma ideia, tirar uma dúvida ou avisar de um erro na Jogarena.',
  },
  denuncias: {
    Componente: Denuncias, arquivo: 'denuncias/index.html', endereco: '/denuncias/', ...capaDoSite,
    titulo: 'Denúncias | Jogarena',
    descricao: 'Como denunciar apelido que ofende, pontuação falsa ou risco para menores, e o que acontece depois.',
  },
  privacidade: {
    Componente: Privacidade, arquivo: 'privacidade/index.html', endereco: '/privacidade/', ...capaDoSite,
    titulo: 'Privacidade | Jogarena',
    descricao: 'O que a Jogarena guarda, por quanto tempo, como apagar e como cuidamos de crianças e adolescentes.',
  },
  termos: {
    Componente: Termos, arquivo: 'termos/index.html', endereco: '/termos/', ...capaDoSite,
    titulo: 'Termos de uso | Jogarena',
    descricao: 'As regras para jogar, entrar no ranking e usar apelido e avatar na Jogarena.',
  },
  tempo: {
    Componente: Tempo, arquivo: 'tempo/index.html', endereco: '/tempo/', ...capaDoSite,
    titulo: 'Tempo de jogo | Jogarena',
    descricao: 'Veja quanto você jogou hoje e combine um limite por dia. Fica só no seu aparelho.',
  },
  ranking: {
    Componente: Ranking, arquivo: 'ranking/index.html', endereco: '/ranking/', ...capaDoSite,
    titulo: 'Ranking geral | Jogarena',
    descricao: 'Quem foi mais longe hoje, na semana, no mês e desde o começo, em cada jogo e na lista geral.',
  },
  erro: {
    Componente: NaoEncontrada, arquivo: '404.html',
    titulo: 'Página não encontrada | Jogarena',
    descricao: 'Esta página não existe.',
  },
};
