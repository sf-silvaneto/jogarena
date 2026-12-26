// O cadastro de cada jogo: nome, cor, textos e números, em um lugar só. O site, os jogos, o servidor, a montagem e os testes leem daqui.
// São três partes, para cada um levar só o que usa: REGRAS vai junto com os jogos, FICHAS é do site, e MONTAGEM só existe na hora de montar as páginas.
// Mudar um nome aqui não muda os avisos de public/licencas.txt, a documentação nem as imagens de link, que têm o nome desenhado.
export type Entrada = 'celular' | 'computador' | 'controle'
/** Quem falta não funciona. Use 'em-teste' enquanto ninguém jogou assim em um aparelho de verdade. */
export type Compatibilidade = Partial<Record<Entrada, 'sim' | 'em-teste'>>
export const categorias = ['Estratégia', 'Corrida', 'Aventura'] as const
export type Categoria = (typeof categorias)[number]

export interface Regra {
  nome: string
  /** A pasta do jogo: endereços, imagens, código e ficha. Mudou depois de publicado, desvie o endereço antigo em public/_redirects. */
  pasta: string
  onde: Compatibilidade
  /** O que a pontuação conta: um e vários. */
  unidade: [string, string]
  /** As metas do desafio do dia, que se revezam. `passo` faz cada jogo começar em uma diferente. */
  metas: [number, number, number, number]
  passo: number
  /** Nas corridas, o desafio larga cada dia de um ponto da pista. */
  largadaMuda?: boolean
  /** Até quanto um recorde faz sentido. */
  teto: number
}
/** Os nomes. Ficam soltos para a montagem deixar de fora dos jogos os textos que eles não usam. */
const FOGO = 'Defenda o Fogo', SERRA = 'Drift na Serra', LAGO = 'Drift no Lago', TEMPORAL = 'Resgate no Temporal'
const regras = {
  brasa: { nome: FOGO, pasta: 'defenda-o-fogo', onde: { celular: 'sim', computador: 'sim', controle: 'sim' }, unidade: ['onda', 'ondas'], metas: [5, 6, 7, 6], passo: 0, teto: 999 },
  poeira: { nome: SERRA, pasta: 'drift-na-serra', onde: { celular: 'sim', computador: 'sim', controle: 'sim' }, unidade: ['ponto', 'pontos'], metas: [3000, 4000, 5000, 6000], passo: 1, largadaMuda: true, teto: 999999 },
  cerejeira: { nome: LAGO, pasta: 'drift-no-lago', onde: { computador: 'sim', controle: 'sim' }, unidade: ['ponto', 'pontos'], metas: [2500, 3000, 3500, 4500], passo: 3, largadaMuda: true, teto: 999999 },
  'mar-bravo': { nome: TEMPORAL, pasta: 'resgate-no-temporal', onde: { celular: 'sim', computador: 'sim', controle: 'sim' }, unidade: ['pescador', 'pescadores'], metas: [4, 5, 6, 7], passo: 2, teto: 999 },
} satisfies Record<string, Regra>
export type Jogo = keyof typeof regras
export const REGRAS: Record<Jogo, Regra> = regras
/**
 * Na ordem em que aparecem no site. O id é só o código com que recordes, cartas e ranking estão guardados, nos aparelhos e no banco:
 * trocar apagaria o progresso de todo mundo. Por isso os quatro primeiros têm códigos de quando os jogos se chamavam de outro jeito.
 * O que a pessoa vê e as pastas usam `nome` e `pasta`. Jogo novo: id igual à pasta.
 */
export const IDS = Object.keys(regras) as Jogo[]

/** A arte de uma conquista leva a pasta do jogo no lugar do código. As que não são de um jogo ficam com o próprio id. */
export const arteDaConquista = (id: string, jogo?: Jogo) => `${jogo ? REGRAS[jogo].pasta + id.slice(id.indexOf('-')) : id}.svg`

