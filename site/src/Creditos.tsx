import type { ReactNode } from 'react';
import type { Jogo } from '../../jogos/cadastro';

// De onde vem cada jogo, em uma linha discreta no fim da pagina dele; o rodape e as outras paginas nao citam os originais.
// Os avisos completos, que a licenca MIT exige, vao ao ar em public/licencas.txt, sem link no site; o comeco do HTML de cada jogo aponta para la.
const creditos: Record<Jogo, ReactNode> = {
  'defenda-o-fogo': <>Baseado em <a href="https://github.com/kevintngo/cinderwatch">Cinderwatch</a>, de kevintngo.</>,
  'drift-na-serra': <>Usa partes de <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio.</>,
  'drift-no-lago': <>Baseado em <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio.</>,
  'resgate-no-temporal': <>Baseado em <a href="https://github.com/heldeneye/storm-passage">Storm Passage</a>, de Heldeneye.</>,
  'desenhe-e-corra': <>Baseado em <a href="https://github.com/harshpreet931/paper-prix">Paper Prix</a>, de Harshpreet Singh.</>,
  'samurai-saltador': <>Baseado em <a href="https://github.com/vkhrystych/bamboozled">Bamboozled</a>, de Vladyslav Khrystych.</>,
  'voo-na-costa': <>Baseado em <a href="https://github.com/RafalOfficial/Flyby-Game">Flyby · Solara Coast</a>, de RafalOfficial.</>,
  'axolote-na-tinta': <>Baseado em <a href="https://github.com/LinusKon/pip-and-pigment">Pip &amp; Pigment</a>, de LinusKon.</>,
  'bike-na-ladeira': <>Baseado em <a href="https://github.com/ammosu/cota-cero">Cota Cero</a>, de ammosu. Ruas e casas: © colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, na licença <a href="https://opendatacommons.org/licenses/odbl/">ODbL</a>. Relevo: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>.</>,
  'rasante-na-montanha': <>Baseado em <a href="https://github.com/ammosu/lowtrace">Lowtrace</a>, de ammosu.</>,
  'manobras-na-neve': <>Baseado em <a href="https://github.com/ammosu/rimefall">Rimefall</a>, de ammosu.</>,
  'kart-dos-bichos': <>Baseado em <a href="https://github.com/bridge-mind/turbo-kart-rally">Turbo Kart Rally</a>, da BridgeMind.</>,
  'rali-na-chuva': <>Baseado em <a href="https://github.com/ammosu/rainline">Rainline</a>, de ammosu.</>,
  'robos-no-subsolo': <>Baseado em <a href="https://github.com/kevintngo/hollowcore">Hollowcore</a>, de Kevin Ngo.</>,
  'do-lago-ao-farol': <>Baseado em <a href="https://github.com/Leonxlnx/Strada">Strada</a>, de Leonxlnx e colaboradores.</>,
  'saltos-no-canion': <>Baseado em <a href="https://github.com/ammosu/dustwake">Dustwake</a>, de ammosu.</>,
  'duelo-de-dragoes': <>Baseado em <a href="https://github.com/abouchedidxcode/public-dragon-aces">Dragon Aces</a>, de abouchedidxcode. Músicas de <a href="https://matthewpablo.com">Matthew Pablo</a>, na licença <a href="https://creativecommons.org/licenses/by/3.0/deed.pt-br">CC BY 3.0</a>.</>,
  'vida-na-ilha': <>Baseado em <a href="https://github.com/qamotech/pi">Puddlewick Isle</a>, de qamotech.</>,
  'pesca-em-alto-mar': <>Baseado em <a href="https://github.com/dgreenheck/tidewater">Tidewater</a>, da DRG Software Solutions.</>,
  'moto-a-mil': <>Baseado em <a href="https://github.com/zavrenn/blind-crest">Blind Crest</a>, de zavrenn. Relevo do <a href="https://dataspace.copernicus.eu/">Copernicus</a> e mapa de © <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>.</>,
  'monstro-guloso': <>Baseado em <a href="https://github.com/AnasLakhani/eat-everything">Eat Everything</a>, de Anas Lakhani, na licença <a href="https://opensource.org/license/mit">MIT</a>.</>,
};

export function Creditos({ jogo }: { jogo: Jogo }) {
  return <p className="faixa creditos" id="creditos">{creditos[jogo]}</p>;
}
