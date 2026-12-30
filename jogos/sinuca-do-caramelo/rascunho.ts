// O que vai para o cadastro da Jogarena quando o jogo ficar pronto. Enquanto isso, o jogo le daqui e nao aparece no site.
// Troque tudo o que fala de jabuticaba: sao os textos do jogo de exemplo. As regras de cada campo estao em docs/guias/padrao-dos-jogos.md.
// Na fase 5: `regra`, `ficha` e `montagem` vao para jogos/cadastro.ts, `tutorial` vai para jogos/tutoriais.json, `plano` vai para jogos/comum/missoes.ts, e este arquivo sai.
import type { Ficha, Montagem, Regra } from '../cadastro.ts'
import type { Plano } from '../comum/missoes.ts'
import type tutoriais from '../tutoriais.json'

const NOME = 'Sinuca do Caramelo'

export const regra: Regra = {
  nome: NOME,
  // 'em-teste' ate alguem jogar assim em um aparelho de verdade. Quem falta nao funciona.
  onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' },
  unidade: ['jabuticaba', 'jabuticabas'],
  verbo: ['Apanhe', 'apanhou', 'Apanhei'],
  metas: [18, 22, 26, 22],
  passo: 1,
  teto: 999,
}

// As estrelas do desafio e as missoes da partida livre. `mede` e um feito que o jogo conta (a funcao feitos, em src/jogo.ts), ou 'pontos'.
export const plano: Plano = {
  craque: 34,
  doDia: [['sequencia', 8, 'Apanhe 8 seguidas'], ['sequencia', 12, 'Apanhe 12 seguidas'], ['sequencia', 10, 'Apanhe 10 seguidas'], ['sequencia', 14, 'Apanhe 14 seguidas'], ['sequencia', 9, 'Apanhe 9 seguidas']],
  missoes: [['pontos', 5, 'Apanhe 5 jabuticabas'], ['sequencia', 4, 'Apanhe 4 seguidas'], ['pontos', 10, 'Apanhe 10 jabuticabas'], ['sequencia', 7, 'Apanhe 7 seguidas'], ['pontos', 16, 'Apanhe 16 jabuticabas'], ['sequencia', 11, 'Apanhe 11 seguidas'], ['pontos', 22, 'Apanhe 22 jabuticabas'], ['sequencia', 16, 'Apanhe 16 seguidas'], ['pontos', 28, 'Apanhe 28 jabuticabas'], ['sequencia', 24, 'Apanhe 24 seguidas']],
}

export const ficha: Ficha = {
  categoria: 'Aventura', genero: 'Reflexo no quintal', peso: 0.1,
  resumo: 'Leve o cesto até as jabuticabas antes que elas caiam no chão. No fim da partida, elas caem mais juntas e mais rápido. Quem não deixa cair nenhuma faz a maior sequência.',
  paraPais: 'É só um cesto e frutas caindo. Não tem violência nem outras pessoas.',
  sentidos: 'Tem movimento leve e som.',
  calmo: 'As folhas param de balançar', dificuldade: 'fácil', dura: '45 segundos',
  palavras: 'fruta árvore cesto pegar',
  descricao: `Comandos e dicas de ${NOME}, jogo grátis no navegador.`,
  capaTexto: `Cena do jogo ${NOME}: um cesto embaixo de uma jabuticabeira`,
}

export const montagem: Montagem = {
  cor: '#153a2b',
  titulo: 'apanhe as jabuticabas',
  busca: `${NOME} é um jogo grátis de reflexo, direto no navegador. Leve o cesto até as jabuticabas antes do tempo acabar.`,
  link: 'Apanhe as jabuticabas antes que caiam no chão. Grátis, no celular ou no computador.',
  linkTexto: 'Um cesto embaixo de uma jabuticabeira',
  capa: { nome: NOME, frase: 'Encha o cesto e passe a marca dos amigos' },
  dicas: ['Vá primeiro na jabuticaba mais baixa.', 'No fim da partida, as jabuticabas caem mais rápido.', 'Deixar cair uma só zera a sequência, não os pontos.', 'Fique perto do meio enquanto espera a próxima.'],
  telas: {
    texto: 'Leve o cesto até as jabuticabas antes que elas caiam no chão.',
    pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
    recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
    // Chave de liga e desliga na pausa. O `id` precisa de codigo em src/jogo.ts.
    opcoes: [{ id: 'vento', nome: 'Vento nas folhas', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
  },
}

export const tutorial: (typeof tutoriais)['resgate-no-temporal'] = {
  resumo: 'Jabuticabas caem do pé durante 45 segundos. Leve o cesto até elas.',
  primeira: 'Fique embaixo das jabuticabas para apanhar. Você tem 45 segundos.',
  passos: [
    ['Olhe para cima.', 'As jabuticabas saem da copa e caem em linha reta.'],
    ['Leve o cesto.', 'Basta estar embaixo quando elas chegarem.'],
    ['Não deixe cair.', 'Cada uma que você apanha vale 1. No chão, a sequência volta a zero.'],
    ['Aguente o fim.', 'Nos últimos segundos elas caem mais juntas e mais rápido.'],
  ],
  comandos: {
    toque: [['Setas na tela', 'Levam o cesto para os lados'], ['Botão de pausa', 'Pausa e ajusta o som']],
    teclado: [['← → ou A D', 'Levam o cesto para os lados'], ['P ou Esc', 'Pausa'], ['M', 'Liga ou desliga o som']],
    controle: [['Analógico esquerdo ou direcional', 'Leva o cesto para os lados'], ['Start ou Options', 'Pausa']],
  },
  // Os comandos que aparecem na primeira vez, com o nome igual ao de cima.
  essenciais: ['Setas na tela', '← → ou A D', 'Analógico esquerdo ou direcional'],
}
