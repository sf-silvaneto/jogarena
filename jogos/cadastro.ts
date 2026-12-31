// O cadastro de cada jogo: nome, cor, textos e números, em um lugar só. O site, os jogos, o servidor, a montagem e os testes leem daqui.
// São três partes, para cada um levar só o que usa: REGRAS vai junto com os jogos, FICHAS é do site, e MONTAGEM só existe na hora de montar as páginas.
// Mudar um nome aqui não muda os avisos de public/licencas.txt, a documentação nem as imagens de link, que têm o nome desenhado.
export type Entrada = 'celular' | 'computador' | 'controle'
/** Quem falta não funciona. Use 'em-teste' enquanto ninguém jogou assim em um aparelho de verdade. */
export type Compatibilidade = Partial<Record<Entrada, 'sim' | 'em-teste'>>
export const categorias = ['Estratégia', 'Corrida', 'Aventura', 'Esporte'] as const
export type Categoria = (typeof categorias)[number]

export interface Regra {
  nome: string
  onde: Compatibilidade
  /** O que a pontuação conta: um e vários. */
  unidade: [string, string]
  /** O que se faz com a pontuação, nas frases de meta e de convite: "Resgate 5 pescadores", "Ana resgatou 5", "Resgatei 5". */
  verbo: [string, string, string]
  /** As metas do desafio do dia, que se revezam. `passo` faz cada jogo começar em uma diferente. */
  metas: [number, number, number, number]
  passo: number
  /** Nas corridas, o desafio larga cada dia de um ponto da pista. */
  largadaMuda?: boolean
  /** Até quanto um recorde faz sentido. */
  teto: number
}
/** Os nomes. Ficam soltos para a montagem deixar de fora dos jogos os textos que eles não usam. */
const FOGO = 'Defenda o Fogo', SERRA = 'Drift na Serra', LAGO = 'Drift no Lago', TEMPORAL = 'Resgate no Temporal', DESENHE = 'Desenhe e Corra', SAMURAI = 'Samurai Saltador', VOO = 'Voo na Costa', AXOLOTE = 'Axolote na Tinta', BIKE = 'Bike na Ladeira', RASANTE = 'Rasante na Montanha', NEVE = 'Manobras na Neve', KART = 'Kart dos Bichos', RALI = 'Rali na Chuva', ROBOS = 'Robôs no Subsolo', FAROL = 'Do Lago ao Farol', CANION = 'Saltos no Cânion', DUELO = 'Duelo de Dragões', ILHA = 'Vida na Ilha', PESCA = 'Pesca em Alto-Mar', MOTO = 'Moto a Mil', MONSTRO = 'Monstro Guloso', SINUCA = 'Sinuca do Caramelo', BASQUETE = 'Basquete no Terraço', GOLFE = 'Golfe das Capivaras', TRINCA = 'Trinca do Totó', PULA = 'Pula-Pula nas Nuvens', SKATE = 'Skate no Expediente', PEDRA = 'Pedra no Rio', PINGUE = 'Pingue-Pongue Relâmpago', SAPO = 'Sapo Estagiário', CATA = 'Cata-Certo', XADREZ = 'Xadrez de Caderno', REI = 'Rei Cansado'
const regras = {
  'defenda-o-fogo': { nome: FOGO, onde: { celular: 'sim', computador: 'sim', controle: 'sim' }, unidade: ['onda', 'ondas'], verbo: ['Chegue à', 'chegou à', 'Cheguei à'], metas: [6, 7, 8, 7], passo: 0, teto: 999 },
  'drift-na-serra': { nome: SERRA, onde: { celular: 'sim', computador: 'sim', controle: 'sim' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [4500, 5500, 7000, 6000], passo: 1, largadaMuda: true, teto: 999999 },
  'drift-no-lago': { nome: LAGO, onde: { computador: 'sim', controle: 'sim' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [4000, 5000, 6000, 5500], passo: 3, largadaMuda: true, teto: 999999 },
  'resgate-no-temporal': { nome: TEMPORAL, onde: { celular: 'sim', computador: 'sim', controle: 'sim' }, unidade: ['pescador', 'pescadores'], verbo: ['Resgate', 'resgatou', 'Resgatei'], metas: [5, 6, 8, 7], passo: 2, teto: 999 },
  'desenhe-e-corra': { nome: DESENHE, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3000, 4000, 3500, 5000], passo: 3, teto: 10000 },
  'samurai-saltador': { nome: SAMURAI, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['bambu', 'bambus'], verbo: ['Pule', 'pulou', 'Pulei'], metas: [22, 28, 34, 28], passo: 1, teto: 250 },
  'voo-na-costa': { nome: VOO, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [1600, 1800, 2000, 1700], passo: 10, teto: 2800 },
  'axolote-na-tinta': { nome: AXOLOTE, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [700, 900, 1100, 900], passo: 10, teto: 9999 },
  'bike-na-ladeira': { nome: BIKE, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3200, 3500, 3900, 3400], passo: 100, teto: 6500 },
  'rasante-na-montanha': { nome: RASANTE, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [2800, 3100, 3400, 3000], passo: 100, teto: 7000 },
  'manobras-na-neve': { nome: NEVE, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [2600, 2900, 3200, 2800], passo: 100, teto: 8000 },
  'kart-dos-bichos': { nome: KART, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [2700, 3000, 3300, 2900], passo: 100, teto: 9000 },
  'rali-na-chuva': { nome: RALI, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3800, 4200, 4600, 4000], passo: 100, teto: 8000 },
  'robos-no-subsolo': { nome: ROBOS, onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [4000, 5000, 6000, 5000], passo: 500, teto: 999999 },
  'do-lago-ao-farol': { nome: FAROL, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3500, 3700, 4000, 3600], passo: 100, teto: 10000 },
  'saltos-no-canion': { nome: CANION, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3600, 3000, 4000, 2600], passo: 100, teto: 10000 },
  'duelo-de-dragoes': { nome: DUELO, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3000, 2500, 3500, 2000], passo: 1, teto: 40000 },
  'vida-na-ilha': { nome: ILHA, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [450, 400, 700, 500], passo: 1, teto: 9000 },
  'pesca-em-alto-mar': { nome: PESCA, onde: { computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [260, 280, 380, 270], passo: 1, teto: 9000 },
  'moto-a-mil': { nome: MOTO, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [3600, 3900, 4300, 3700], passo: 2, teto: 8000 },
  'monstro-guloso': { nome: MONSTRO, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [800, 1100, 900, 1000], passo: 3, teto: 8000 },
  'sinuca-do-caramelo': { nome: SINUCA, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [400, 600, 800, 500], passo: 2, teto: 5000 },
  'basquete-no-terraco': { nome: BASQUETE, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [20, 25, 30, 25], passo: 1, teto: 140 },
  'golfe-das-capivaras': { nome: GOLFE, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [220, 260, 300, 260], passo: 10, teto: 1200 },
  'trinca-do-toto': { nome: TRINCA, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [7000, 8000, 9000, 8000], passo: 3, teto: 60000 },
  'pula-pula-nas-nuvens': { nome: PULA, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [1900, 2100, 2300, 2100], passo: 2, teto: 4000 },
  'skate-no-expediente': { nome: SKATE, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [6000, 7000, 8000, 7000], passo: 1, teto: 200000 },
  'pedra-no-rio': { nome: PEDRA, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['quique', 'quiques'], verbo: ['Faça', 'fez', 'Fiz'], metas: [55, 65, 75, 60], passo: 1, teto: 200 },
  'pingue-pongue-relampago': { nome: PINGUE, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [600, 700, 800, 700], passo: 1, teto: 100000 },
  'sapo-estagiario': { nome: SAPO, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [150, 220, 300, 200], passo: 1, teto: 5000 },
  'cata-certo': { nome: CATA, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [800, 1100, 1500, 1000], passo: 1, teto: 100000 },
  'xadrez-de-caderno': { nome: XADREZ, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [600, 1000, 1600, 1000], passo: 1, teto: 30000 },
  'rei-cansado': { nome: REI, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [500, 900, 1400, 900], passo: 1, teto: 30000 },
} satisfies Record<string, Regra>
export type Jogo = keyof typeof regras
export const REGRAS: Record<Jogo, Regra> = regras
/**
 * Na ordem em que aparecem no site. O id é um só para tudo: endereço, pastas, imagens, ficha, recordes, cartas e ranking.
 * Trocar depois de publicado pede desvio em public/_redirects e a passagem do que está no banco (servidor/banco.ts).
 */
export const IDS = Object.keys(regras) as Jogo[]