export interface Ficha {
  categoria: Categoria
  /** Que tipo de jogo é, em duas a quatro palavras, para quem nunca ouviu o nome. */
  genero: string
  /** Duas frases: o que se faz e o que faz pontuar ou dá graça. Só sobre o jogo; aparelho e peso ficam na página dele. */
  resumo: string
  /** Quanto baixa na primeira visita, em MB. O teste compara com os arquivos montados. */
  peso: number
  /** O que aparece no jogo, para os pais decidirem. Uma ou duas frases. */
  paraPais: string
  /** Luz, movimento e som, em uma frase curta: aparece junto do botão Jogar, para quem é sensível a isso. */
  sentidos: string
  /** Página do jogo no portal: o que os buscadores mostram e o que há na imagem do link. */
  descricao: string
  capaTexto: string
}
export const FICHAS: Record<Jogo, Ficha> = {
  brasa: {
    categoria: 'Estratégia', genero: 'Defesa de torre', peso: 0.5,
    resumo: 'Construa torres e não deixe os monstros apagarem o fogo. O desafio traz um mapa novo todo dia.',
    paraPais: 'Tem monstros e combate de fantasia, sem sangue. Os clarões podem ser suavizados no menu de pausa.',
    sentidos: 'Tem clarões, câmera que treme e som.',
    descricao: `Comandos, torres e terras de ${FOGO}, jogo grátis de defesa de torre em 3D no navegador.`,
    capaTexto: `Cena do jogo ${FOGO}: torres acesas ao longo de uma estrada de pedra, à noite`,
  },
  poeira: {
    categoria: 'Corrida', genero: 'Derrapagem na terra', peso: 0.2,
    resumo: 'Derrape pela estrada de terra da serra, entre ipês em flor. Quanto mais o carro anda de lado, mais pontos.',
    paraPais: 'É uma corrida de carro sozinho, sem outras pessoas na pista. Derrapar é só no jogo: na rua, é perigoso e proibido.',
    sentidos: 'Tem velocidade, câmera que balança e som.',
    descricao: `Comandos e dicas de ${SERRA}, jogo grátis de corrida na terra em 3D no navegador.`,
    capaTexto: `Cena do jogo ${SERRA}: um carro verde derrapa em uma estrada de terra vermelha`,
  },
  cerejeira: {
    categoria: 'Corrida', genero: 'Derrapagem à beira do lago', peso: 60,
    resumo: 'Derrape entre o lago, a mata e uma vila com cerejeiras. O carro roda fácil, e quem segura a curva pontua mais.',
    paraPais: 'É uma corrida de carro sozinho, sem outras pessoas na pista. Derrapar é só no jogo: na rua, é perigoso e proibido.',
    sentidos: 'Tem velocidade, câmera que inclina e som.',
    descricao: `Comandos e requisitos de ${LAGO}, jogo grátis de derrapagem em 3D para computador.`,
    capaTexto: `Cena do jogo ${LAGO}: um carro azul derrapa na terra, com um lago e uma montanha nevada ao fundo`,
  },
  'mar-bravo': {
    categoria: 'Aventura', genero: 'Resgate no mar', peso: 0.2,
    resumo: 'Enfrente o temporal, ache os pescadores e leve todos ao farol. Encher o barco dá mais tempo para resgatar.',
    paraPais: 'É um salvamento no mar, e ninguém se fere. Os relâmpagos são fracos e podem ser desligados no menu de pausa.',
    sentidos: 'Tem relâmpagos fracos, balanço do mar e som.',
    descricao: `Comandos e dicas de ${TEMPORAL}, jogo grátis de resgate no mar em 3D no navegador.`,
    capaTexto: `Cena do jogo ${TEMPORAL}: um barco azul e vermelho em um temporal, com um farol ao fundo`,
  },
}

export interface Opcao { id: string; nome: string; explica?: string; ligada?: boolean; escondida?: boolean }
export interface Montagem {
  /** Fundo das telas, do carregamento e do palco do site. `barra` é a cor da barra do navegador, se for outra. */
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
  /** Ver ferramentas/telas.mjs. `ids`: o começo do nome do título e do texto. `fim`: o resultado tem tela própria. */
  telas: {
    texto: string; ids?: string; fim?: boolean; ranking?: boolean; numeros?: string[]
    pe: string; recomecar: string; encerrar: string; certeza?: string; aviso?: string; opcoes?: Opcao[]
  }
}
export const MONTAGEM: Record<Jogo, Montagem> = {
  brasa: {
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
      opcoes: [{ id: 'claroes', nome: 'Clarões mais fracos' }, { id: 'vibra', nome: 'Vibração', ligada: true, escondida: true }],
    },
  },
  poeira: {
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
      opcoes: [{ id: 'ajuda', nome: 'Ajuda na direção', explica: 'Freia antes das curvas e segura o carro', ligada: true }],
    },
  },
  cerejeira: {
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
  'mar-bravo': {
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
}
