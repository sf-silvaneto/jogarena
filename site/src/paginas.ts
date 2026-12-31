import type { ComponentType } from 'react';
import { desenhe, samurai, fogo, lago, temporal, serra, voo, axolote, bike, rasante, neve, kart, rali, robos, farol, canion, duelo, ilha, pesca, moto, monstro, sinuca, basquete, golfe, trinca, pula, skate, pedraNoRio, pingue, sapo, cata, xadrez, rei, type JogoPronto } from './jogos';
import { DefendaOFogo } from './paginas/DefendaOFogo';
import { Cartas } from './paginas/Cartas';
import { DesenheECorra } from './paginas/DesenheECorra';
import { SamuraiSaltador } from './paginas/SamuraiSaltador';
import { VooNaCosta } from './paginas/VooNaCosta';
import { AxoloteNaTinta } from './paginas/AxoloteNaTinta';
import { BikeNaLadeira } from './paginas/BikeNaLadeira';
import { RasanteNaMontanha } from './paginas/RasanteNaMontanha';
import { ManobrasNaNeve } from './paginas/ManobrasNaNeve';
import { KartDosBichos } from './paginas/KartDosBichos';
import { RaliNaChuva } from './paginas/RaliNaChuva';
import { RobosNoSubsolo } from './paginas/RobosNoSubsolo';
import { DoLagoAoFarol } from './paginas/DoLagoAoFarol';
import { SaltosNoCanion } from './paginas/SaltosNoCanion';
import { DueloDeDragoes } from './paginas/DueloDeDragoes';
import { VidaNaIlha } from './paginas/VidaNaIlha';
import { PescaEmAltoMar } from './paginas/PescaEmAltoMar';
import { MotoAMil } from './paginas/MotoAMil';
import { MonstroGuloso } from './paginas/MonstroGuloso';
import { SinucaDoCaramelo } from './paginas/SinucaDoCaramelo';
import { BasqueteNoTerraco } from './paginas/BasqueteNoTerraco';
import { GolfeDasCapivaras } from './paginas/GolfeDasCapivaras';
import { TrincaDoToto } from './paginas/TrincaDoToto';
import { PulaPulaNasNuvens } from './paginas/PulaPulaNasNuvens';
import { SkateNoExpediente } from './paginas/SkateNoExpediente';
import { PedraNoRio } from './paginas/PedraNoRio';
import { PinguePongueRelampago } from './paginas/PinguePongueRelampago';
import { SapoEstagiario } from './paginas/SapoEstagiario';
import { CataCerto } from './paginas/CataCerto';
import { XadrezDeCaderno } from './paginas/XadrezDeCaderno';
import { ReiCansado } from './paginas/ReiCansado';
import { DriftNoLago } from './paginas/DriftNoLago';
import { Contato } from './paginas/Contato';
import { Denuncias } from './paginas/Denuncias';
import { Inicio } from './paginas/Inicio';
import { ResgateNoTemporal } from './paginas/ResgateNoTemporal';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { DriftNaSerra } from './paginas/DriftNaSerra';
import { Painel } from './paginas/Painel';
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
  /** Só mostra o que é de quem abriu: fora dos buscadores e do sitemap. */
  pessoal?: boolean;
  titulo: string;
  descricao: string;
  /** Imagem do link compartilhado, em 1200x630. */
  capa?: string;
  capaTexto?: string;
}

const capaDoSite = { capa: 'img/capa-jogarena-2.jpg', capaTexto: `Jogarena: um vira-lata caramelo ao lado de uma cena do jogo ${fogo.nome}` };
/** A página de um jogo. Os textos ficam em jogos/cadastro.ts. */
const doJogo = (Componente: ComponentType, j: JogoPronto): Pagina => ({
  Componente, arquivo: `jogos/${j.id}/index.html`, endereco: j.detalhes, capa: `img/capa-${j.id}-link-3.jpg`, capaTexto: j.capaTexto,
  titulo: `${j.nome}: como jogar | Jogarena`, descricao: j.descricao,
});

export const paginas: Record<string, Pagina> = {
  inicio: {
    Componente: Inicio, arquivo: 'index.html', endereco: '/', ...capaDoSite,
    titulo: 'Jogarena: jogos grátis no navegador',
    descricao: 'Jogos grátis de corrida, estratégia e aventura em um só lugar. Escolha o seu e jogue direto no navegador, no celular ou no computador, sem instalar nada.',
  },
  fogo: doJogo(DefendaOFogo, fogo),
  serra: doJogo(DriftNaSerra, serra),
  lago: doJogo(DriftNoLago, lago),
  temporal: doJogo(ResgateNoTemporal, temporal),
  desenhe: doJogo(DesenheECorra, desenhe),
  samurai: doJogo(SamuraiSaltador, samurai),
  voo: doJogo(VooNaCosta, voo),
  axolote: doJogo(AxoloteNaTinta, axolote),
  bike: doJogo(BikeNaLadeira, bike),
  rasante: doJogo(RasanteNaMontanha, rasante),
  neve: doJogo(ManobrasNaNeve, neve),
  kart: doJogo(KartDosBichos, kart),
  rali: doJogo(RaliNaChuva, rali),
  robos: doJogo(RobosNoSubsolo, robos),
  farol: doJogo(DoLagoAoFarol, farol),
  canion: doJogo(SaltosNoCanion, canion),
  duelo: doJogo(DueloDeDragoes, duelo),
  ilha: doJogo(VidaNaIlha, ilha),
  pesca: doJogo(PescaEmAltoMar, pesca),
  moto: doJogo(MotoAMil, moto),
  monstro: doJogo(MonstroGuloso, monstro),
  sinuca: doJogo(SinucaDoCaramelo, sinuca),
  basquete: doJogo(BasqueteNoTerraco, basquete),
  golfe: doJogo(GolfeDasCapivaras, golfe),
  trinca: doJogo(TrincaDoToto, trinca),
  pula: doJogo(PulaPulaNasNuvens, pula),
  skate: doJogo(SkateNoExpediente, skate),
  pedraNoRio: doJogo(PedraNoRio, pedraNoRio),
  pingue: doJogo(PinguePongueRelampago, pingue),
  sapo: doJogo(SapoEstagiario, sapo),
  cata: doJogo(CataCerto, cata),
  xadrez: doJogo(XadrezDeCaderno, xadrez),
  rei: doJogo(ReiCansado, rei),
  cartas: {
    Componente: Cartas, arquivo: 'cartas/index.html', endereco: '/cartas/', ...capaDoSite,
    titulo: 'Minhas cartas | Jogarena',
    descricao: 'Vença desafios do dia nos jogos da Jogarena e junte cartas de bichos do Brasil. Grátis e sem sorteio.',
  },
  progresso: {
    Componente: Progresso, arquivo: 'progresso/index.html', endereco: '/progresso/', pessoal: true, ...capaDoSite,
    titulo: 'Meu progresso | Jogarena',
    descricao: 'Seus recordes e cartas na Jogarena, e como levar tudo para outro aparelho.',
  },
  painel: {
    Componente: Painel, arquivo: 'painel/index.html', titulo: 'Painel | Jogarena', descricao: 'Página de quem cuida da Jogarena.',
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