export interface Ficha {
  categoria: Categoria
  /** Que tipo de jogo é, em duas a quatro palavras, para quem nunca ouviu o nome. */
  genero: string
  /** Três frases: o que se faz, o que há no caminho e o que faz pontuar. Só sobre o jogo; aparelho e peso ficam na página dele. */
  resumo: string
  /** Quanto baixa na primeira visita, em MB. O teste compara com os arquivos montados. */
  peso: number
  /** O jogo pede celular ou computador médio para cima. Quem não tem isto roda nos simples, pela medida de docs/desempenho.md. */
  medio?: true
  /** O que foge do comum em "O que precisa", na página do jogo. */
  precisa?: { celular?: string; computador?: string; navegador?: string }
  /** O dia em que entrou no site: por uma semana, o álbum mostra "Novo". */
  desde?: string
  /** O que aparece no jogo, para os pais decidirem. Uma ou duas frases. */
  paraPais: string
  /** Luz, movimento e som, em uma frase curta: aparece junto do botão Jogar, para quem é sensível a isso. */
  sentidos: string
  /** O que "Menos movimento e luzes" muda neste jogo, em uma frase, sem ponto no fim. */
  calmo: string
  /** Pelos comandos: quantos dedos ou teclas ao mesmo tempo. É uma estimativa do dono do site, não uma faixa de idade. */
  dificuldade: 'fácil' | 'médio' | 'difícil'
  /** Quanto dura uma partida do desafio do dia, em poucas palavras. */
  dura: string
  /** O que alguém escreveria na busca para achar este jogo e que não está no nome, no gênero nem na categoria. Separadas por espaço, sem marca de outros jogos. */
  palavras: string
  /** Página do jogo no portal: o que os buscadores mostram e o que há na imagem do link. */
  descricao: string
  capaTexto: string
}
export const FICHAS: Record<Jogo, Ficha> = {
  'defenda-o-fogo': {
    categoria: 'Estratégia', genero: 'Defesa de torre', peso: 0.5,
    resumo: 'Construa torres e não deixe os monstros apagarem o fogo. Cada onda vem mais forte, e todo dia o desafio traz um mapa novo. Junte ouro, melhore as torres e aguente o máximo que puder.',
    paraPais: 'Tem monstros e combate de fantasia, sem sangue. Os clarões podem ser suavizados no menu de pausa.',
    sentidos: 'Tem clarões, câmera que treme e som.',
    calmo: 'Suaviza os clarões', dificuldade: 'médio', dura: 'Sem fim',
    palavras: 'torres monstros castelo mapa guerra fogueira',
    descricao: `Comandos, torres e terras de ${FOGO}, jogo grátis de defesa de torre em 3D no navegador.`,
    capaTexto: `Cena do jogo ${FOGO}: torres acesas ao longo de uma estrada de pedra, à noite`,
  },
  'drift-na-serra': {
    categoria: 'Corrida', genero: 'Derrapagem na terra', peso: 0.35,
    resumo: 'Derrape pela estrada de terra da serra, entre ipês em flor. Aqui não ganha quem chega antes: ganha quem anda de lado. Emende uma curva na outra para seus pontos valerem até o triplo.',
    paraPais: 'É uma corrida de carro sozinho, sem outras pessoas na pista. Derrapar é só no jogo: na rua, é perigoso e proibido.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não treme, não inclina e não abre com a velocidade', dificuldade: 'médio', dura: '2 a 3 minutos',
    palavras: 'carro carrinho drift',
    descricao: `Comandos e dicas de ${SERRA}, jogo grátis de corrida na terra em 3D no navegador.`,
    capaTexto: `Cena do jogo ${SERRA}: um carro verde derrapa em uma estrada de terra vermelha`,
  },
  'drift-no-lago': {
    categoria: 'Corrida', genero: 'Derrapagem à beira do lago', peso: 60, medio: true,
    precisa: { computador: 'De preferência com placa de vídeo dedicada. Se ficar lento, o jogo baixa a resolução sozinho. Chromebook e notebook simples podem não abrir', celular: `Não funciona: a pista e o carro são pesados demais. Jogue ${SERRA}, que tem a mesma pista em outro cenário e ajuda na direção. Recorde e ranking são separados` },
    resumo: 'Derrape em alta velocidade entre o lago, a mata e uma vila florida. O carro não tem ajuda na direção e roda fácil. Quem segura a curva e emenda a próxima faz muito mais pontos.',
    paraPais: 'É uma corrida de carro sozinho, sem outras pessoas na pista. Derrapar é só no jogo: na rua, é perigoso e proibido.',
    sentidos: 'Tem velocidade, câmera que inclina e som.',
    calmo: 'A câmera não inclina nas curvas', dificuldade: 'difícil', dura: '2 a 3 minutos',
    palavras: 'carro carrinho drift',
    descricao: `Comandos e requisitos de ${LAGO}, jogo grátis de derrapagem em 3D para computador.`,
    capaTexto: `Cena do jogo ${LAGO}: um carro azul derrapa na terra, com um lago e uma montanha nevada ao fundo`,
  },
  'resgate-no-temporal': {
    categoria: 'Aventura', genero: 'Resgate no mar', peso: 0.35,
    resumo: 'Enfrente o temporal, ache os pescadores e leve todos ao farol. Siga a luz vermelha dos botes entre ondas e pedras, contra o relógio. Encher o barco dá segundos extras.',
    paraPais: 'É um salvamento no mar, e ninguém se fere. Os relâmpagos são fracos e podem ser desligados no menu de pausa.',
    sentidos: 'Tem relâmpagos fracos, balanço do mar e som.',
    calmo: 'Desliga os relâmpagos e deixa o mar mais calmo', dificuldade: 'fácil', dura: '2 a 3 minutos',
    palavras: 'barco navio chuva farol salvar pescador',
    descricao: `Comandos e dicas de ${TEMPORAL}, jogo grátis de resgate no mar em 3D no navegador.`,
    capaTexto: `Cena do jogo ${TEMPORAL}: um barco azul e vermelho em um temporal, com um farol ao fundo`,
  },
  'desenhe-e-corra': {
    categoria: 'Corrida', genero: 'Corrida na pista que você desenha', peso: 0.9,
    resumo: 'Desenhe uma volta no papel e veja o traço virar uma pista em 3D. Depois, corra nela contra até sete rivais. Ultrapasse e faça uma volta rápida para somar mais pontos.',
    paraPais: 'É desenho e corrida de carros. Não tem violência nem conversa com outras pessoas.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'fácil', dura: '2 minutos',
    palavras: 'carro carrinho desenho desenhar',
    descricao: `Comandos e dicas de ${DESENHE}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${DESENHE}: carros de corrida em uma pista à beira do mar`,
  },
  'samurai-saltador': {
    categoria: 'Aventura', genero: 'Pulo e precisão', peso: 0.5,
    resumo: 'Salte de bambu em bambu até o sino do templo. No caminho, corte cercas e lanternas no ar e mire bem cada pouso. Se cair na água, volte à última bandeira e continue.',
    paraPais: 'Quem cai só se molha e volta a pular. A espada corta cercas e lanternas, nunca pessoas ou bichos.',
    sentidos: 'Tem altura, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'médio', dura: '2 minutos e meio',
    palavras: 'ninja pular espada templo',
    descricao: `Comandos, regras e dicas de ${SAMURAI}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${SAMURAI}: um samurai em um pula-pula salta entre bambus altos sobre um lago`,
  },
  'voo-na-costa': {
    categoria: 'Aventura', genero: 'Voo por dentro dos aros', peso: 11, medio: true,
    resumo: 'Pilote um avião por dentro dos aros, sobre o mar, a serra e as ilhas. São cinco aviões, cada um com seu jeito de voar. Passe bem no centro e acelere para marcar mais.',
    paraPais: 'É um passeio de avião contra o relógio. Quem bate volta ao último aro, sem explosão nem feridos.',
    sentidos: 'Tem velocidade, câmera que inclina e som.',
    calmo: 'A câmera não inclina junto com o avião', dificuldade: 'médio', dura: '1 a 2 minutos',
    palavras: 'avião voar piloto mar',
    descricao: `Comandos e dicas de ${VOO}, jogo grátis de avião no navegador.`,
    capaTexto: `Cena do jogo ${VOO}: um avião vermelho a caminho de um aro dourado, sobre uma baía com ponte`,
  },
  'axolote-na-tinta': {
    categoria: 'Corrida', genero: 'Corrida sem fim', peso: 0.5,
    resumo: 'Corra por 14 mundos de tinta sem bater em nada. Troque de faixa, pule as dobras da pista e pinte os bichos que aparecem. Uma batida encerra tudo, e a próxima corrida começa na hora.',
    paraPais: 'O axolote atira tinta em bichinhos de desenho, que viram um borrão colorido. Não tem sangue nem armas de verdade. As cores são fortes e se mexem o tempo todo.',
    sentidos: 'Tem cores fortes, velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'fácil', dura: 'Até a primeira batida',
    palavras: 'bicho animal correr cores pular',
    descricao: `Comandos e dicas de ${AXOLOTE}, jogo de corrida sem fim, grátis no navegador.`,
    capaTexto: `Cena do jogo ${AXOLOTE}: um axolote corre por uma pista de tinta colorida`,
  },
  'bike-na-ladeira': {
    categoria: 'Corrida', genero: 'Descida de bicicleta', peso: 0.9,
    resumo: 'Desça de bicicleta as ladeiras coloridas de Valparaíso. Passe por escadarias, vielas e telhados até a praça. Junte estrelas, acerte manobras nos saltos e freie antes das curvas.',
    paraPais: 'O ciclista cai, balança e volta para a rua inteiro. Não tem sangue nem outras pessoas para enfrentar. Descer escadas e telhados é só no jogo: na rua, é perigoso.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'fácil', dura: '2 minutos',
    palavras: 'bicicleta cidade manobras',
    descricao: `Comandos e dicas de ${BIKE}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${BIKE}: uma bicicleta descendo entre casas coloridas, com o mar ao fundo`,
  },
  'rasante-na-montanha': {
    categoria: 'Aventura', genero: 'Voo rente ao chão', peso: 0.5,
    resumo: 'Salte do alto da montanha e voe até o vale com uma roupa de asas. Quanto mais perto do chão, mais pontos. Passe por dentro dos aros, dê giros e tente chegar sem encostar.',
    paraPais: 'É um voo pela montanha. Quem encosta no chão volta ao ar, sem machucado. Não tem violência nem outras pessoas.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'médio', dura: '3 minutos',
    palavras: 'voar planar asas aros',
    descricao: `Comandos e dicas de ${RASANTE}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${RASANTE}: uma pessoa com roupa de asas voa rente à neve, na direção de aros coloridos`,
  },
  'manobras-na-neve': {
    categoria: 'Aventura', genero: 'Snowboard e manobras', peso: 0.5,
    resumo: 'Desça a montanha de snowboard, da largada à chegada lá embaixo. Estoure balões e use os saltos para fazer giros e mortais. Pouse de pé para guardar o bônus.',
    paraPais: 'É uma descida de snowboard. Quem cai se levanta e continua, sem sangue nem ferimento. Não tem outras pessoas.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'médio', dura: '1 a 2 minutos',
    palavras: 'prancha esqui gelo montanha',
    descricao: `Comandos, dicas e recordes de ${NEVE}, jogo grátis de snowboard no navegador.`,
    capaTexto: `Cena do jogo ${NEVE}: uma pessoa de snowboard salta sobre a neve, perto de balões coloridos`,
  },
  'kart-dos-bichos': {
    categoria: 'Corrida', genero: 'Corrida de kart', peso: 0.4,
    resumo: 'Corra de kart contra sete bichos em duas voltas. Pegue presentes na pista e use coco, jaca ou caldo de cana na hora certa. Derrapar, acertar os rivais e chegar na frente dão pontos.',
    paraPais: 'Os bichos jogam frutas e brinquedos uns nos outros. Quem é atingido roda e volta a correr: não há armas nem machucados.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'fácil', dura: '2 a 3 minutos',
    palavras: 'carro carrinho animal',
    descricao: `Bichos, objetos e dicas de ${KART}, corrida grátis no navegador.`,
    capaTexto: `Cena do jogo ${KART}: bichos brasileiros disputam uma curva de kart na praia`,
  },
  'rali-na-chuva': {
    categoria: 'Corrida', genero: 'Rali visto de dentro', peso: 0.3,
    resumo: 'Dirija um carro de rali em uma estrada molhada, com chuva no para-brisa. O copiloto avisa cada curva antes de ela chegar. Curvas sem sair da estrada e um bom tempo dão pontos.',
    paraPais: 'É uma corrida contra o relógio, sem rivais e sem ninguém na estrada. O carro não quebra nem machuca: quem sai da estrada volta para ela.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'médio', dura: '2 a 4 minutos',
    palavras: 'carro carrinho rally copiloto',
    descricao: `Comandos, lugares e dicas de ${RALI}, jogo de corrida grátis no navegador.`,
    capaTexto: `Cena do jogo ${RALI}: o painel de um carro de rali e uma estrada molhada no meio da mata`,
  },
  'robos-no-subsolo': {
    categoria: 'Aventura', genero: 'Tiro visto de cima', peso: 20, medio: true,
    resumo: 'Desça nove andares cheios de robôs com a agente Rin. As portas trancam, eles atiram, e cada sala tem uma surpresa. Quem destrói vários em sequência faz mais pontos.',
    paraPais: 'É um jogo de tiro: a agente Rin atira em robôs e drones, que explodem, e ela cai quando a vida acaba. Não tem sangue nem outras pessoas.',
    sentidos: 'Tem muita ação na tela, clarões, tremor e som.',
    calmo: 'Tira o tremor da câmera', dificuldade: 'difícil', dura: 'Mais de 10 minutos',
    palavras: 'atirar luta lutar arma',
    descricao: `Comandos e dicas de ${ROBOS}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${ROBOS}: a agente Rin atira em robôs em um corredor alagado`,
  },
  'do-lago-ao-farol': {
    categoria: 'Corrida', genero: 'Corrida na serra', peso: 40, medio: true,
    resumo: 'Corra na serra, do lago até o farol, contra cinco rivais. A chuva molha o asfalto, e há túneis, pontes e vilas no caminho. Deixe rivais para trás e chegue sem bater para somar mais.',
    paraPais: 'É corrida em estrada, com batidas que amassam o carro e soltam fumaça. Ninguém aparece ferido, e não há conversa com outras pessoas.',
    sentidos: 'Tem velocidade, batidas com barulho forte, chuva e som.',
    calmo: 'Tira o desfoque da velocidade', dificuldade: 'médio', dura: '2 a 3 minutos',
    palavras: 'carro carrinho estrada chuva',
    descricao: `Comandos e dicas de ${FAROL}, jogo de corrida grátis no navegador.`,
    capaTexto: `Cena do jogo ${FAROL}: um carro esportivo em uma estrada de serra à beira de um lago`,
  },
  'saltos-no-canion': {
    categoria: 'Corrida', genero: 'Descida com manobras', peso: 0.5,
    resumo: 'Desça um cânion de bicicleta, vendo tudo de dentro do capacete. Há três trilhas, com rampas, degraus e vãos enormes. Acerte manobras no ar e pouse reto para ganhar nota dos juízes.',
    paraPais: 'É esporte radical. Quem erra o salto cai e rola no chão, sem sangue, e volta ao último ponto. Não há conversa com outras pessoas.',
    sentidos: 'Tem altura, câmera que balança e som.',
    calmo: 'A câmera não balança', dificuldade: 'difícil', dura: '1 a 2 minutos',
    palavras: 'bike bicicleta rampa',
    descricao: `Comandos e manobras de ${CANION}, jogo de bicicleta grátis no navegador.`,
    capaTexto: `Cena do jogo ${CANION}: um ciclista no ar, com as pedras vermelhas do cânion ao fundo`,
  },
  'duelo-de-dragoes': {
    categoria: 'Aventura', genero: 'Combate no ar', peso: 14, medio: true,
    resumo: 'Monte em um dragão e lute contra outros cinco em volta de um castelo gigante. Atire bolas de fogo, sopre de perto e use o poder de cada dragão. Quem derruba mais em três minutos vence.',
    paraPais: 'É combate de fantasia entre dragões, com fogo, explosões e quedas, sem sangue. Os rivais são do computador, e não há conversa com outras pessoas.',
    sentidos: 'Tem clarões, câmera que treme e som.',
    calmo: 'A câmera não treme', dificuldade: 'difícil', dura: '3 minutos',
    palavras: 'dragão luta lutar voar fogo castelo atirar',
    descricao: `Comandos e dragões de ${DUELO}, jogo grátis de combate no ar no navegador.`,
    capaTexto: `Cena do jogo ${DUELO}: um dragão soltando fogo perto de um castelo gigante`,
  },
  'vida-na-ilha': {
    categoria: 'Aventura', genero: 'Vida e coleção', peso: 0.3,
    resumo: 'Pesque, cace insetos, plante e decore uma ilha só sua. As estações e o relógio seguem o dia de verdade. Na gincana, são 3 minutos valendo pontos na mesma ilha para todos.',
    paraPais: 'É uma ilha tranquila, sem violência e sem outras pessoas de verdade. As moedas são só do jogo: nada custa dinheiro.',
    sentidos: 'Tem movimento leve e som.',
    calmo: 'Não muda este jogo, que é visto de cima e não balança', dificuldade: 'fácil', dura: '3 minutos',
    palavras: 'pescar pesca peixe inseto plantar fazenda decorar calmo',
    descricao: `Comandos e dicas de ${ILHA}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${ILHA}: uma vila com casas coloridas, árvores e praia`,
  },
  'pesca-em-alto-mar': {
    categoria: 'Aventura', genero: 'Pescaria em uma ilha', peso: 20, medio: true, desde: '2026-12-28',
    precisa: { computador: 'De preferência com placa de vídeo dedicada. A primeira abertura demora mais, porque a imagem é preparada', celular: 'Não funciona: o mar usa um tipo de imagem que pede placa de vídeo, e os comandos são de teclado, mouse ou controle', navegador: 'Chrome ou Edge atualizado, com WebGPU, que é a parte do navegador que desenha este mar' },
    resumo: 'Lance a linha, espere a boia afundar e fisgue na hora certa. Puxe sem arrebentar, porque peixe grande briga. Venda na banca, equipe o barco e procure a baleia em alto-mar.',
    paraPais: 'É uma pescaria realista: os peixes são fisgados, guardados na caixa e vendidos. As moedas são do jogo e não custam dinheiro. Não tem conversa com outras pessoas.',
    sentidos: 'Tem movimento de câmera, balanço do mar e som.',
    calmo: 'Para a cena da abertura. Na pausa, há também “Câmera mais lenta”', dificuldade: 'médio', dura: '4 minutos',
    palavras: 'pescar peixe barco baleia calmo',
    descricao: `Comandos e dicas de ${PESCA}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${PESCA}: um píer de madeira, um barco e o mar ao entardecer`,
  },
  'moto-a-mil': {
    categoria: 'Corrida', genero: 'Corrida de moto', peso: 24, medio: true, desde: '2026-12-28',
    resumo: 'Corra de moto pelas estradas de uma ilha, vendo tudo de dentro do capacete. Há vilas, muros de pedra e uma serra, a mais de 250 km/h. Passe os três rivais e chegue sem cair.',
    paraPais: 'É corrida de moto em estrada fechada. Quem cai vê a tela escurecer e volta à pista, sem sangue. Não há conversa com outras pessoas. Correr assim é só no jogo: na rua, é perigoso e proibido.',
    sentidos: 'Tem muita velocidade, câmera que balança e som.',
    calmo: 'Para a cena da abertura. Na corrida, a vista do capacete continua se mexendo', dificuldade: 'difícil', dura: '2 minutos',
    palavras: 'motocicleta motoqueiro estrada',
    descricao: `Comandos e trechos de ${MOTO}, jogo de corrida de moto grátis no navegador.`,
    capaTexto: `Cena do jogo ${MOTO}: o painel de uma moto em uma estrada estreita, com um rival na frente`,
  },
  'monstro-guloso': {
    categoria: 'Aventura', genero: 'Comer a cidade', peso: 0.4, desde: '2026-12-28',
    resumo: 'Você é um monstro cor-de-rosa que come uma cidade à beira-mar. Comece pelos lanches e devore carros, lojas e torres. Emende mordidas para multiplicar pontos e pegue o hambúrguer.',
    paraPais: 'É um monstro de desenho que engole lanches, carros, lojas e torres de uma cidade vazia. Não tem sangue nem gente. Não tem conversa com outras pessoas.',
    sentidos: 'Tem movimento rápido, câmera que balança um pouco e som.',
    calmo: 'A câmera não treme, e somem a poeira e as migalhas', dificuldade: 'fácil', dura: '45 segundos',
    palavras: 'comer comida hambúrguer bicho',
    descricao: `Comandos e dicas de ${MONSTRO}, jogo grátis de comer a cidade, no navegador.`,
    capaTexto: `Cena do jogo ${MONSTRO}: um monstro cor-de-rosa de boca aberta na frente de um hambúrguer`,
  },
  'sinuca-do-caramelo': {
    categoria: 'Esporte', genero: 'Sinuca de bola 8', peso: 0.15, desde: '2026-12-30',
    resumo: 'Mire, puxe o taco e encaçape as suas sete bolas antes da bola 8. Do outro lado da mesa está o Novato, o Veterano, o Craque ou um amigo. Bolas seguidas e vitória fazem mais pontos.',
    paraPais: 'É só uma mesa de sinuca. Não tem aposta, bebida nem conversa com outras pessoas.',
    sentidos: 'Tem movimento leve e som.',
    calmo: 'O brilho das caçapas não aparece', dificuldade: 'médio', dura: '3 a 6 minutos',
    palavras: 'sinuca bilhar snooker pool taco bola 8 mesa dois jogadores',
    descricao: `Comandos e dicas de ${SINUCA}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${SINUCA}: um taco mira a bola branca em uma mesa verde`,
  },
  'basquete-no-terraco': {
    categoria: 'Esporte', genero: 'Arremesso de basquete', peso: 0.2, desde: '2026-12-30',
    resumo: 'Arremesse do alto de um prédio e faça o máximo de cestas em um minuto. No caminho, a bola troca de lugar e o vento aumenta. Cesta limpa, de tabela e em sequência vale mais pontos.',
    paraPais: 'É só uma quadra de basquete e uma bola. Não tem violência, compra nem conversa com outras pessoas.',
    sentidos: 'Tem câmera que acompanha a bola e som.',
    calmo: 'A câmera fica parada', dificuldade: 'médio', dura: '1 minuto',
    palavras: 'basquete basquetebol cesta bola arremesso lance livre quadra basketball',
    descricao: `Comandos e dicas de ${BASQUETE}, jogo grátis de basquete no navegador.`,
    capaTexto: `Cena do jogo ${BASQUETE}: a bola voa para a cesta em uma quadra no alto de um prédio, ao pôr do sol`,
  },
  'golfe-das-capivaras': {
    categoria: 'Esporte', genero: 'Golfe em três buracos', peso: 1.4, desde: '2026-12-30',
    resumo: 'Leve a bola até o buraco em poucas tacadas, cada uma com três toques. São três buracos por partida, em sete paisagens. O vento muda, e as capivaras passeiam pela grama.',
    paraPais: 'É só golfe, com capivaras na grama. Não tem violência, compra nem conversa com outras pessoas.',
    sentidos: 'Tem câmera que acompanha a bola e som.',
    calmo: 'A câmera não segue a bola no ar', dificuldade: 'médio', dura: '4 minutos',
    palavras: 'golfe golf taco bola buraco green capivara capivaras campo tacada minigolfe esporte',
    descricao: `Comandos e dicas de ${GOLFE}, jogo grátis de golfe no navegador.`,
    capaTexto: `Cena do jogo ${GOLFE}: uma capivara na grama ao lado da bandeira amarela, em um campo de golfe`,
  },
  'trinca-do-toto': {
    categoria: 'Estratégia', genero: 'Juntar três iguais', peso: 0.3, desde: '2026-12-30',
    resumo: 'Troque as peças e junte três ou mais iguais. Há lama, caixas e ossos pelo caminho das 1.036 fases. Juntar quatro ou cinco faz o Totó correr, latir e render muitos pontos.',
    paraPais: 'É só um cachorro, brinquedos e peças coloridas. Não tem violência, compras nem conversa com outras pessoas.',
    sentidos: 'Tem movimento, tremor leve, música e som.',
    calmo: 'A tela não treme, não pisca e voam menos pedacinhos', dificuldade: 'fácil', dura: '20 jogadas',
    palavras: 'combinar três match 3 quebra-cabeça puzzle cachorro doce peças coloridas cãozinho',
    descricao: `Comandos, poderes e dicas de ${TRINCA}, jogo grátis de juntar três no navegador.`,
    capaTexto: `Cena do jogo ${TRINCA}: um cachorro preto ao lado de um tabuleiro de bolinhas, meias e esquilos`,
  },
  'pula-pula-nas-nuvens': {
    categoria: 'Corrida', genero: 'Corrida de obstáculos', peso: 0.1, desde: '2026-12-31',
    resumo: 'Corra e pule com um monstrinho em plataformas no meio das nuvens. Barras giratórias e bolas saltadoras derrubam quem vacila. Chegar cedo e na frente rende mais pontos.',
    paraPais: 'São monstrinhos coloridos em uma corrida. Quem cai volta para a bandeira. Não tem violência, compras nem conversa com outras pessoas.',
    sentidos: 'Tem movimento, música e som.',
    calmo: 'O monstrinho não gira no ar e a câmera acompanha mais devagar', dificuldade: 'médio', dura: '1 minuto',
    palavras: 'monstrinho obstáculo pulo plataforma festa corrida 3d',
    descricao: `Comandos, pulos e dicas de ${PULA}, corrida de obstáculos grátis no navegador.`,
    capaTexto: `Cena do jogo ${PULA}: monstrinhos coloridos pulando em plataformas no meio das nuvens`,
  },
  'skate-no-expediente': {
    categoria: 'Aventura', genero: 'Skate em cômodos gigantes', peso: 9, desde: '2026-12-31',
    resumo: 'Um funcionário foge das reuniões de skate em um banheiro, uma mesa e uma cozinha gigantes. Cada cômodo tem nove compromissos. Valem as manobras de dois minutos.',
    paraPais: 'É um jogo de skate com humor de escritório. O personagem cai de vez em quando, sem sangue nem violência, e não há outras pessoas.',
    sentidos: 'Tem movimento de câmera e som.',
    calmo: 'A câmera e os efeitos continuam iguais', dificuldade: 'difícil', dura: '2 minutos',
    palavras: 'skate manobra escritório banheiro cozinha',
    descricao: `Comandos e dicas de ${SKATE}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${SKATE}: um homem de gravata dando uma manobra de skate em um banheiro gigante`,
  },
  'pedra-no-rio': {
    categoria: 'Aventura', genero: 'Pedra quicando no rio', peso: 0.5, desde: '2026-12-31',
    resumo: 'Escolha uma pedra chata, acerte o ângulo e solte na hora certa para ela quicar na água. São cinco arremessos, e vale a soma dos quiques. Quem faz um arremesso longo libera pedras raras.',
    paraPais: 'É um jogo calmo de atirar pedras na água de um rio. Não tem violência nem outras pessoas.',
    sentidos: 'Tem movimento, um leve tremor de tela nos quiques, música suave e som.',
    calmo: 'A tela não treme e não há confete', dificuldade: 'fácil', dura: '1 minuto',
    palavras: 'pedra rio água quicar lago arremesso',
    descricao: `Comandos e dicas de ${PEDRA}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${PEDRA}: um dinossauro na margem atirando uma pedra no rio ao pôr do sol`,
  },
  'pingue-pongue-relampago': {
    categoria: 'Esporte', genero: 'Tênis de mesa em 3D', peso: 0.4, desde: '2026-12-31',
    resumo: 'Leve a raquete com o mouse ou o dedo e rebata. Um movimento rápido vira cortada, para cima dá efeito e para o lado faz a bola curvar. São quatro adversários, do iniciante ao relâmpago.',
    paraPais: 'É um jogo de tênis de mesa contra o computador. Não tem violência nem outras pessoas.',
    sentidos: 'Tem movimento de câmera, um leve tremor nas cortadas e som.',
    calmo: 'A câmera não treme nem gira', dificuldade: 'médio', dura: '3 minutos',
    palavras: 'ping pong tênis de mesa raquete esporte',
    descricao: `Comandos e dicas de ${PINGUE}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${PINGUE}: uma mesa de pingue-pongue iluminada em um ginásio, com duas raquetes`,
  },
  'sapo-estagiario': {
    categoria: 'Aventura', genero: 'Escalada com a língua', peso: 1.3, desde: '2026-12-31',
    resumo: 'O Zé é um sapo estagiário que precisa subir 116 metros de paredão usando só a língua. Segure em uma pedra, arraste para puxar e solte para voar. Sem caminho de volta: caiu, caiu.',
    paraPais: 'É um jogo de escalada com um sapo. As quedas são de desenho animado e não há outras pessoas.',
    sentidos: 'Tem movimento de câmera, um leve tremor nas quedas e som.',
    calmo: 'A câmera não treme', dificuldade: 'difícil', dura: '10 minutos',
    palavras: 'sapo escalada montanha língua estagiário',
    descricao: `Comandos e dicas de ${SAPO}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${SAPO}: um sapo de gravata pendurado pela língua em um paredão de pedra`,
  },
  'cata-certo': {
    categoria: 'Aventura', genero: 'Separar o lixo reciclável', peso: 0.8, desde: '2026-12-31',
    resumo: 'Os itens chegam pela esteira e cada um tem a sua caçamba. São cinco: metal, plástico, papel, rejeito e pilhas. A Lupe ensina cada item novo, e a esteira acelera a cada turno.',
    paraPais: 'É um jogo de separação de lixo reciclável, com curiosidades sobre o que vai em cada caçamba. Sem violência.',
    sentidos: 'Tem movimento na tela, piscadas leves nos erros e som.',
    calmo: 'Menos movimento', dificuldade: 'fácil', dura: '2 minutos',
    palavras: 'reciclagem lixo coleta seletiva esteira separar',
    descricao: `Comandos e dicas de ${CATA}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${CATA}: uma esteira de reciclagem com cinco caçambas coloridas`,
  },
  'xadrez-de-caderno': {
    categoria: 'Estratégia', genero: 'Xadrez e xadrez chinês', peso: 0.7, desde: '2026-12-31',
    resumo: 'Resolva problemas de xadrez em três minutos, ou jogue uma partida numa folha de caderno. Tem xadrez e xadrez chinês. São quatro níveis de adversário, e também dá para jogar a dois.',
    paraPais: 'É um jogo de tabuleiro, com peças desenhadas de bichos. Sem conversa com outras pessoas e sem violência.',
    sentidos: 'Tem movimento leve das peças e som.',
    calmo: 'Menos movimento', dificuldade: 'médio', dura: '3 minutos',
    palavras: 'xadrez chines xiangqi problemas xeque mate tabuleiro caderno',
    descricao: `Comandos e dicas de ${XADREZ}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${XADREZ}: peças em forma de bichos em um tabuleiro desenhado em folha de caderno`,
  },
  'rei-cansado': {
    categoria: 'Estratégia', genero: 'Xadrez ao contrário', peso: 0.4, desde: '2026-12-31',
    resumo: 'O rei quer se aposentar e só sai com um xeque-mate. Obrigue o adversário a dar o mate em você. Tem desafios contra o relógio e a partida inteira.',
    paraPais: 'É um jogo de tabuleiro em que vence quem levar o xeque-mate. Sem conversa com outras pessoas e sem violência.',
    sentidos: 'Tem movimento leve das peças e som.',
    calmo: 'Menos movimento', dificuldade: 'difícil', dura: '3 minutos',
    palavras: 'xadrez invertido contrario mate rei tabuleiro desafio',
    descricao: `Comandos e dicas de ${REI}, jogo grátis no navegador.`,
    capaTexto: `Cena do jogo ${REI}: reis de touca de dormir em um tabuleiro de madeira`,
  },
}

