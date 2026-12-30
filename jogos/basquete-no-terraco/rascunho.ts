// O que vai para o cadastro da Jogarena quando o jogo ficar pronto. Enquanto isso, o jogo le daqui e nao aparece no site.
// As regras de cada campo estao em docs/guias/padrao-dos-jogos.md.
// Na fase 5: `regra`, `ficha` e `montagem` vao para jogos/cadastro.ts, `tutorial` vai para jogos/tutoriais.json, `plano` vai para jogos/comum/missoes.ts, e este arquivo sai.
import type { Ficha, Montagem, Regra } from '../cadastro.ts'
import type { Plano } from '../comum/missoes.ts'
import type tutoriais from '../tutoriais.json'

const NOME = 'Basquete no Terraço'

export const regra: Regra = {
  nome: NOME, onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' }, unidade: ['ponto', 'pontos'], verbo: ['Faça', 'fez', 'Fiz'], metas: [20, 25, 30, 25], passo: 1, teto: 140,
}

export const plano: Plano = { craque: 45,
  doDia: [['sequencia', 3, 'Acerte 3 seguidas'], ['limpas', 4, 'Faça 4 cestas limpas'], ['cestas', 8, 'Faça 8 cestas'], ['vento', 5, 'Faça 5 cestas com vento'], ['sequencia', 4, 'Acerte 4 seguidas']],
  missoes: [['cestas', 1, 'Faça uma cesta'], ['pontos', 10, 'Faça 10 pontos'], ['limpas', 2, 'Faça 2 cestas limpas'], ['sequencia', 3, 'Acerte 3 seguidas'], ['pontos', 20, 'Faça 20 pontos'], ['vento', 4, 'Faça 4 cestas com vento'], ['cestas', 9, 'Faça 9 cestas'], ['sequencia', 5, 'Acerte 5 seguidas'], ['limpas', 7, 'Faça 7 cestas limpas'], ['pontos', 40, 'Faça 40 pontos']],
}

export const ficha: Ficha = {
  categoria: 'Esporte', genero: 'Arremesso de basquete', peso: 0.15, desde: '2026-12-30',
  resumo: 'Arremesse do alto de um prédio e faça o máximo de cestas em um minuto. No caminho, a bola troca de lugar e o vento aumenta. Cesta limpa, de tabela e em sequência vale mais pontos.',
  paraPais: 'É só uma quadra de basquete e uma bola. Não tem violência, compra nem conversa com outras pessoas.',
  sentidos: 'Tem câmera que acompanha a bola e som.',
  calmo: 'A câmera fica parada', dificuldade: 'médio', dura: '1 minuto',
  palavras: 'basquete basquetebol cesta bola arremesso lance livre quadra basketball',
  descricao: `Comandos e dicas de ${NOME}, jogo grátis de basquete no navegador.`,
  capaTexto: `Cena do jogo ${NOME}: a bola voa para a cesta em uma quadra no alto de um prédio, ao pôr do sol`,
}

export const montagem: Montagem = {
  cor: '#4a2145',
  titulo: 'basquete grátis no navegador',
  busca: `${NOME} é um jogo grátis de basquete, direto no navegador. Arremesse ao pôr do sol e faça o máximo de cestas em um minuto.`,
  link: 'Faça o máximo de cestas em um minuto, no alto de um prédio. Grátis, no celular ou no computador.',
  linkTexto: 'Uma bola de basquete voa para a cesta em uma quadra no alto de um prédio, ao pôr do sol',
  capa: { nome: NOME, frase: 'Um minuto para passar os amigos' },
  dicas: ['O tempo só começa a contar no primeiro arremesso.', 'Cesta de tabela vale mais que cesta limpa.', 'Da terceira cesta seguida em diante, cada uma vale um ponto a mais.', 'Nos últimos 20 segundos o vento aumenta, e toda cesta vale um ponto a mais.'],
  telas: {
    texto: 'Arremesse do alto do prédio e faça o máximo de cestas em um minuto.',
    pe: '<p id="tela-tempo" hidden></p>',
    recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
    opcoes: [{ id: 'camera', nome: 'Câmera acompanha a bola', ligada: true }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
  },
}

export const tutorial: (typeof tutoriais)['resgate-no-temporal'] = {
  resumo: 'Você tem um minuto para fazer cestas. O tempo só começa no primeiro arremesso.',
  primeira: 'Segure a bola, deslize para a cesta e solte. Você tem um minuto.',
  passos: [
    ['Escolha o jeito.', 'Deslizar, Estilingue ou Pulo. Dá para trocar antes do primeiro arremesso.'],
    ['Arremesse.', 'Entrar pelo aro vale 2, cesta limpa vale 3 e de tabela vale 4.'],
    ['Não erre.', 'Da terceira cesta seguida em diante, cada uma vale 1 a mais.'],
    ['Cuidado com o vento.', 'Ele começa depois de 20 segundos. Nos últimos 20, toda cesta vale 1 a mais.'],
  ],
  comandos: {
    toque: [['Deslizar', 'Segure a bola, deslize para a cesta e solte em movimento'], ['Estilingue', 'Puxe para baixo, mire pelos pontinhos e solte'], ['Pulo', 'Segure para pular e solte quando os círculos se juntarem'], ['Botão de pausa', 'Pausa e ajusta o som']],
    teclado: [['Mouse', 'Segure a bola, deslize ou puxe, e solte'], ['Espaço', 'Segure para pular e solte no alto. No Estilingue, solta a bola'], ['Setas ou WASD', 'Puxam a bola no Estilingue'], ['1, 2 e 3', 'Trocam o jeito, antes do primeiro arremesso'], ['P ou Esc', 'Pausa'], ['M', 'Liga ou desliga o som']],
    controle: [['A ou Cruz', 'Segure para pular e solte no alto. No Estilingue, solta a bola'], ['Analógico esquerdo ou direcional', 'Puxa a bola no Estilingue'], ['Y ou Triângulo', 'Troca o jeito, antes do primeiro arremesso'], ['Start ou Options', 'Pausa']],
  },
  essenciais: ['Deslizar', 'Mouse', 'Espaço', 'A ou Cruz'],
}
