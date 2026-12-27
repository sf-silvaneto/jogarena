// O que vai para o cadastro da Jogarena quando o jogo ficar pronto.
import type { Ficha, Montagem, Regra } from '../cadastro.ts'
import type tutoriais from '../tutoriais.json'

const NOME = 'Samurai Saltador'

export const regra: Regra = {
  nome: NOME,
  onde: { celular: 'em-teste', computador: 'em-teste', controle: 'em-teste' },
  unidade: ['bambu', 'bambus'],
  verbo: ['Pule', 'pulou', 'Pulei'],
  metas: [22, 28, 34, 28],
  passo: 1,
  teto: 250,
}

export const ficha: Ficha = {
  categoria: 'Aventura', genero: 'Pulo e precisão', peso: 0.5,
  resumo: 'Salte de bambu em bambu com um pula-pula e chegue o mais perto que puder do sino do templo. Se cair na água, você volta ao último ponto de retorno.',
  paraPais: 'Quem cai só se molha e volta a pular. A espada corta cercas e lanternas, nunca pessoas ou bichos.',
  sentidos: 'Tem altura, câmera que balança e som.',
  descricao: `Comandos, regras e dicas de ${NOME}, jogo grátis no navegador.`,
  capaTexto: `Cena do jogo ${NOME}: um samurai em um pula-pula salta entre bambus altos sobre um lago`,
}

export const montagem: Montagem = {
  cor: '#12404a',
  titulo: 'pule de bambu em bambu',
  busca: `${NOME} é um jogo grátis de pulo e precisão, direto no navegador. Salte de bambu em bambu, corte cercas e lanternas e toque o sino do templo.`,
  link: 'Salte de bambu em bambu até o sino do templo. Grátis, no celular ou no computador.',
  linkTexto: 'Um samurai em um pula-pula salta entre bambus altos sobre um lago',
  capa: { nome: NOME, frase: 'Pule de bambu em bambu até o sino do templo' },
  dicas: ['Olhe a sombra redonda: ela mostra em que bambu você vai cair.', 'Solte a direção no ar para não passar do bambu.', 'As bandeiras marcam os pontos de retorno.', 'Bambu seco quebra: não pare em cima dele.'],
  telas: {
    texto: 'Salte de bambu em bambu até o sino do templo. Caiu na água? Você volta ao último ponto de retorno.',
    pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
    recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
    opcoes: [{ id: 'balanco', nome: 'Câmera que balança', ligada: true }],
  },
}

export const tutorial: (typeof tutoriais)['resgate-no-temporal'] = {
  resumo: 'O samurai pula sem parar. Você escolhe a direção para ele cair sempre em cima de um bambu.',
  primeira: 'Ele pula sozinho: leve-o até o próximo bambu e solte para cair em cima. Você tem 2 minutos e meio.',
  passos: [
    ['Leve e solte.', 'Aponte para o próximo bambu e solte quando estiver em cima. A sombra redonda mostra onde ele vai cair.'],
    ['Pule alto.', 'Segure o pulo alto ao tocar no bambu para alcançar os que estão longe ou mais em cima.'],
    ['Corte no ar.', 'O corte abre cercas, parte lanternas e joga o samurai para a frente.'],
    ['Passe pelas bandeiras.', 'Elas são os pontos de retorno. Quem cai na água volta à última, e o relógio não para.'],
  ],
  comandos: {
    toque: [['Lado esquerdo da tela', 'Arraste para levar o samurai'], ['Pulo alto', 'Segure para pular mais alto'], ['Cortar', 'Corta cercas e lanternas e avança'], ['Botão de pausa', 'Pausa e ajusta o som']],
    teclado: [['WASD ou setas', 'Levam o samurai'], ['Espaço', 'Segure para pular mais alto'], ['Shift ou clique', 'Corta cercas e lanternas e avança'], ['P ou Esc', 'Pausa'], ['M', 'Liga ou desliga o som']],
    controle: [['Analógico ou direcional', 'Leva o samurai'], ['A ou ✕', 'Segure para pular mais alto'], ['X ou □', 'Corta cercas e lanternas e avança'], ['Start ou Options', 'Pausa']],
  },
  essenciais: ['Lado esquerdo da tela', 'Pulo alto', 'Cortar', 'WASD ou setas', 'Espaço', 'Shift ou clique', 'Analógico ou direcional', 'A ou ✕', 'X ou □'],
}