export interface Opcao { id: string; nome: string; explica?: string; ligada?: boolean; escondida?: boolean }
export interface Montagem {
  /** Fundo das telas, do carregamento e do palco do site. Escura: o texto por cima é branco e amarelo, e o teste mede o contraste. `barra` é a cor da barra do navegador, se for outra. */
  cor: string
  barra?: string
  /** Cabeçalho da página do jogo: o que vem depois do nome no título, a descrição para buscadores e a do link compartilhado. */
  titulo: string
  busca: string
  link: string
  linkTexto: string
  /** Imagem de link: o nome em duas linhas, a frase e o fundo, se for outro. */
  capa: { nome: string; frase: string; cor?: string }
  /** Quatro dicas do carregamento. Repetem o que tutoriais.json ensina: mudou a regra lá, confira aqui. */
  dicas: string[]
  /** Ver ferramentas/montar/telas.mjs. `ids`: o começo do nome do título e do texto. `fim`: o resultado tem tela própria. */
  telas: {
    texto: string; ids?: string; fim?: boolean; ranking?: boolean; numeros?: string[]
    pe: string; recomecar: string; encerrar: string; certeza?: string; aviso?: string; opcoes?: Opcao[]
  }
}
export const MONTAGEM: Record<Jogo, Montagem> = {
  'defenda-o-fogo': {
    cor: '#0a0c14', barra: '#020308',
    titulo: 'torres contra monstros',
    busca: `${FOGO} é um jogo grátis de defesa de torre em 3D, direto no navegador. Construa torres, segure as ondas de monstros e não deixe o fogo apagar.`,
    link: 'Construa torres e segure as ondas de monstros. Grátis, no celular ou no computador.',
    linkTexto: 'Monstro de ossos atacando a torre do fogo',
    capa: { nome: 'Defenda<br>o Fogo', frase: 'Construa torres e passe a onda dos amigos', cor: '#1c0b28' },
    dicas: ['O Canhão pega grupos, mas não acerta quem voa. Os Arqueiros acertam.', 'Chamar a próxima onda antes da hora dá um bônus de ouro.', 'Cada torre sobe até o nível três.', 'Vender uma torre devolve 60% do que você gastou nela.'],
    telas: {
      texto: 'Construa torres, segure as ondas de monstros e não deixe o fogo apagar.', ids: 'tela', ranking: true,
      pe: '<p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida', certeza: 'Encerrar esta partida? A onda em que você está fica guardada.', aviso: 'Se você sair, esta partida termina.',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'claroes', nome: 'Clarões mais fracos' }, { id: 'vibra', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'drift-na-serra': {
    cor: '#2b0f3a',
    titulo: 'corrida na terra',
    busca: `${SERRA} é um jogo grátis de corrida na terra, direto no navegador. Dê uma volta na serra, derrape nas curvas e passe a pontuação dos amigos.`,
    link: 'Dê uma volta na serra e derrape o máximo que puder. Grátis, no celular ou no computador.',
    linkTexto: 'Carro verde levantando poeira em uma estrada de terra na serra',
    capa: { nome: 'Drift<br>na Serra', frase: 'Derrape nas curvas e passe a pontuação dos amigos' },
    dicas: ['Quanto mais o carro anda de lado, mais pontos você faz.', 'Emende as curvas: os pontos chegam a valer o triplo.', 'Vire para o outro lado no meio da derrapagem, para o carro não rodar.', 'A sequência acaba se você bater ou ficar 2 segundos sem derrapar.'],
    telas: {
      texto: 'Uma volta na serra. Quanto mais você derrapa, mais pontos faz.', numeros: ['Tempo', 'Derrapou', 'Medalha'],
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar a volta', encerrar: 'Encerrar corrida',
      opcoes: [{ id: 'ajuda', nome: 'Ajuda na direção', explica: 'Freia antes das curvas e segura o carro', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'drift-no-lago': {
    cor: '#0d2127', barra: '#12222a',
    titulo: 'derrape ao pé da montanha',
    busca: `${LAGO} é um jogo grátis de derrapagem para computador, direto no navegador. Dê uma volta entre o lago e a montanha e passe a pontuação dos amigos.`,
    link: 'Dê uma volta entre o lago e a montanha e derrape o máximo que puder. Grátis, no computador.',
    linkTexto: 'Carro azul em uma estrada ao pé da montanha',
    capa: { nome: 'Drift<br>no Lago', frase: 'Derrape ao pé da montanha e passe a pontuação dos amigos', cor: '#071c26' },
    dicas: ['Solte o acelerador antes das curvas fechadas.', 'O relógio só começa quando o carro anda.', 'Trocar de lado sem parar de derrapar vale até o triplo.', 'Vire para o outro lado no meio da derrapagem, para o carro não rodar.'],
    telas: {
      texto: 'Uma volta de 3,56 km em torno do lago. Quanto mais você derrapa, mais pontos faz.', ids: 'inicio', fim: true, numeros: ['Tempo', 'Derrapou', 'Medalha'],
      pe: '<p id="peso">Clique na estrada para mudar a largada.</p>',
      recomecar: 'Recomeçar a volta', encerrar: 'Encerrar corrida',
    },
  },
  'resgate-no-temporal': {
    cor: '#06263d',
    titulo: 'salve os pescadores',
    busca: `${TEMPORAL} é um jogo grátis de resgate no mar. Ache os pescadores pelo sinalizador e leve todos ao farol antes do tempo acabar.`,
    link: 'Ache os pescadores e leve todos ao farol antes do tempo acabar. Grátis, no celular ou no computador.',
    linkTexto: 'Barco de pesca em um temporal, com um farol ao fundo',
    capa: { nome: 'Resgate no<br>Temporal', frase: 'Salve os pescadores e passe a marca dos amigos' },
    dicas: ['Passe perto do bote: as pessoas sobem sozinhas.', 'O resgate só conta quando todos chegam ao farol.', 'Levar mais gente de uma vez dá segundos extras.', 'Placa com borda branca: corra, porque outro barco vai buscar.'],
    telas: {
      texto: 'Ache os pescadores pelo sinalizador e leve todos ao farol antes do tempo acabar.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'raios', nome: 'Relâmpagos', ligada: true }, { id: 'suave', nome: 'Mar mais calmo', explica: 'Vale a partir da próxima partida' }],
    },
  },
  'desenhe-e-corra': {
    cor: '#1d3a5c',
    titulo: 'desenhe a pista e corra nela',
    busca: `${DESENHE} é um jogo grátis de corrida, direto no navegador. Desenhe a sua pista no papel e corra nela contra sete rivais.`,
    link: 'Desenhe uma pista no papel e corra nela em 3D. Grátis, no celular ou no computador.',
    linkTexto: 'Carros de corrida em uma pista desenhada à mão',
    capa: { nome: 'Desenhe<br>e Corra', frase: 'Desenhe a pista e passe a marca dos amigos' },
    dicas: ['Freie antes da curva e acelere na saída.', 'Ande colado no carro da frente para pegar o vácuo na reta.', 'Curvas abertas deixam a pista mais rápida.', 'Cruzar o próprio traço cria uma ponte.', 'Deixe a ajuda para dirigir ligada até conhecer a pista.'],
    telas: {
      texto: 'Desenhe uma volta no papel e corra nela contra sete rivais.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar a corrida', encerrar: 'Encerrar corrida',
    },
  },
  'samurai-saltador': {
    cor: '#12404a',
    titulo: 'pule de bambu em bambu',
    busca: `${SAMURAI} é um jogo grátis de pulo e precisão, direto no navegador. Salte de bambu em bambu, corte cercas e lanternas e toque o sino do templo.`,
    link: 'Salte de bambu em bambu até o sino do templo. Grátis, no celular ou no computador.',
    linkTexto: 'Um samurai em um pula-pula salta entre bambus altos sobre um lago',
    capa: { nome: 'Samurai<br>Saltador', frase: 'Pule de bambu em bambu até o sino do templo' },
    dicas: ['Olhe a sombra redonda: ela mostra em que bambu você vai cair.', 'Solte a direção no ar para não passar do bambu.', 'As bandeiras marcam os pontos de retorno.', 'Bambu seco quebra: não pare em cima dele.'],
    telas: {
      texto: 'Salte de bambu em bambu até o sino do templo. Caiu na água? Você volta ao último ponto de retorno.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'balanco', nome: 'Câmera que balança', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'voo-na-costa': {
    cor: '#0f3d56',
    titulo: 'pilote um avião por dentro dos aros',
    busca: `${VOO} é um jogo grátis de avião, direto no navegador. Passe por dentro dos aros sobre o mar, a serra e as ilhas.`,
    link: 'Pilote um avião por dentro dos aros, sobre o mar e a serra. Grátis, no celular ou no computador.',
    linkTexto: 'Um avião vermelho a caminho de um aro dourado, sobre o mar',
    capa: { nome: 'Voo na<br>Costa', frase: 'Passe pelos aros e bata a marca dos amigos' },
    dicas: ['Solte os comandos e o avião se nivela sozinho.', 'Passar bem no centro do aro vale mais 50 pontos.', 'Perdeu um aro? Siga para o próximo, sem voltar.', 'Acelere nas retas e alivie antes das curvas.'],
    telas: {
      texto: 'Passe por dentro dos aros, sobre o mar e a serra. Quanto mais rápido, mais pontos.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar voo',
      opcoes: [
        { id: 'balanco', nome: 'Câmera que inclina', ligada: true },
        { id: 'longe', nome: 'Câmera mais longe' },
        { id: 'inverter', nome: 'Inverter subir e descer' },
        { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true },
      ],
    },
  },
  'axolote-na-tinta': {
    cor: '#331a5e',
    titulo: 'corra por 14 mundos de tinta',
    busca: `${AXOLOTE} é um jogo grátis de corrida sem fim, direto no navegador. Desvie, pule e atire tinta por 14 mundos coloridos.`,
    link: 'Desvie, pule e atire tinta por 14 mundos coloridos. Grátis, no celular ou no computador.',
    linkTexto: 'Um axolote correndo por uma pista de tinta colorida',
    capa: { nome: 'Axolote<br>na Tinta', frase: 'Corra mais longe que os seus amigos' },
    dicas: ['Os cristais mostram o caminho livre.', 'O escudo dourado segura a tinta: desvie dele.', 'Antes de a mão bater, vá para a ponta livre.', 'A tinta leva um segundo e meio para recarregar.', 'Dá para pular por cima do bicho que quica.'],
    telas: {
      texto: 'Corra por mundos de tinta fresca. Desvie, pule e pinte os bichos do caminho.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'balanco', nome: 'Câmera que balança', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'bike-na-ladeira': {
    cor: '#7a2231',
    titulo: 'desça a ladeira de bicicleta',
    busca: `${BIKE} é um jogo grátis de descida de bicicleta, direto no navegador. Junte estrelas, salte e chegue logo à praça.`,
    link: 'Desça a ladeira, junte estrelas e faça manobras. Grátis, no celular ou no computador.',
    linkTexto: 'Uma bicicleta descendo uma ladeira entre casas coloridas',
    capa: { nome: 'Bike na<br>Ladeira', frase: 'Junte estrelas até a praça e passe a marca dos amigos' },
    dicas: ['As estrelas ficam nos lados da rua. Quem só segue pelo meio perde quase todas.', 'Peça a manobra um pouco antes do salto: ela sai no ar.', 'As setas pintadas no chão ficam vermelhas quando é hora de frear.', 'Raspar na parede só atrasa. Bater de frente derruba.'],
    telas: {
      texto: 'Junte as estrelas, faça manobras nos saltos e chegue logo à praça.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'balanco', nome: 'Câmera que balança', ligada: true }],
    },
  },
  'rasante-na-montanha': {
    cor: '#1f4a34',
    titulo: 'voe rente ao chão',
    busca: `${RASANTE} é um jogo grátis de voo, direto no navegador. Desça a montanha com uma roupa de asas, passe rente ao chão e voe por dentro dos aros.`,
    link: 'Desça a montanha voando rente ao chão e por dentro dos aros. Grátis, no celular ou no computador.',
    linkTexto: 'Uma pessoa com roupa de asas voando rente à montanha',
    capa: { nome: 'Rasante<br>na Montanha', frase: 'Voe rente ao chão e passe a marca dos amigos' },
    dicas: ['Abaixo de 8 metros já vale ponto. Abaixo de 4, vale o dobro.', 'Os aros ficam perto do chão: mire o próximo assim que passar por um.', 'Dê o giro quando estiver um pouco mais alto: ele faz você descer.', 'Suba antes de uma lombada, e não em cima dela.'],
    telas: {
      texto: 'Desça a montanha voando. Quanto mais perto do chão, mais pontos.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'balanco', nome: 'Câmera que balança', ligada: true }, { id: 'inverter', nome: 'Inverter subir e descer', ligada: false }],
    },
  },
  'manobras-na-neve': {
    cor: '#1f4a34',
    titulo: 'desça de snowboard e faça manobras',
    busca: `${NEVE} é um jogo grátis de snowboard, direto no navegador. Desça a montanha, estoure balões e faça giros e mortais.`,
    link: 'Desça de snowboard, estoure balões e faça manobras. Grátis, no celular ou no computador.',
    linkTexto: 'Uma pessoa de snowboard saltando sobre a neve, perto de balões coloridos',
    capa: { nome: NEVE, frase: 'Faça manobras e passe a marca dos amigos' },
    dicas: ['Segure o botão antes do salto e solte na beirada: você voa mais alto.', 'No ar, segure o botão para girar. A manobra termina sozinha.', 'Para dar um mortal, segure para cima ou para baixo junto com o botão.', 'Os balões vêm de cinco em cinco: mire no primeiro e siga a fileira.'],
    telas: {
      texto: 'Desça a montanha, estoure os balões e faça manobras nos saltos.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'balanco', nome: 'Câmera que balança', ligada: true }],
    },
  },
  'kart-dos-bichos': {
    cor: '#12314a',
    titulo: 'corra com os bichos',
    busca: `${KART} é um jogo grátis de corrida, direto no navegador. Escolha um bicho, derrape nas curvas e passe sete rivais.`,
    link: 'Escolha um bicho e passe sete rivais na pista da praia. Grátis, no celular ou no computador.',
    linkTexto: 'Bichos brasileiros disputando uma curva de kart na praia',
    capa: { nome: 'Kart dos<br>Bichos', frase: 'Passe sete rivais em duas voltas' },
    dicas: ['Segure a derrapagem até a faísca mudar de cor: o turbo fica maior.', 'Quem está atrás ganha objetos melhores.', 'O caldo de cana corta caminho pela grama.', 'Acelere no número 1 da contagem para largar com turbo.', 'Passe por cima das setas da pista para ganhar velocidade.'],
    telas: {
      texto: 'Escolha um bicho, derrape nas curvas e passe os sete rivais.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar corrida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'balanco', nome: 'Balanço da câmera', ligada: true }],
    },
  },
  'rali-na-chuva': {
    cor: '#16262b',
    titulo: 'dirija na estrada molhada',
    busca: `${RALI} é um jogo grátis de corrida, direto no navegador. Ouça o copiloto, freie antes da curva e chegue no melhor tempo.`,
    link: 'Dirija um carro de rali na chuva, com o copiloto avisando as curvas. Grátis, no celular ou no computador.',
    linkTexto: 'O painel de um carro de rali em uma estrada molhada no meio da mata',
    capa: { nome: 'Rali na<br>Chuva', frase: 'Ouça o copiloto e acerte as curvas' },
    dicas: ['Freie antes da curva, não no meio dela.', 'A seta vermelha avisa uma curva fechada bem perto.', 'O freio de mão ajuda a girar o carro nas curvas muito fechadas.', 'Fora da estrada, o carro escorrega mais.', 'Sem a ajuda nas curvas, dá para entrar mais rápido.'],
    telas: {
      texto: 'Ouça o copiloto, freie antes das curvas e chegue no melhor tempo.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar corrida',
      opcoes: [{ id: 'ajuda', nome: 'Ajuda nas curvas', ligada: true }, { id: 'voz', nome: 'Voz do copiloto', ligada: true }, { id: 'balanco', nome: 'Balanço da câmera', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'robos-no-subsolo': {
    cor: '#0d3a34',
    titulo: 'tiro contra robôs em nove andares',
    busca: `${ROBOS} é um jogo grátis de tiro visto de cima, direto no navegador. Desça nove andares, enfrente robôs e derrote a Matriarca.`,
    link: 'Desça nove andares de robôs e derrote a Matriarca. Grátis, no celular ou no computador.',
    linkTexto: 'A agente Rin cercada por robôs em um subsolo',
    capa: { nome: ROBOS, frase: 'Desça mais fundo que os seus amigos' },
    dicas: ['Rolar deixa você passar por dentro dos tiros.', 'A água conduz o Raio: acerte um robô na água e todos sentem.', 'Destrua um robô logo depois do outro para multiplicar os pontos.', 'Atire nos barris quando os robôs estiverem perto.', 'A Descarga cheia limpa os tiros da tela.'],
    telas: {
      texto: 'Desça os nove andares, destrua os robôs e derrote a Matriarca.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'mira', nome: 'Ajuda na mira', ligada: true, escondida: true }, { id: 'mira-mouse', nome: 'Mira automática', explica: 'Para quem joga no touchpad do notebook', escondida: true }, { id: 'tremor', nome: 'Tremor', ligada: true }],
    },
  },
  'do-lago-ao-farol': {
    cor: '#0f1c24', titulo: 'corrida na estrada da serra',
    busca: `${FAROL} é um jogo grátis de corrida em 3D, direto no navegador. Cruze a serra contra cinco rivais, com chuva, túneis e pontes.`,
    link: 'Corra do lago até o farol contra cinco rivais. Grátis, no celular ou no computador.', linkTexto: 'Um carro esportivo em uma estrada de serra à beira de um lago',
    capa: { nome: FAROL, frase: 'Cruze a serra e deixe os rivais para trás' },
    dicas: ['Freie antes da curva e acelere na saída.', 'Rival na frente? Troque de lado antes de encostar.', 'No molhado, o carro demora mais para parar.', 'Terminar sem bater vale 1.000 pontos.'],
    telas: {
      texto: 'Corra pela serra, passe os rivais e chegue sem bater.', pe: '<ul id="soma" hidden></ul><p id="dica"></p><p id="tela-tempo" hidden></p>', recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'manual', nome: 'Marcha manual', ligada: false }, { id: 'fortes', nome: 'Rivais fortes na próxima', ligada: false }, { id: 'balanco', nome: 'Desfoque da velocidade', ligada: true }],
    },
  },
  'saltos-no-canion': {
    cor: '#3a1a12',
    titulo: 'manobras de bicicleta',
    busca: `${CANION} é um jogo grátis de bicicleta em 3D, direto no navegador. Desça o cânion, salte os vãos e acerte as manobras.`,
    link: 'Desça o cânion de bicicleta e acerte as manobras. Grátis, no celular ou no computador.',
    linkTexto: 'Um ciclista no ar, com as pedras vermelhas do cânion ao fundo',
    capa: { nome: CANION, frase: 'Salte os vãos e impressione os juízes' },
    dicas: ['Solte a manobra antes de tocar no chão.', 'Segure o embalo e solte na ponta da rampa.', 'Vãos grandes pedem a velocidade certa.', 'Misture manobras: repetir vale menos.'],
    telas: {
      texto: 'Desça o cânion, salte os vãos e acerte manobras no ar.',
      pe: '<ul id="soma" hidden></ul><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'guia', nome: 'Piloto guia na frente', ligada: false }, { id: 'setas', nome: 'Setas e velocidade certa', ligada: true }, { id: 'balanco', nome: 'Câmera balança', ligada: true }],
    },
  },
  'duelo-de-dragoes': {
    cor: '#241a2e', titulo: 'combate de dragões',
    busca: `${DUELO} é um jogo grátis de combate de dragões em 3D, direto no navegador. Voe em volta do castelo e derrube os rivais.`,
    link: 'Monte em um dragão e domine o céu. Grátis, no celular ou no computador.',
    linkTexto: 'Um dragão soltando fogo perto de um castelo gigante',
    capa: { nome: DUELO, frase: 'Monte em um dragão e domine o céu' },
    dicas: ['Atire na marca dourada, na frente do rival.', 'Girar tira o tiro teleguiado da sua cola.', 'As ilhas do céu curam quem passa pela luz.', 'Dentro da nuvem, ninguém vê você.'],
    telas: {
      texto: 'Derrube os outros dragões antes que o tempo acabe.',
      pe: '<ul id="soma" hidden></ul><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'inverte', nome: 'Inverter mira na vertical', ligada: false }, { id: 'balanco', nome: 'Câmera treme', ligada: true }],
    },
  },
  'vida-na-ilha': {
    cor: '#143c55',
    titulo: 'pesque, plante e decore a sua ilha',
    busca: `${ILHA} é um jogo grátis de ilha, direto no navegador. Pesque, cace insetos, plante, decore a casa e faça amizade com os vizinhos.`,
    link: 'Pesque, plante e decore uma ilha só sua. Grátis, no celular ou no computador.',
    linkTexto: 'Uma vila com casas coloridas em uma ilha',
    capa: { nome: 'Vida<br>na Ilha', frase: 'Cuide da sua ilha e vença a gincana dos amigos' },
    dicas: ['Rachaduras em forma de estrela no chão escondem fósseis.', 'Chegue devagar perto dos insetos: correr assusta.', 'Na pesca, espere a boia afundar antes de puxar.', 'Sua ilha fica salva sozinha neste aparelho.'],
    telas: {
      texto: 'Pesque, cace insetos, plante e decore uma ilha só sua.', fim: true, ids: 'inicio',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }],
    },
  },
  'pesca-em-alto-mar': {
    cor: '#0d3550',
    titulo: 'pesque em uma ilha tropical',
    busca: `${PESCA} é um jogo grátis de pescaria em 3D, direto no navegador do computador. Pesque 18 espécies, venda na banca e equipe o seu barco.`,
    link: 'Lance a linha, fisgue na hora certa e equipe o barco. Grátis, no computador.',
    linkTexto: 'Um píer de madeira, um barco e o mar ao entardecer',
    capa: { nome: PESCA, frase: 'Fisgue na hora certa e passe a marca dos amigos' },
    dicas: ['Boia mexendo é só beliscada. Espere ela afundar.', 'A agulha no vermelho arrebenta a linha: solte e deixe o peixe correr.', 'Cada lugar tem os seus peixes: píer, recife e mar fundo.', 'O camurupim gosta da noite.'],
    telas: {
      texto: 'Pesque no píer, no recife e em alto-mar.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar pescaria', fim: true, ids: 'inicio',
      opcoes: [{ id: 'dia-passa', nome: 'O dia passa', ligada: true }, { id: 'mouse-leve', nome: 'Câmera mais lenta', ligada: false }],
    },
  },
  'moto-a-mil': {
    cor: '#16202c',
    titulo: 'corrida de moto em uma ilha',
    busca: `${MOTO} é um jogo grátis de corrida de moto em 3D, direto no navegador. Cruze vilas e serra a mais de 250 km/h contra três rivais.`,
    link: 'Corra de moto a mais de 250 km/h, vendo tudo de dentro do capacete. Grátis, no celular ou no computador.',
    linkTexto: 'O painel de uma moto em uma estrada estreita, com um rival na frente',
    capa: { nome: MOTO, frase: 'Passe os rivais e chegue sem cair' },
    dicas: ['Freie antes da curva, com a moto em pé.', 'Olhe a seta: ela mostra a curva e a velocidade certa.', 'Atrás de um rival, a moto corre mais.', 'Chegar sem cair vale 1.000 pontos.'],
    telas: {
      texto: 'Cruze vilas e serra de moto, passe os rivais e chegue sem cair.',
      pe: '<ul id="soma" hidden></ul><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'dicas', nome: 'Curva e freio na tela', ligada: true }, { id: 'mapa', nome: 'Mapa', ligada: true }],
    },
  },
'monstro-guloso': {
    cor: '#0b4a78',
    titulo: 'coma a cidade em 45 segundos',
    busca: `${MONSTRO} é um jogo grátis de ação em 3D, direto no navegador. Coma a cidade em 45 segundos, cresça e pegue o hambúrguer que foge.`,
    link: 'Coma a cidade em 45 segundos e pegue o hambúrguer que foge. Grátis, no celular ou no computador.',
    linkTexto: 'Um monstro cor-de-rosa devorando uma cidade à beira-mar',
    capa: { nome: MONSTRO, frase: 'Comece nos lanches e devore a cidade inteira', cor: '#27b9ff' },
    dicas: ['Toque onde quiser ir, ou use WASD e setas. Espaço é o impulso.', 'O impulso atravessa a rua e volta em pouco mais de 2 segundos.', 'Coma só o que é do seu tamanho: a barra mostra o que vem depois.', 'A sequência multiplica os pontos até 5 vezes: não pare de mastigar.'],
    telas: {
      texto: 'Coma a cidade em 45 segundos e cresça até pegar o hambúrguer.',
      pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música no menu', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'sinuca-do-caramelo': {
    cor: '#12382a',
    titulo: 'sinuca grátis no navegador',
    busca: `${SINUCA} é um jogo grátis de sinuca, direto no navegador. Jogue contra o computador ou com um amigo no mesmo aparelho.`,
    link: 'Sinuca de bola 8 contra o computador ou um amigo. Grátis, no celular ou no computador.',
    linkTexto: 'Um taco mira a bola branca em uma mesa de sinuca verde',
    capa: { nome: SINUCA, frase: 'Encaçape tudo e ganhe na bola 8' },
    dicas: ['O círculo branco mostra onde a bola branca vai bater.', 'Força demais espalha tudo. Quase sempre, menos é melhor.', 'Bater embaixo da branca faz ela voltar.', 'A bola 8 só pode cair depois das suas sete.'],
    telas: {
      texto: 'Mire, puxe o taco e encaçape as suas bolas antes da 8.',
      pe: '<div id="escolha" role="group" aria-label="Contra quem"><b>Contra quem?</b><button type="button" data-nivel="barfly">Novato</button><button type="button" data-nivel="regular">Veterano</button><button type="button" data-nivel="shark">Craque</button><button type="button" data-nivel="dois">Amigo ao lado</button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'guia', nome: 'Guia de mira longa', ligada: true }, { id: 'azul', nome: 'Pano azul', ligada: false }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'basquete-no-terraco': {
    cor: '#4a2145',
    titulo: 'basquete grátis no navegador',
    busca: `${BASQUETE} é um jogo grátis de basquete, direto no navegador. Arremesse ao pôr do sol e faça o máximo de cestas em um minuto.`,
    link: 'Faça o máximo de cestas em um minuto, no alto de um prédio. Grátis, no celular ou no computador.',
    linkTexto: 'Uma bola de basquete voa para a cesta em uma quadra no alto de um prédio, ao pôr do sol',
    capa: { nome: BASQUETE, frase: 'Um minuto para passar os amigos' },
    dicas: ['O tempo só começa a contar no primeiro arremesso.', 'Cesta de tabela vale mais que cesta limpa.', 'Da terceira cesta seguida em diante, cada uma vale um ponto a mais.', 'Nos últimos 20 segundos o vento aumenta, e toda cesta vale um ponto a mais.'],
    telas: {
      texto: 'Arremesse do alto do prédio e faça o máximo de cestas em um minuto.',
      pe: '<p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'camera', nome: 'Câmera acompanha a bola', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'golfe-das-capivaras': {
    cor: '#17402c',
    titulo: 'golfe grátis no navegador',
    busca: `${GOLFE} é um jogo grátis de golfe em 3D, direto no navegador. Três buracos, sete paisagens, vento e capivaras na grama.`,
    link: 'Três buracos de golfe em 3D, com vento e capivaras na grama. Grátis, no celular ou no computador.',
    linkTexto: 'Uma capivara na grama ao lado da bandeira amarela, em um campo de golfe com árvores',
    capa: { nome: GOLFE, frase: 'Três buracos para passar os amigos' },
    dicas: ['A bandeirinha na barra mostra a força até o buraco, sem contar o vento.', 'Vento de lado: mire um pouco para o outro.', 'O botão do olho mostra o buraco de cima.', 'Na areia e na grama alta a bola vai mais curta.', 'Segure a tela enquanto a bola voa para ela chegar mais depressa.'],
    telas: {
      texto: 'Leve a bola até o buraco em poucas tacadas. São três buracos, e as capivaras estão olhando.',
      pe: '<p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'passeio', nome: 'Voo sobre o buraco', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'trinca-do-toto': {
    cor: '#1f6b2e',
    titulo: 'jogo de juntar três grátis',
    busca: `${TRINCA} é um jogo grátis de juntar três peças iguais, direto no navegador. São 1.036 fases, no celular ou no computador, sem baixar nada.`,
    link: 'Junte três iguais e solte o Totó. São 1.036 fases, grátis, no celular ou no computador.',
    linkTexto: 'Um cachorro preto ao lado de um tabuleiro de peças coloridas',
    capa: { nome: TRINCA, frase: 'Junte três e solte o Totó' },
    dicas: ['Quatro em linha viram uma disparada, que limpa a fileira toda.', 'Em L ou em T nasce o Latidão, que derruba tudo em volta.', 'Junte embaixo: as peças que caem podem formar outra trinca.', 'O medidor cheio solta três corridas e não gasta jogada.', 'Troque dois poderes de lugar para um estrago bem maior.'],
    telas: {
      texto: 'Junte três iguais e deixe o Totó cuidar do resto.',
      pe: '<div id="escolha" role="group" aria-label="Como jogar"><button type="button" data-modo="fases">Fases</button><button type="button" data-modo="rapida">Partida rápida</button><button type="button" id="ver-fases"></button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'pula-pula-nas-nuvens': {
    cor: '#1b4f8f',
    titulo: 'corrida de obstáculos com monstrinhos',
    busca: `${PULA} é um jogo grátis de corrida de obstáculos, direto no navegador. Pule entre plataformas nas nuvens e chegue antes dos outros monstrinhos.`,
    link: 'Corra, pule e dê piruetas nas nuvens. Grátis, no celular ou no computador.',
    linkTexto: 'Monstrinhos coloridos pulando entre plataformas',
    capa: { nome: PULA, frase: 'Chegue antes da turma e passe a marca dos amigos' },
    dicas: ['Aperte pulo de novo assim que pousar: o segundo é mais alto, e o terceiro tem pirueta.', 'Pisos amarelos dão um embalo.', 'Caiu? Você volta para a última bandeira.', 'Nem todo buraco pede pirueta: pulo alto demais pode passar do outro lado.'],
    telas: {
      texto: 'Corra entre as nuvens e chegue antes dos outros monstrinhos.',
      pe: '<div id="escolha"><button type="button" id="trocar-bicho">Jujuba</button><button type="button" id="trocar-pista">Pista: Sorvete</button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      // Chave de liga e desliga na pausa. O `id` precisa de codigo em src/jogo.ts.
      opcoes: [{ id: 'musica', nome: 'Música', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'skate-no-expediente': {
    cor: '#153a2b',
    titulo: 'skate no banheiro, na mesa e na cozinha',
    busca: `${SKATE} é um jogo grátis de skate em 3D, direto no navegador. Faça manobras em um banheiro, uma mesa e uma cozinha gigantes.`,
    link: 'Falte à reunião e ande de skate na pia do banheiro. Grátis, no celular ou no computador.',
    linkTexto: 'Um homem de gravata andando de skate na pia',
    capa: { nome: SKATE, frase: 'Falte à reunião e mande manobras' },
    dicas: ['Puxe o comando para baixo antes de soltar para cima: o pulo sai mais alto.', 'Manobras seguidas, sem parar, valem mais.', 'Cada compromisso da agenda vale 1.000 pontos.', 'Entre rápido na pia para voar pela borda.'],
    telas: {
      texto: 'Dois minutos para faltar às reuniões: faça manobras e cumpra a agenda do cômodo.',
      pe: '<div id="escolha"><button type="button" id="trocar-sala">Banheiro · Segunda</button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'agenda-fixa', nome: 'Agenda na tela', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'pedra-no-rio': {
    cor: '#153a2b',
    titulo: 'faça a pedra quicar no rio',
    busca: `${PEDRA} é um jogo grátis de atirar pedras na água, direto no navegador. Acerte o ângulo e a força e conte os quiques.`,
    link: 'Faça a pedra quicar no rio. Grátis, no celular ou no computador.',
    linkTexto: 'Uma pedra quicando na água ao pôr do sol',
    capa: { nome: PEDRA, frase: 'Quantas vezes a sua pedra quica?' },
    dicas: ['Mire entre 15 e 25 graus.', 'Solte com a barra na faixa verde para o giro perfeito.', 'Segurar demais tira um pouco do giro.', 'Cada pedra voa de um jeito: teste as doze primeiras.'],
    telas: {
      texto: 'Faça a pedra quicar no rio. São cinco arremessos.',
      pe: '<div id="escolha"><button type="button" id="trocar-pedra">Trocar pedra</button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'pingue-pongue-relampago': {
    cor: '#0b1f3a',
    titulo: 'pingue-pongue em 3D contra o computador',
    busca: `${PINGUE} é um jogo grátis de tênis de mesa em 3D, direto no navegador. Dê efeito, corte e vença o computador em quatro níveis.`,
    link: 'Dê efeito, corte e vença o computador no pingue-pongue. Grátis, no celular ou no computador.',
    linkTexto: 'Uma mesa de pingue-pongue iluminada',
    capa: { nome: PINGUE, frase: 'Quantos pontos você faz em um set?' },
    dicas: ['Mova a raquete rápido na hora de rebater para a bola sair mais forte.', 'Suba a raquete para a bola cair mais cedo; desça para ela flutuar.', 'O anel azul na mesa mostra onde a bola vai quicar.', 'Adversário mais forte e bola mais rápida valem mais pontos.'],
    telas: {
      texto: 'Rebata, dê efeito e corte. Quem fizer 11 pontos vence.',
      pe: '<div id="escolha"><button type="button" id="op-nivel"></button><button type="button" id="op-velocidade"></button><button type="button" id="op-modo"></button><button type="button" id="op-camera"></button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
      opcoes: [{ id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'sapo-estagiario': {
    cor: '#2c342b',
    titulo: 'escalada em 3D em que um sapo usa só a língua',
    busca: `${SAPO} é um jogo grátis de escalada em 3D, direto no navegador. Suba 116 metros usando só a língua de um sapo estagiário.`,
    link: 'Um sapo, um paredão de 116 metros e uma língua. Grátis, no celular ou no computador.',
    linkTexto: 'Um sapo de gravata pendurado pela língua em um paredão',
    capa: { nome: SAPO, frase: 'Até onde a sua língua aguenta?' },
    dicas: ['Arraste para o lado antes de soltar para o sapo pegar embalo.', 'A língua cansa: não fique pendurado muito tempo.', 'No gelo ela escorrega bem mais cedo.', 'Não lamba os pombos. Ou lamba, e veja o que acontece.'],
    telas: {
      texto: 'Suba o paredão usando só a língua. Caiu, caiu.',
      pe: '<img id="cartao" alt="Cartão do seu resultado" hidden><button type="button" id="salvar" hidden>Salvar imagem</button><button type="button" id="op-modo"></button><p id="dica"></p><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Desistir',
      opcoes: [{ id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  'cata-certo': {
    cor: '#143730',
    titulo: 'jogo de coleta seletiva em 3D, separe o lixo na esteira',
    busca: `${CATA} é um jogo grátis de reciclagem em 3D, direto no navegador. Mande cada item da esteira para a caçamba certa.`,
    link: 'Uma esteira, cinco caçambas e a Lupe para ensinar. Grátis, no celular ou no computador.',
    linkTexto: 'Uma esteira de reciclagem com cinco caçambas coloridas',
    capa: { nome: CATA, frase: 'Você sabe onde jogar cada coisa?' },
    dicas: ['O item aceso é o próximo: toque na caçamba dele.', 'Errar não perde o item: ele volta e você tenta de novo.', 'Sacola e plástico fino enroscam a máquina: vão no Rejeito.', 'Sequências longas multiplicam os pontos.'],
    telas: {
      texto: 'Cada coisa na sua caçamba. A Lupe mostra o que é novo.',
      pe: '<button type="button" id="op-turnos">Escolher turno</button><button type="button" id="op-album">Álbum</button><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar o turno', encerrar: 'Encerrar o turno',
      opcoes: [],
    },
  },
  'xadrez-de-caderno': {
    cor: '#2b4a63',
    titulo: 'xadrez e xadrez chinês em 3D, com problemas do dia',
    busca: `${XADREZ} é um jogo grátis de xadrez e xadrez chinês, direto no navegador. Resolva problemas ou jogue contra o computador.`,
    link: 'Problemas de xadrez contra o relógio e partidas em uma folha de caderno. Grátis, no celular ou no computador.',
    linkTexto: 'Um tabuleiro de xadrez em folha de caderno com peças de bichos',
    capa: { nome: XADREZ, frase: 'Você acha o xeque-mate?' },
    dicas: ['Nos problemas, procure primeiro os xeques.', 'Antes de capturar, veja quem protege a peça.', 'No xadrez chinês, o canhão só captura pulando uma peça.', 'Errou a partida? Use Voltar jogada.'],
    telas: {
      texto: 'Problemas de xadrez contra o relógio, ou uma partida no seu caderno.',
      pe: '<div id="escolha"><div role="group" aria-label="Modo"><button type="button" data-modo="problemas">Problemas</button><button type="button" data-modo="chess">Xadrez</button><button type="button" data-modo="xiangqi">Chinês</button></div><div id="rivais" role="group" aria-label="Adversário"><button type="button" data-rival="novice">Iniciante</button><button type="button" data-rival="normal">Aprendiz</button><button type="button" data-rival="expert">Craque</button><button type="button" data-rival="master">Mestre</button><button type="button" data-rival="amigo">Amigo</button></div></div><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar a partida',
      opcoes: [],
    },
  },
  'rei-cansado': {
    cor: '#2d1b33',
    titulo: 'xadrez ao contrário em 3D, com desafios do dia',
    busca: `${REI} é um jogo grátis de xadrez ao contrário, direto no navegador: vence quem levar o xeque-mate.`,
    link: 'No xadrez ao contrário, vence quem levar o xeque-mate. Grátis, no celular ou no computador.',
    linkTexto: 'Um tabuleiro de xadrez de madeira com um rei de touca de dormir',
    capa: { nome: REI, frase: 'Você consegue perder de propósito?' },
    dicas: ['Procure primeiro os xeques que deixam o outro com uma só saída.', 'Feche a fuga do seu próprio rei.', 'Cuidado para não dar o mate: aí quem vence é ele.', 'Na partida, peça a mais costuma atrapalhar.'],
    telas: {
      texto: 'O rei quer se aposentar, e só sai com um xeque-mate. Faça o adversário dar o mate em você.',
      pe: '<div id="escolha"><div role="group" aria-label="Modo"><button type="button" data-modo="desafios">Desafios</button><button type="button" data-modo="partida">Partida</button></div><div id="rivais" role="group" aria-label="Adversário"><button type="button" data-rival="1">Aprendiz</button><button type="button" data-rival="2">Nobre</button><button type="button" data-rival="3">Conselheiro</button><button type="button" data-rival="amigo">Amigo</button></div></div><p id="tela-tempo" hidden></p>',
      recomecar: 'Recomeçar', encerrar: 'Encerrar a partida',
      opcoes: [],
    },
  },
}
