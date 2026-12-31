import type { ReactNode } from 'react';
import type { Jogo } from '../../jogos/cadastro';

// De onde vem cada jogo, em uma linha discreta no fim da pagina dele; o rodape e as outras paginas nao citam os originais.
// Os avisos completos, que a licenca MIT exige, vao ao ar em public/licencas.txt, sem link no site; o comeco do HTML de cada jogo aponta para la.
const MIT = <a href="https://opensource.org/license/mit">MIT</a>;
const creditos: Record<Jogo, ReactNode> = {
  'defenda-o-fogo': <>Baseado em <a href="https://github.com/kevintngo/cinderwatch">Cinderwatch</a>, de kevintngo, na licença {MIT}.</>,
  'drift-na-serra': <>Usa partes de <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio, na licença {MIT}.</>,
  'drift-no-lago': <>Baseado em <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio, na licença {MIT}.</>,
  'resgate-no-temporal': <>Baseado em <a href="https://github.com/heldeneye/storm-passage">Storm Passage</a>, de Heldeneye, na licença {MIT}.</>,
  'desenhe-e-corra': <>Baseado em <a href="https://github.com/harshpreet931/paper-prix">Paper Prix</a>, de Harshpreet Singh, na licença {MIT}.</>,
  'samurai-saltador': <>Baseado em <a href="https://github.com/vkhrystych/bamboozled">Bamboozled</a>, de Vladyslav Khrystych, na licença {MIT}.</>,
  'voo-na-costa': <>Baseado em <a href="https://github.com/RafalOfficial/Flyby-Game">Flyby · Solara Coast</a>, de RafalOfficial, na licença {MIT}.</>,
  'axolote-na-tinta': <>Baseado em <a href="https://github.com/LinusKon/pip-and-pigment">Pip &amp; Pigment</a>, de LinusKon, na licença {MIT}.</>,
  'bike-na-ladeira': <>Baseado em <a href="https://github.com/ammosu/cota-cero">Cota Cero</a>, de ammosu, na licença {MIT}. Ruas e casas: © colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, na licença <a href="https://opendatacommons.org/licenses/odbl/">ODbL</a>. Relevo: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>.</>,
  'rasante-na-montanha': <>Baseado em <a href="https://github.com/ammosu/lowtrace">Lowtrace</a>, de ammosu, na licença {MIT}.</>,
  'manobras-na-neve': <>Baseado em <a href="https://github.com/ammosu/rimefall">Rimefall</a>, de ammosu, na licença {MIT}.</>,
  'kart-dos-bichos': <>Baseado em <a href="https://github.com/bridge-mind/turbo-kart-rally">Turbo Kart Rally</a>, da BridgeMind, na licença {MIT}.</>,
  'rali-na-chuva': <>Baseado em <a href="https://github.com/ammosu/rainline">Rainline</a>, de ammosu, na licença {MIT}.</>,
  'robos-no-subsolo': <>Baseado em <a href="https://github.com/kevintngo/hollowcore">Hollowcore</a>, de Kevin Ngo, na licença {MIT}.</>,
  'do-lago-ao-farol': <>Baseado em <a href="https://github.com/Leonxlnx/Strada">Strada</a>, de Leonxlnx e colaboradores, na licença {MIT}.</>,
  'saltos-no-canion': <>Baseado em <a href="https://github.com/ammosu/dustwake">Dustwake</a>, de ammosu, na licença {MIT}.</>,
  'duelo-de-dragoes': <>Baseado em <a href="https://github.com/abouchedidxcode/public-dragon-aces">Dragon Aces</a>, de abouchedidxcode, na licença {MIT}. Músicas de <a href="https://matthewpablo.com">Matthew Pablo</a>, na licença <a href="https://creativecommons.org/licenses/by/3.0/deed.pt-br">CC BY 3.0</a>.</>,
  'vida-na-ilha': <>Baseado em <a href="https://github.com/qamotech/pi">Puddlewick Isle</a>, de qamotech, na licença {MIT}.</>,
  'pesca-em-alto-mar': <>Baseado em <a href="https://github.com/dgreenheck/tidewater">Tidewater</a>, da DRG Software Solutions, na licença {MIT}.</>,
  'moto-a-mil': <>Baseado em <a href="https://github.com/zavrenn/blind-crest">Blind Crest</a>, de zavrenn, na licença {MIT}. Relevo do <a href="https://dataspace.copernicus.eu/">Copernicus</a> e mapa de © <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>.</>,
  'monstro-guloso': <>Baseado em <a href="https://github.com/AnasLakhani/eat-everything">Eat Everything</a>, de Anas Lakhani, na licença {MIT}.</>,
  'sinuca-do-caramelo': <>Baseado em <a href="https://github.com/TobiasMue91/tobiasmue91.github.io">8-Ball Pool</a>, da coleção GPTGames, de Tobias Müller, na licença {MIT}.</>,
  'basquete-no-terraco': <>Baseado em <a href="https://github.com/TobiasMue91/tobiasmue91.github.io">Sunset Hoops</a>, da coleção GPTGames, de Tobias Müller, na licença {MIT}. Sons de kyles, qubodup, Anthousai, PerMagnusLindborg, vhschool2019 e zmobie, do Freesound, em domínio público.</>,
  'golfe-das-capivaras': <>Baseado em <a href="https://github.com/doberloh/fairway-golf-simulator">Fairway Golf Simulator</a>, de Dustin Oberloh, na licença {MIT}: os campos, as árvores e a física da bola vêm de lá.</>,
  'trinca-do-toto': <>Baseado em <a href="https://github.com/bhoult/phone-games">Rufus Crush</a>, de Brandon Hoult, na licença {MIT}: as fases, os desenhos e os sons vêm de lá.</>,
  'pula-pula-nas-nuvens': <>Baseado em <a href="https://github.com/stekhub/webrtc-games">Bounce Buds</a>, de stekhub, na licença {MIT}: as pistas, a física, os monstrinhos e a música vêm de lá.</>,
  'skate-no-expediente': <>Baseado em <a href="https://github.com/vkhrystych/big-butt-skateboarding">Big Butt Skateboarding</a>, de Vladyslav Khrystych, na licença {MIT}: os cômodos, a física, as manobras, a roupa e os sons vêm de lá.</>,
  'pedra-no-rio': <>Baseado em <a href="https://github.com/Alisina-ai/skip-it">Skip It</a>, de Alisina-ai, na licença {MIT}: o rio, o personagem, a física, as pedras e os sons vêm de lá.</>,
  'pingue-pongue-relampago': <>Baseado em <a href="https://github.com/danjitosaka/hyper-ping-pong">Hyper Ping Pong</a>, de Danji Tosaka, na licença {MIT}: a arena, a mesa, a física, o adversário e os sons vêm de lá.</>,
  'sapo-estagiario': <>Baseado em <a href="https://github.com/AIhubmix/made-in-cloud/tree/main/games/gary-vs-gravity">Gary vs. Gravity</a>, de UESTC-NAD, na licença {MIT}: o paredão, o sapo, a língua, a física e os sons vêm de lá. As texturas de pedra são do <a href="https://polyhaven.com">Poly Haven</a> (CC0).</>,
  'cata-certo': <>Baseado em <a href="https://github.com/snowmaker/recycling-sorter">Recycling Sorter</a>, de Jared Friedman: o código na licença {MIT}, e a arte e os sons na <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br">CC BY 4.0</a>. A Jogarena traduziu os textos, adaptou a cooperativa para o Brasil, mudou o letreiro e as cores da ponte e pôs as telas, o ranking e os comandos de controle.</>,
  'xadrez-de-caderno': <>Baseado em <a href="https://github.com/hehehai/papergenerals">Paper Generals</a>, Copyright 2026 hehehai: as regras e o computador na <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0</a>. Peças Forest Friends de <a href="https://papergenerals.com/pieces">Paper Generals</a>, na <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br">CC BY 4.0</a>. Regras do xadrez por chess.js e problemas do Lichess (CC0). A Jogarena traduziu os textos, fez o tabuleiro em 3D e pôs os problemas contra o relógio, as telas, o ranking e os comandos de controle.</>,
  'rei-cansado': <>A ideia do xadrez ao contrário vem de <a href="https://github.com/TomazellaGames/inverse-chess">King Betrayer: Inverse Chess</a>, de Tomazella Games (licença {MIT}). O código, as peças, os sons e os desafios são da Jogarena.</>,
};

export function Creditos({ jogo }: { jogo: Jogo }) {
  return <p className="faixa creditos" id="creditos">{creditos[jogo]}</p>;
}
