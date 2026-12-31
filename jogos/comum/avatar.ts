// O avatar: um bicho ganho, com fundo, enfeite e moldura liberados pelas conquistas. Nada se compra nem é sorteado.
// O site e o servidor usam este arquivo. Guardado como texto: "onca.mar.coroa.ouro".
import { andamento, BICHOS, CONQUISTAS, type Conquista, type Guardado, type Jogo } from './album.ts'

/** Sem "carta", é de todo mundo desde o começo. Com "ou", tantos desafios do dia vencidos também liberam: é a saída de quem só joga no celular.
 * Cada conquista dá uma peça do tema do jogo dela, e a lendária dá também o personagem. O teste confere. */
export interface Peca { id: string; nome: string; carta?: string; ou?: number; /** A conquista antiga que dava esta peça: quem já tinha não perde. */ antes?: string }
/** Um personagem por jogo, prêmio da conquista lendária dele. Os desenhos saem de ferramentas/imagens/desenhar-personagens.mjs. */
export const PERSONAGENS: Peca[] = [
  { id: 'rei-enterrado', nome: 'Rei Enterrado', carta: 'defenda-o-fogo-reinos' },
  { id: 'piloto-da-serra', nome: 'Piloto da serra', carta: 'drift-na-serra-emendas' },
  { id: 'carro-do-lago', nome: 'Carro do lago', carta: 'drift-no-lago-triplo', ou: 100 },
  { id: 'pescador', nome: 'Pescador', carta: 'resgate-no-temporal-cinco' },
  { id: 'lapis-corredor', nome: 'Lápis corredor', carta: 'desenhe-e-corra-craque' },
  { id: 'samurai', nome: 'Samurai', carta: 'samurai-saltador-sino' },
  { id: 'aviadora', nome: 'Aviadora', carta: 'voo-na-costa-mira' },
  { id: 'axolote', nome: 'Axolote', carta: 'axolote-na-tinta-mira' },
  { id: 'ciclista', nome: 'Ciclista', carta: 'bike-na-ladeira-ceu' },
  { id: 'planadora', nome: 'Planadora', carta: 'rasante-na-montanha-colar' },
  { id: 'snowboarder', nome: 'Snowboarder', carta: 'manobras-na-neve-festa' },
  { id: 'arara-piloto', nome: 'Arara piloto', carta: 'kart-dos-bichos-semajuda' },
  { id: 'coruja-copiloto', nome: 'Coruja copiloto', carta: 'rali-na-chuva-perfeita' },
  { id: 'agente-rin', nome: 'Agente Rin', carta: 'robos-no-subsolo-matriarca' },
  { id: 'capacete-de-corrida', nome: 'Capacete de corrida', carta: 'do-lago-ao-farol-farol' },
  { id: 'piloto-do-canion', nome: 'Piloto do cânion', carta: 'saltos-no-canion-ventania' },
  { id: 'dragao-de-fogo', nome: 'Dragão de Fogo', carta: 'duelo-de-dragoes-intocado' },
  { id: 'capitao-gaivota', nome: 'Capitão Gaivota', carta: 'vida-na-ilha-estrelas' },
  { id: 'polvo-pescador', nome: 'Polvo Pescador', carta: 'pesca-em-alto-mar-caderno' },
  { id: 'guara-motoqueiro', nome: 'Guará Motoqueiro', carta: 'moto-a-mil-volta' },
  { id: 'monstro-rosa', nome: 'Monstro Rosa', carta: 'monstro-guloso-hamburguer' },
  { id: 'bola-oito', nome: 'Bola Oito', carta: 'sinuca-do-caramelo-craque' },
  { id: 'caixa-dagua', nome: 'Caixa-d’Água', carta: 'basquete-no-terraco-rei' },
  { id: 'bola-de-golfe', nome: 'Bolinha de Golfe', carta: 'golfe-das-capivaras-rei' },
  { id: 'toto', nome: 'Totó', carta: 'trinca-do-toto-dupla' },
  { id: 'jujuba', nome: 'Jujuba', carta: 'pula-pula-nas-nuvens-rei' },
  { id: 'osvaldo', nome: 'Seu Osvaldo', carta: 'skate-no-expediente-rei' },
  { id: 'ossinho', nome: 'Ossinho', carta: 'pedra-no-rio-rei' },
  { id: 'pingo', nome: 'Pingo', carta: 'pingue-pongue-relampago-rei' },
  { id: 'ze-sapo', nome: 'Zé', carta: 'sapo-estagiario-rei' },
  { id: 'dora', nome: 'Dora', carta: 'cata-certo-rei' },
  { id: 'nina', nome: 'Nina', carta: 'xadrez-de-caderno-rei' },
  { id: 'rei-bocejo', nome: 'Rei Bocejo', carta: 'rei-cansado-rei' },
]
export const PARTES = {
  bicho: [{ id: 'caramelo', nome: 'Caramelo' }, { id: 'gato', nome: 'Gato' }, { id: 'galinha', nome: 'Galinha' }, ...PERSONAGENS, ...BICHOS.map(b => ({ ...b, carta: b.id }))] as Peca[],
  fundo: [
    { id: 'uva', nome: 'Uva' }, { id: 'goiaba', nome: 'Goiaba' }, { id: 'ceu', nome: 'Céu' }, { id: 'folha', nome: 'Folha' },
    { id: 'fogueira', nome: 'Fogueira', carta: 'defenda-o-fogo-torres', antes: 'defenda-o-fogo-5' }, { id: 'serra', nome: 'Serra', carta: 'drift-na-serra-nitro', antes: 'drift-na-serra-bronze' }, { id: 'mar', nome: 'Mar', carta: 'resgate-no-temporal-primeiro', antes: 'resgate-no-temporal-bronze' }, { id: 'petalas', nome: 'Pétalas', carta: 'drift-no-lago-angulo', antes: 'drift-no-lago-bronze', ou: 5 },
    { id: 'chegada', nome: 'Chegada', carta: 'drift-na-serra-volta' }, { id: 'lago', nome: 'Lago', carta: 'drift-no-lago-volta', ou: 3 },
    { id: 'noite', nome: 'Noite estrelada', carta: 'desafio-10' }, { id: 'mata', nome: 'Mata', carta: 'mes-10' }, { id: 'neve', nome: 'Monte do lago', carta: 'drift-no-lago-combo', ou: 12 },
    { id: 'confete', nome: 'Confete', carta: 'desafio-50' }, { id: 'pista', nome: 'Pista', carta: 'drift-na-serra-metros' }, { id: 'castelo', nome: 'Castelo', carta: 'defenda-o-fogo-intacto' }, { id: 'farol', nome: 'Farol', carta: 'resgate-no-temporal-frota' }, { id: 'pegadas', nome: 'Pegadas', carta: 'colecao' },
    { id: 'rastro', nome: 'Marca de pneu', carta: 'drift-na-serra-longa' },
    { id: 'caderno', nome: 'Caderno', carta: 'desenhe-e-corra-traco' }, { id: 'ponte', nome: 'Ponte', carta: 'desenhe-e-corra-ponte' }, { id: 'traco', nome: 'Traço de ouro', carta: 'desenhe-e-corra-craque' },
    { id: 'bambuzal', nome: 'Bambuzal', carta: 'samurai-saltador-cerca', antes: 'samurai-saltador-bronze' }, { id: 'lanternas', nome: 'Lanternas', carta: 'samurai-saltador-lanterna' }, { id: 'templo', nome: 'Templo na neve', carta: 'samurai-saltador-sino' },
    { id: 'baia', nome: 'Baía', carta: 'voo-na-costa-seis', antes: 'voo-na-costa-bronze' }, { id: 'aeros', nome: 'Aros no céu', carta: 'voo-na-costa-percurso' },
    { id: 'tinta', nome: 'Rio de tinta', carta: 'axolote-na-tinta-mundo', antes: 'axolote-na-tinta-bronze' }, { id: 'coral', nome: 'Bosque de coral', carta: 'axolote-na-tinta-mundos' },
    { id: 'casario', nome: 'Casas na ladeira', carta: 'bike-na-ladeira-praca', antes: 'bike-na-ladeira-bronze' }, { id: 'telhados', nome: 'Telhados ao entardecer', carta: 'bike-na-ladeira-limpa' },
    { id: 'cordilheira', nome: 'Montanha nevada', carta: 'rasante-na-montanha-pouso', antes: 'rasante-na-montanha-bronze' }, { id: 'outono', nome: 'Mata dourada', carta: 'rasante-na-montanha-limpo' },
    { id: 'nevasca', nome: 'Neve caindo', carta: 'manobras-na-neve-volta', antes: 'manobras-na-neve-bronze' }, { id: 'amanhecer', nome: 'Amanhecer na serra', carta: 'manobras-na-neve-limpo' },
    { id: 'orla', nome: 'Pista na praia', carta: 'kart-dos-bichos-turbos' }, { id: 'reta-de-chegada', nome: 'Reta de chegada', carta: 'kart-dos-bichos-ileso' },
    { id: 'estrada-molhada', nome: 'Estrada molhada', carta: 'rali-na-chuva-curvas' }, { id: 'serra-de-noite', nome: 'Serra de noite', carta: 'rali-na-chuva-noite' },
    { id: 'estacao-alagada', nome: 'Estação alagada', carta: 'robos-no-subsolo-descida' }, { id: 'laboratorio', nome: 'Laboratório', carta: 'robos-no-subsolo-guardiao' },
    { id: 'lago-da-serra', nome: 'Lago da serra', carta: 'do-lago-ao-farol-chegada' }, { id: 'vila-do-lago', nome: 'Vila do lago', carta: 'do-lago-ao-farol-limpa' },
    { id: 'canion-vermelho', nome: 'Cânion vermelho', carta: 'saltos-no-canion-chegada' }, { id: 'ceu-do-salto', nome: 'Céu do salto', carta: 'saltos-no-canion-mortal' },
    { id: 'castelo-nas-nuvens', nome: 'Castelo nas nuvens', carta: 'duelo-de-dragoes-caca' }, { id: 'ilhas-do-ceu', nome: 'Ilhas do céu', carta: 'duelo-de-dragoes-ilha' },
    { id: 'praia-da-ilha', nome: 'Praia da ilha', carta: 'vida-na-ilha-conversa' }, { id: 'vila-florida', nome: 'Vila florida', carta: 'vida-na-ilha-praia' },
    { id: 'pier-dourado', nome: 'Píer dourado', carta: 'pesca-em-alto-mar-fisgada' }, { id: 'recife-azul', nome: 'Recife azul', carta: 'pesca-em-alto-mar-anotado' },
    { id: 'estrada-da-ilha', nome: 'Estrada da ilha', carta: 'moto-a-mil-chegada' }, { id: 'mirante-da-serra', nome: 'Mirante da serra', carta: 'moto-a-mil-podio' },
    { id: 'praia-da-cidade', nome: 'Praia da cidade', carta: 'monstro-guloso-primeira' }, { id: 'rua-dos-lanches', nome: 'Rua dos lanches', carta: 'monstro-guloso-impulso' },
    { id: 'pano-verde', nome: 'Pano verde', carta: 'sinuca-do-caramelo-primeira' }, { id: 'luz-da-mesa', nome: 'Luz da mesa', carta: 'sinuca-do-caramelo-seguidas' },
    { id: 'terraco', nome: 'Terraço', carta: 'basquete-no-terraco-primeira' }, { id: 'cerca-da-quadra', nome: 'Cerca da quadra', carta: 'basquete-no-terraco-limpas' },
    { id: 'gramado', nome: 'Gramado', carta: 'golfe-das-capivaras-primeira' }, { id: 'banca-de-areia', nome: 'Banca de areia', carta: 'golfe-das-capivaras-par' },
    { id: 'quintal', nome: 'Quintal', carta: 'trinca-do-toto-fase' }, { id: 'estouro', nome: 'Estouro', carta: 'trinca-do-toto-latido' },
    { id: 'ceu-de-nuvens', nome: 'Céu de nuvens', carta: 'pula-pula-nas-nuvens-chegada' }, { id: 'passarela', nome: 'Passarela', carta: 'pula-pula-nas-nuvens-pirueta' },
    { id: 'azulejos', nome: 'Azulejos', carta: 'skate-no-expediente-primeira' }, { id: 'escritorio', nome: 'Escritório', carta: 'skate-no-expediente-flip' },
    { id: 'ginasio-do-clube', nome: 'Ginásio do clube', carta: 'pingue-pongue-relampago-primeira' }, { id: 'mesa-azul', nome: 'Mesa azul', carta: 'pingue-pongue-relampago-cortada' },
    { id: 'paredao', nome: 'Paredão', carta: 'sapo-estagiario-primeira' }, { id: 'pico-gelado', nome: 'Pico gelado', carta: 'sapo-estagiario-canion' },
    { id: 'esteira', nome: 'Esteira', carta: 'cata-certo-primeira' }, { id: 'fardos', nome: 'Fardos', carta: 'cata-certo-turno' },
    { id: 'folha-de-caderno', nome: 'Folha de caderno', carta: 'xadrez-de-caderno-primeira' }, { id: 'quadro-negro', nome: 'Quadro-negro', carta: 'xadrez-de-caderno-fila' },
    { id: 'salao-do-trono', nome: 'Salão do trono', carta: 'rei-cansado-primeira' }, { id: 'travesseiros', nome: 'Travesseiros', carta: 'rei-cansado-fila' },
    { id: 'beira-do-rio', nome: 'Beira do rio', carta: 'pedra-no-rio-primeira' }, { id: 'sol-no-rio', nome: 'Sol no rio', carta: 'pedra-no-rio-giro' },
  ] as Peca[],
  enfeite: [
    { id: 'nada', nome: 'Sem enfeite' }, { id: 'bone', nome: 'Boné', carta: 'desafio-1' }, { id: 'festa', nome: 'Chapéu de festa', carta: 'dupla' }, { id: 'palha', nome: 'Chapéu de palha', carta: 'dias-3' }, { id: 'pescador', nome: 'Chapéu de pescador', carta: 'resgate-no-temporal-cheio' },
    { id: 'chama', nome: 'Chama', carta: 'defenda-o-fogo-voadores', antes: 'defenda-o-fogo-10' }, { id: 'oculos', nome: 'Óculos escuros', carta: 'drift-na-serra-ponte', antes: 'drift-na-serra-prata' }, { id: 'marinheiro', nome: 'Boné de marinheiro', carta: 'resgate-no-temporal-triz', antes: 'resgate-no-temporal-prata' },
    { id: 'flor', nome: 'Flor do lago', carta: 'drift-no-lago-alameda', antes: 'drift-no-lago-prata', ou: 20 }, { id: 'faixa', nome: 'Faixa de ninja', carta: 'dias-7' }, { id: 'arqueiro', nome: 'Chapéu de arqueiro', carta: 'defenda-o-fogo-maximas', antes: 'defenda-o-fogo-abates' }, { id: 'laco', nome: 'Laço', carta: 'reencontro' },
    { id: 'coroa', nome: 'Coroa', carta: 'mes-20' }, { id: 'mago', nome: 'Chapéu de mago', carta: 'defenda-o-fogo-chefes' }, { id: 'floral', nome: 'Coroa de flores', carta: 'drift-no-lago-limpa', ou: 30 }, { id: 'fone', nome: 'Fone de ouvido', carta: 'dias-30' },
    { id: 'elmo', nome: 'Elmo', carta: 'defenda-o-fogo-reinos', antes: 'defenda-o-fogo-30' }, { id: 'capacete', nome: 'Capacete de piloto', carta: 'drift-na-serra-emendas', antes: 'drift-na-serra-mestre' }, { id: 'quepe', nome: 'Quepe de capitão', carta: 'resgate-no-temporal-cinco', antes: 'resgate-no-temporal-lenda' },
    { id: 'capuz', nome: 'Capuz de chuva', carta: 'resgate-no-temporal-longe' },
    { id: 'lapis', nome: 'Lápis na orelha', carta: 'desenhe-e-corra-passou', antes: 'desenhe-e-corra-bronze' }, { id: 'viseira', nome: 'Viseira', carta: 'desenhe-e-corra-volta', antes: 'desenhe-e-corra-prata' }, { id: 'louros', nome: 'Coroa de louros', carta: 'desenhe-e-corra-venceu' },
    { id: 'coque', nome: 'Coque', carta: 'samurai-saltador-seguidos' }, { id: 'kabuto', nome: 'Elmo de samurai', carta: 'samurai-saltador-panda', antes: 'samurai-saltador-mestre' },
    { id: 'aviador', nome: 'Gorro de aviador', carta: 'voo-na-costa-limpa' }, { id: 'asas', nome: 'Boina de asas', carta: 'voo-na-costa-jato', antes: 'voo-na-costa-mestre' },
    { id: 'guelras', nome: 'Guelras de axolote', carta: 'axolote-na-tinta-planadores', antes: 'axolote-na-tinta-prata' }, { id: 'boina', nome: 'Boina de pintor', carta: 'axolote-na-tinta-certos', antes: 'axolote-na-tinta-mestre' },
    { id: 'ciclista', nome: 'Capacete de ciclista', carta: 'bike-na-ladeira-ar', antes: 'bike-na-ladeira-prata' }, { id: 'gaivota', nome: 'Gaivota folgada', carta: 'bike-na-ladeira-saltos', antes: 'bike-na-ladeira-mestre' },
    { id: 'visor', nome: 'Capacete de voo', carta: 'rasante-na-montanha-rente', antes: 'rasante-na-montanha-prata' }, { id: 'argola', nome: 'Aro na cabeça', carta: 'rasante-na-montanha-aros' },
    { id: 'gorro', nome: 'Gorro de lã', carta: 'manobras-na-neve-baloes' }, { id: 'snowboard', nome: 'Óculos de neve', carta: 'manobras-na-neve-mortal', antes: 'manobras-na-neve-prata' },
    { id: 'laco-de-presente', nome: 'Laço de presente', carta: 'kart-dos-bichos-acertos' }, { id: 'folhas-da-vitoria', nome: 'Folhas da vitória', carta: 'kart-dos-bichos-podio' },
    { id: 'guarda-chuva', nome: 'Guarda-chuva', carta: 'rali-na-chuva-chegada' }, { id: 'fone-do-copiloto', nome: 'Fone do copiloto', carta: 'rali-na-chuva-seguidas' },
    { id: 'visor-de-combate', nome: 'Visor de combate', carta: 'robos-no-subsolo-sequencia' }, { id: 'antena-de-robo', nome: 'Antena de robô', carta: 'robos-no-subsolo-choque' },
    { id: 'oculos-de-corrida', nome: 'Óculos de corrida', carta: 'do-lago-ao-farol-cabine' }, { id: 'bone-de-piloto', nome: 'Boné de piloto', carta: 'do-lago-ao-farol-podio' },
    { id: 'oculos-de-poeira', nome: 'Óculos de poeira', carta: 'saltos-no-canion-manobra' }, { id: 'lenco-do-deserto', nome: 'Lenço do deserto', carta: 'saltos-no-canion-semcair' },
    { id: 'chifres-de-dragao', nome: 'Chifres de dragão', carta: 'duelo-de-dragoes-sopro' }, { id: 'asas-na-cabeca', nome: 'Asinhas de dragão', carta: 'duelo-de-dragoes-teleguiado' },
    { id: 'chapeu-de-praia', nome: 'Chapéu de praia', carta: 'vida-na-ilha-pesca' }, { id: 'coroa-de-flores', nome: 'Coroa de flores', carta: 'vida-na-ilha-museu' },
    { id: 'chapeu-de-pesca', nome: 'Chapéu de pesca', carta: 'pesca-em-alto-mar-variados' }, { id: 'cauda-de-baleia', nome: 'Cauda de baleia', carta: 'pesca-em-alto-mar-baleia' },
    { id: 'capacete-de-moto', nome: 'Capacete de moto', carta: 'moto-a-mil-limpa' }, { id: 'ponte-em-arco', nome: 'Ponte em arco', carta: 'moto-a-mil-salto' },
    { id: 'cone-na-cabeca', nome: 'Cone de trânsito', carta: 'monstro-guloso-tamanho3' }, { id: 'guardanapo', nome: 'Guardanapo no peito', carta: 'monstro-guloso-sequencia' },
    { id: 'triangulo', nome: 'Triângulo de bolas', carta: 'sinuca-do-caramelo-vitoria' }, { id: 'giz-azul', nome: 'Giz azul', carta: 'sinuca-do-caramelo-sete' },
    { id: 'cesta-na-cabeca', nome: 'Cesta na cabeça', carta: 'basquete-no-terraco-tabela' }, { id: 'testeira', nome: 'Testeira', carta: 'basquete-no-terraco-seguidas' },
    { id: 'viseira-de-golfe', nome: 'Viseira de golfe', carta: 'golfe-das-capivaras-birdie' }, { id: 'bandeirinha', nome: 'Bandeirinha', carta: 'golfe-das-capivaras-putt' },
    { id: 'orelhas-do-toto', nome: 'Orelhas do Totó', carta: 'trinca-do-toto-dourado' }, { id: 'bolinha-na-cabeca', nome: 'Bolinha na cabeça', carta: 'trinca-do-toto-passeio' },
    { id: 'chifrinhos', nome: 'Chifrinhos', carta: 'pula-pula-nas-nuvens-podio' }, { id: 'balao', nome: 'Balão', carta: 'pula-pula-nas-nuvens-acrobata' },
    { id: 'bigode', nome: 'Bigode', carta: 'skate-no-expediente-linha' }, { id: 'oculos-de-escritorio', nome: 'Óculos de escritório', carta: 'skate-no-expediente-manha' },
    { id: 'faixa-de-atleta', nome: 'Faixa de atleta', carta: 'pingue-pongue-relampago-troca' }, { id: 'viseira-do-clube', nome: 'Viseira do clube', carta: 'pingue-pongue-relampago-set' },
    { id: 'cracha-na-testa', nome: 'Crachá na testa', carta: 'sapo-estagiario-pombo' }, { id: 'capacete-de-escalada', nome: 'Capacete de escalada', carta: 'sapo-estagiario-placar' },
    { id: 'capacete-de-obra', nome: 'Capacete de obra', carta: 'cata-certo-mao' }, { id: 'latinha-na-cabeca', nome: 'Latinha na cabeça', carta: 'cata-certo-achado' },
    { id: 'coroa-de-papel', nome: 'Coroa de papel', carta: 'xadrez-de-caderno-dez' }, { id: 'oculos-na-testa', nome: 'Óculos na testa', carta: 'xadrez-de-caderno-xeques' },
    { id: 'touca-de-dormir', nome: 'Touca de dormir', carta: 'rei-cansado-dupla' }, { id: 'coroa-torta', nome: 'Coroa torta', carta: 'rei-cansado-dez' },
    { id: 'chapeu-de-palha-do-rio', nome: 'Chapéu de pescador', carta: 'pedra-no-rio-quinze' }, { id: 'vitoria-regia', nome: 'Vitória-régia', carta: 'pedra-no-rio-constante' },
  ] as Peca[],
  moldura: [
    { id: 'papel', nome: 'Papel' }, { id: 'muralha', nome: 'Muralha', carta: 'defenda-o-fogo-chefe' }, { id: 'selo', nome: 'Selo', carta: 'explorador' },
    { id: 'tracos', nome: 'Costura', carta: 'tripla' }, { id: 'pneu', nome: 'Pneu', carta: 'drift-na-serra-combo' }, { id: 'boia', nome: 'Boia', carta: 'resgate-no-temporal-tarde' },
    { id: 'brasas', nome: 'Brasas', carta: 'defenda-o-fogo-20' }, { id: 'ouro', nome: 'Ouro', carta: 'drift-na-serra-ouro' }, { id: 'ondas', nome: 'Ondas', carta: 'resgate-no-temporal-ouro' }, { id: 'rosa', nome: 'Cerejeiras', carta: 'drift-no-lago-ouro', ou: 40 }, { id: 'trevos', nome: 'Trevos', carta: 'quatro' },
    { id: 'arco', nome: 'Arco-íris', carta: 'mes-cheio' }, { id: 'jardim', nome: 'Jardim', carta: 'drift-no-lago-triplo', antes: 'drift-no-lago-mestre', ou: 100 }, { id: 'estrelas', nome: 'Estrelas', carta: 'dono' },
    { id: 'corrimao', nome: 'Ponte vermelha', carta: 'drift-no-lago-ponte', ou: 30 },
    { id: 'zebra', nome: 'Zebra', carta: 'desenhe-e-corra-limpa' }, { id: 'regua', nome: 'Régua', carta: 'desenhe-e-corra-ouro' },
    { id: 'bambu', nome: 'Bambu', carta: 'samurai-saltador-tambor', antes: 'samurai-saltador-prata' }, { id: 'corte', nome: 'Corte', carta: 'samurai-saltador-fio' }, { id: 'folhas', nome: 'Folhas douradas', carta: 'samurai-saltador-ouro' },
    { id: 'alvo', nome: 'Alvo', carta: 'voo-na-costa-centro' }, { id: 'helice', nome: 'Hélices', carta: 'voo-na-costa-baixo', antes: 'voo-na-costa-prata' }, { id: 'nuvens', nome: 'Nuvens', carta: 'voo-na-costa-ouro' }, { id: 'penas', nome: 'Penas de harpia', carta: 'voo-na-costa-mira' },
    { id: 'cristais', nome: 'Cristais', carta: 'axolote-na-tinta-cristais' }, { id: 'pingos', nome: 'Pingos', carta: 'axolote-na-tinta-bichos' }, { id: 'pinceis', nome: 'Pincéis', carta: 'axolote-na-tinta-ouro' }, { id: 'mistura', nome: 'Mistura de tintas', carta: 'axolote-na-tinta-mira' },
    { id: 'raios', nome: 'Roda de bicicleta', carta: 'bike-na-ladeira-estrelas' }, { id: 'corrente', nome: 'Corrente', carta: 'bike-na-ladeira-manobras' }, { id: 'bandeirinhas', nome: 'Bandeirinhas', carta: 'bike-na-ladeira-ouro' }, { id: 'cadentes', nome: 'Estrelas cadentes', carta: 'bike-na-ladeira-ceu' },
    { id: 'rabiola', nome: 'Fita ao vento', carta: 'rasante-na-montanha-giros' }, { id: 'aros-de-voo', nome: 'Colar de aros', carta: 'rasante-na-montanha-colar' }, { id: 'pinheiros', nome: 'Pinheiros na neve', carta: 'rasante-na-montanha-ouro' }, { id: 'asas-de-ouro', nome: 'Asas de ouro', carta: 'rasante-na-montanha-agulhas', antes: 'rasante-na-montanha-mestre' },
    { id: 'flocos', nome: 'Flocos de neve', carta: 'manobras-na-neve-manobras' }, { id: 'baloes', nome: 'Balões', carta: 'manobras-na-neve-festa' }, { id: 'pranchas', nome: 'Pranchas', carta: 'manobras-na-neve-ouro' }, { id: 'neve-de-ouro', nome: 'Neve de ouro', carta: 'manobras-na-neve-duplo', antes: 'manobras-na-neve-mestre' },
    { id: 'semaforo', nome: 'Luzes da largada', carta: 'kart-dos-bichos-largada' }, { id: 'pneus', nome: 'Pneus', carta: 'kart-dos-bichos-vitoria' }, { id: 'jacas', nome: 'Frutas da pista', carta: 'kart-dos-bichos-ouro' }, { id: 'quadriculada', nome: 'Bandeirada', carta: 'kart-dos-bichos-semajuda' },
    { id: 'gotas', nome: 'Gotas de chuva', carta: 'rali-na-chuva-veloz' }, { id: 'setas', nome: 'Setas do copiloto', carta: 'rali-na-chuva-semajuda' }, { id: 'trofeus', nome: 'Troféus', carta: 'rali-na-chuva-ouro' }, { id: 'limpador', nome: 'Para-brisa', carta: 'rali-na-chuva-perfeita' },
    { id: 'faixas-de-perigo', nome: 'Faixas de perigo', carta: 'robos-no-subsolo-intactas' }, { id: 'descargas', nome: 'Descargas', carta: 'robos-no-subsolo-descarga' }, { id: 'engrenagens', nome: 'Engrenagens', carta: 'robos-no-subsolo-ouro' }, { id: 'nucleo-verde', nome: 'Núcleo', carta: 'robos-no-subsolo-matriarca' },
    { id: 'volante', nome: 'Volante', carta: 'do-lago-ao-farol-vitoria' }, { id: 'asfalto-molhado', nome: 'Asfalto molhado', carta: 'do-lago-ao-farol-chuva' }, { id: 'taca-da-serra', nome: 'Taça da serra', carta: 'do-lago-ao-farol-ouro' }, { id: 'luz-do-farol', nome: 'Luz do farol', carta: 'do-lago-ao-farol-farol' },
    { id: 'guidoes', nome: 'Guidões', carta: 'saltos-no-canion-variado' }, { id: 'rampas', nome: 'Rampas', carta: 'saltos-no-canion-combo' }, { id: 'sol-do-canion', nome: 'Sol do cânion', carta: 'saltos-no-canion-ouro' }, { id: 'ventania', nome: 'Ventania', carta: 'saltos-no-canion-ventania' },
    { id: 'escamas', nome: 'Escamas', carta: 'duelo-de-dragoes-sequencia' }, { id: 'muralha-do-castelo', nome: 'Muralha do castelo', carta: 'duelo-de-dragoes-lider' }, { id: 'fogo-de-ouro', nome: 'Fogo de ouro', carta: 'duelo-de-dragoes-ouro' }, { id: 'garras', nome: 'Garras', carta: 'duelo-de-dragoes-intocado' },
    { id: 'conchas', nome: 'Conchas', carta: 'vida-na-ilha-casa' }, { id: 'flores-da-ilha', nome: 'Flores da ilha', carta: 'vida-na-ilha-amigos' }, { id: 'onda-de-ouro', nome: 'Onda de ouro', carta: 'vida-na-ilha-ouro' }, { id: 'coqueiros', nome: 'Coqueiros', carta: 'vida-na-ilha-estrelas' },
    { id: 'corda-de-barco', nome: 'Corda de barco', carta: 'pesca-em-alto-mar-barco' }, { id: 'escamas-de-prata', nome: 'Escamas de prata', carta: 'pesca-em-alto-mar-camurupim' }, { id: 'anzol-de-ouro', nome: 'Anzol de ouro', carta: 'pesca-em-alto-mar-ouro' }, { id: 'cardume', nome: 'Cardume', carta: 'pesca-em-alto-mar-caderno' },
    { id: 'pneu-de-moto', nome: 'Pneu de moto', carta: 'moto-a-mil-vitoria' }, { id: 'ponteiro', nome: 'Conta-giros', carta: 'moto-a-mil-foguete' }, { id: 'muro-de-ouro', nome: 'Muro de ouro', carta: 'moto-a-mil-ouro' }, { id: 'volta-completa', nome: 'Volta completa', carta: 'moto-a-mil-volta' },
    { id: 'marcas-de-mordida', nome: 'Marcas de mordida', carta: 'monstro-guloso-tamanho4' }, { id: 'cidade-de-ouro', nome: 'Cidade de ouro', carta: 'monstro-guloso-ouro' }, { id: 'torres', nome: 'Torres', carta: 'monstro-guloso-tamanho5' }, { id: 'hamburguer', nome: 'Hambúrguer', carta: 'monstro-guloso-hamburguer' },
    { id: 'tabela-de-madeira', nome: 'Tabela de madeira', carta: 'sinuca-do-caramelo-limpa' }, { id: 'tacos-de-ouro', nome: 'Tacos de ouro', carta: 'sinuca-do-caramelo-ouro' }, { id: 'giro-de-bolas', nome: 'Giro de bolas', carta: 'sinuca-do-caramelo-embalo' }, { id: 'oitos', nome: 'Roda da oito', carta: 'sinuca-do-caramelo-craque' },
    { id: 'rede-da-cesta', nome: 'Rede da cesta', carta: 'basquete-no-terraco-vento' }, { id: 'bolas-de-ouro', nome: 'Bolas de ouro', carta: 'basquete-no-terraco-ouro' }, { id: 'refletores', nome: 'Refletores', carta: 'basquete-no-terraco-buzina' }, { id: 'couro-da-bola', nome: 'Couro da bola', carta: 'basquete-no-terraco-rei' },
    { id: 'pinos', nome: 'Pinos de golfe', carta: 'golfe-das-capivaras-mosca' }, { id: 'bolinhas', nome: 'Roda de bolinhas', carta: 'golfe-das-capivaras-longe' }, { id: 'bandeiras-de-ouro', nome: 'Bandeiras de ouro', carta: 'golfe-das-capivaras-ouro' }, { id: 'capim', nome: 'Capim alto', carta: 'golfe-das-capivaras-rei' },
    { id: 'varal', nome: 'Varal de meias', carta: 'trinca-do-toto-cadeia' }, { id: 'pegadas', nome: 'Pegadas', carta: 'trinca-do-toto-patas' }, { id: 'ossinhos', nome: 'Roda de ossinhos', carta: 'trinca-do-toto-ouro' }, { id: 'coleira', nome: 'Coleira', carta: 'trinca-do-toto-dupla' },
    { id: 'linha-de-chegada', nome: 'Linha de chegada', carta: 'pula-pula-nas-nuvens-campeao' }, { id: 'nuvenzinhas', nome: 'Nuvenzinhas', carta: 'pula-pula-nas-nuvens-inteiro' }, { id: 'piruetas', nome: 'Piruetas', carta: 'pula-pula-nas-nuvens-voando' }, { id: 'algodao-doce', nome: 'Algodão-doce', carta: 'pula-pula-nas-nuvens-rei' },
    { id: 'post-it', nome: 'Recados', carta: 'skate-no-expediente-giro' }, { id: 'cracha', nome: 'Crachá', carta: 'skate-no-expediente-intacto' }, { id: 'clipes', nome: 'Clipes', carta: 'skate-no-expediente-cheia' }, { id: 'gravata-listrada', nome: 'Gravata listrada', carta: 'skate-no-expediente-rei' },
    { id: 'ondas-do-rio', nome: 'Ondas do rio', carta: 'pedra-no-rio-firme' }, { id: 'seixos', nome: 'Seixos', carta: 'pedra-no-rio-longe' }, { id: 'juncos', nome: 'Juncos', carta: 'pedra-no-rio-certeiro' }, { id: 'circulos-na-agua', nome: 'Círculos na água', carta: 'pedra-no-rio-rei' },
    { id: 'raquetes', nome: 'Raquetes', carta: 'pingue-pongue-relampago-cortador' }, { id: 'rede-de-mesa', nome: 'Rede de mesa', carta: 'pingue-pongue-relampago-lavada' }, { id: 'bolas-em-jogo', nome: 'Bolas em jogo', carta: 'pingue-pongue-relampago-interminavel' }, { id: 'relampagos', nome: 'Relâmpagos', carta: 'pingue-pongue-relampago-rei' },
    { id: 'cordas', nome: 'Cordas', carta: 'sapo-estagiario-firme' }, { id: 'gelo-fino', nome: 'Gelo fino', carta: 'sapo-estagiario-geleira' }, { id: 'gravatas', nome: 'Gravatas', carta: 'sapo-estagiario-topo' }, { id: 'moscas', nome: 'Moscas', carta: 'sapo-estagiario-rei' },
    { id: 'cacambas', nome: 'Caçambas', carta: 'cata-certo-estrelas' }, { id: 'latinhas', nome: 'Latinhas', carta: 'cata-certo-fina' }, { id: 'garrafas', nome: 'Garrafas', carta: 'cata-certo-mistura' }, { id: 'coleta-de-ouro', nome: 'Coleta de ouro', carta: 'cata-certo-rei' },
    { id: 'casas', nome: 'Casas', carta: 'xadrez-de-caderno-captura' }, { id: 'giz-de-cera', nome: 'Giz de cera', carta: 'xadrez-de-caderno-vitoria' }, { id: 'rio', nome: 'Rio', carta: 'xadrez-de-caderno-chines' }, { id: 'coroas', nome: 'Coroas', carta: 'xadrez-de-caderno-rei' },
    { id: 'sonecas', nome: 'Sonecas', carta: 'rei-cansado-xeques' }, { id: 'luas', nome: 'Luas', carta: 'rei-cansado-vitoria' }, { id: 'veludo', nome: 'Veludo', carta: 'rei-cansado-conselheiro' }, { id: 'descanso-real', nome: 'Descanso real', carta: 'rei-cansado-rei' },
  ] as Peca[],
}
export type Parte = keyof typeof PARTES
export type Avatar = Record<Parte, string>
const ORDEM: Parte[] = ['bicho', 'fundo', 'enfeite', 'moldura']

