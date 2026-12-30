// O que vai para o cadastro da Jogarena quando o jogo ficar pronto. Enquanto isso, o jogo le daqui e nao aparece no site.
// Na fase 5: `regra`, `ficha` e `montagem` vao para jogos/cadastro.ts, `tutorial` vai para jogos/tutoriais.json, `plano` vai para jogos/comum/missoes.ts, e este arquivo sai.
import type { Ficha, Montagem, Regra } from '../cadastro.ts'
import type { Plano } from '../comum/missoes.ts'
import type tutoriais from '../tutoriais.json'

const NOME = 'Sinuca do Caramelo'

export const regra: Regra = {
  nome: NOME,
  onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' },
  unidade: ['ponto', 'pontos'],
  verbo: ['Faça', 'fez', 'Fiz'],
  metas: [500, 700, 900, 600],
  passo: 2,
  teto: 5000,
}

export const plano: Plano = {
  craque: 1500,
  doDia: [['sequencia', 2, 'Encaçape 2 seguidas'], ['bolas', 4, 'Encaçape 4 bolas suas'], ['sequencia', 3, 'Encaçape 3 seguidas'], ['bolas', 5, 'Encaçape 5 bolas suas'], ['vitoria', 1, 'Ganhe a partida']],
  missoes: [['bolas', 1, 'Encaçape uma bola sua'], ['pontos', 200, 'Faça 200 pontos'], ['sequencia', 2, 'Encaçape 2 seguidas'], ['bolas', 3, 'Encaçape 3 bolas suas'], ['pontos', 600, 'Faça 600 pontos'], ['bolas', 5, 'Encaçape 5 bolas suas'], ['sequencia', 3, 'Encaçape 3 seguidas'], ['vitoria', 1, 'Ganhe a partida'], ['pontos', 1500, 'Faça 1.500 pontos'], ['sequencia', 5, 'Encaçape 5 seguidas']],
}

export const ficha: Ficha = {
  categoria: 'Estratégia', genero: 'Sinuca de bola 8', peso: 0.2,
  resumo: 'Mire, puxe o taco e encaçape as suas sete bolas antes da bola 8. Do outro lado da mesa está o Novato, o Veterano, o Craque ou um amigo. Bolas seguidas e vitória fazem mais pontos.',
  paraPais: 'É só uma mesa de sinuca. Não tem aposta, bebida nem conversa com outras pessoas.',
  sentidos: 'Tem movimento leve e som.',
  calmo: 'O brilho das caçapas não aparece', dificuldade: 'médio', dura: '3 a 6 minutos',
  palavras: 'sinuca bilhar snooker pool taco bola 8 mesa dois jogadores',
  descricao: `Comandos e dicas de ${NOME}, jogo grátis no navegador.`,
  capaTexto: `Cena do jogo ${NOME}: um taco mira a bola branca em uma mesa verde`,
}

export const montagem: Montagem = {
  cor: '#12382a',
  titulo: 'sinuca grátis no navegador',
  busca: `${NOME} é um jogo grátis de sinuca, direto no navegador. Jogue contra o computador ou com um amigo no mesmo aparelho.`,
  link: 'Sinuca de bola 8 contra o computador ou um amigo. Grátis, no celular ou no computador.',
  linkTexto: 'Um taco mira a bola branca em uma mesa de sinuca verde',
  capa: { nome: NOME, frase: 'Encaçape tudo e ganhe na bola 8' },
  dicas: ['O círculo branco mostra onde a bola branca vai bater.', 'Força demais espalha tudo. Quase sempre, menos é melhor.', 'Bater embaixo da branca faz ela voltar.', 'A bola 8 só pode cair depois das suas sete.'],
  telas: {
    texto: 'Mire, puxe o taco e encaçape as suas bolas antes da 8.',
    pe: '<div id="escolha" role="group" aria-label="Contra quem"><b>Contra quem?</b><button type="button" data-nivel="barfly">Novato</button><button type="button" data-nivel="regular">Veterano</button><button type="button" data-nivel="shark">Craque</button><button type="button" data-nivel="dois">Amigo ao lado</button></div><p id="dica"></p><p id="tela-tempo" hidden></p>',
    recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
    opcoes: [{ id: 'guia', nome: 'Guia de mira longa', ligada: true }, { id: 'azul', nome: 'Pano azul', ligada: false }, { id: 'vibracao', nome: 'Vibração', ligada: true, escondida: true }],
  },
}

export const tutorial: (typeof tutoriais)['resgate-no-temporal'] = {
  resumo: 'Sinuca de bola 8: derrube as suas sete bolas, lisas ou listradas, e depois a 8.',
  primeira: 'Derrube as suas sete bolas e depois a 8. A primeira que cair diz se você fica com as lisas ou as listradas.',
  passos: [
    ['Mire na sua bola.', 'O círculo branco mostra onde a branca vai bater, e o risco, para onde a sua bola vai.'],
    ['Puxe e solte.', 'Quanto mais você puxa o taco, mais forte ele bate.'],
    ['Encaçapou? Jogue de novo.', 'Cada bola vale 100 pontos, e as seguidas valem mais.'],
    ['A 8 é a última.', 'Se ela cair antes das suas sete, ou junto com uma falta, você perde.'],
  ],
  comandos: {
    toque: [['Arraste na mesa', 'Mira'], ['Barra do taco, ao lado', 'Puxe para baixo e solte para bater'], ['Roda abaixo da barra', 'Mira fina'], ['Bola branca, ao lado', 'Escolhe o efeito'], ['Botão de pausa', 'Pausa e ajusta o som']],
    teclado: [['Mouse', 'Mira. Aperte, puxe para trás e solte para bater'], ['← →', 'Mira fina. Com Shift, gira rápido'], ['Espaço', 'Segure para dar força e solte'], ['W A S D', 'Efeito, ou leva a branca quando ela está na mão'], ['P ou Esc', 'Pausa'], ['M', 'Liga ou desliga o som']],
    controle: [['Analógico esquerdo', 'Mira'], ['Direcional', 'Mira fina'], ['A ou RT', 'Segure para dar força e solte'], ['Analógico direito', 'Efeito, ou leva a branca quando ela está na mão'], ['Start ou Options', 'Pausa']],
  },
  essenciais: ['Arraste na mesa', 'Barra do taco, ao lado', 'Mouse', 'Analógico esquerdo', 'A ou RT'],
}