/** Aceita qualquer coisa: o que não existe vira a peça inicial. */
export function abrirAvatar(v: unknown): Avatar {
  const t = typeof v === 'string' && v.length < 80 ? v.split('.') : []
  return Object.fromEntries(ORDEM.map((p, i) => [p, (PARTES[p].find(x => x.id === t[i]) ?? PARTES[p][0]!).id])) as Avatar
}
export const fecharAvatar = (a: Avatar): string => ORDEM.map(p => a[p]).join('.')
export const limparAvatar = (v: unknown): string => fecharAvatar(abrirAvatar(v))
type Ganhos = Pick<Guardado, 'cartas' | 'vencidos'>
export const liberada = (p: Peca, g: Ganhos): boolean => !p.carta || !!g.cartas[p.carta] || !!p.antes && !!g.cartas[p.antes] || !!p.ou && g.vencidos >= p.ou
export const conquistaDe = (p: Peca): Conquista | undefined => CONQUISTAS.find(c => c.id === p.carta)
/** Como ganhar, em uma ou duas frases. O dia do bicho é o lugar dele na lista do mês. */
export function comoLiberar(p: Peca): string {
  const c = conquistaDe(p), dia = BICHOS.findIndex(b => b.id === p.carta) + 1
  if (c) return p.ou ? `${c.como}. Ou, em qualquer aparelho, vença ${p.ou} desafios do dia` : c.como
  return dia ? `Vença um desafio no dia ${dia} de qualquer mês. Se perder o dia, dá para buscar depois, no mesmo mês` : ''
}
/** O caminho em que a pessoa está mais adiantada. Nulo quando só dá para saber dentro da partida. */
export function quantoFalta(p: Peca, g: Pick<Guardado, 'cartas' | 'meses' | 'dias' | 'vencidos' | 'hoje'>, recordes: Partial<Record<Jogo, number>>): { tem: number; de: number; desafios?: boolean } | null {
  const c = conquistaDe(p), tem = c ? andamento(c, g, recordes) : null
  const jogo = c && tem !== null ? { tem, de: c.valor } : null, desafios = p.ou ? { tem: Math.min(p.ou, g.vencidos), de: p.ou, desafios: true } : null
  return jogo && desafios ? (desafios.tem / desafios.de > jogo.tem / jogo.de ? desafios : jogo) : jogo ?? desafios
}
/** As peças que uma conquista libera. O personagem, quando há, vem primeiro. */
export const pecasDe = (carta: string): { parte: Parte; peca: Peca }[] => ORDEM.flatMap(parte => (PARTES[parte] as Peca[]).filter(x => x.carta === carta).map(peca => ({ parte, peca })))
/** O que uma carta de conquista libera, para mostrar junto dela. */
export const premioDe = (carta: string): string => pecasDe(carta).map(({ parte, peca }) => parte === 'fundo' ? `Fundo ${peca.nome}` : parte === 'moldura' ? `Moldura ${peca.nome}` : peca.nome).join(' e ')
