// As tres estrelas do desafio do dia e as missoes da partida livre. Os onze jogos usam este arquivo; o Defenda o Fogo recebe uma copia na montagem.
// Estrelas: a primeira e a meta que da a carta, a segunda e um feito que muda a cada dia, a terceira e uma marca dificil. Cada uma vale em qualquer tentativa do dia.
// Missoes: tres abertas por vez, da mais facil para a mais dificil. Cumprir uma abre a proxima, que so conta na partida seguinte.
// Os feitos sao os mesmos das conquistas (o "mede" de album.ts), mais os que cada jogo mandar a mais.
import type { Jogo } from '../cadastro.ts'
import { desafioDe, diaDeHoje, lerValor } from './album.ts'
import { REGRAS } from '../cadastro.ts'

/** O que se mede ("pontos" e a marca da partida), quanto e a frase, que diz exatamente o que fazer. */
export type Alvo = [mede: string, valor: number, texto: string]
export interface Plano { /** Marca da terceira estrela. */ craque: number; /** Os feitos da segunda, um por dia, em rodizio. */ doDia: Alvo[]; /** Em ordem de dificuldade. Entre no fim da lista: a posicao fica guardada no aparelho. */ missoes: Alvo[] }

export const PLANOS: Record<Jogo, Plano> = {
  'defenda-o-fogo': { craque: 14,
    doDia: [['abates', 90, 'Derrote 90 monstros'], ['chefes', 1, 'Derrote um chefe'], ['limpas', 3, 'Passe as 3 primeiras ondas sem deixar ninguém chegar ao fogo'], ['abates', 130, 'Derrote 130 monstros'], ['limpas', 4, 'Passe as 4 primeiras ondas sem deixar ninguém chegar ao fogo']],
    missoes: [['pontos', 4, 'Chegue à onda 4'], ['abates', 40, 'Derrote 40 monstros'], ['limpas', 2, 'Passe as 2 primeiras ondas sem deixar ninguém chegar ao fogo'], ['chefes', 1, 'Derrote um chefe'], ['pontos', 8, 'Chegue à onda 8'], ['abates', 120, 'Derrote 120 monstros'], ['limpas', 4, 'Passe as 4 primeiras ondas sem deixar ninguém chegar ao fogo'], ['pontos', 12, 'Chegue à onda 12'], ['chefes', 2, 'Derrote 2 chefes'], ['abates', 250, 'Derrote 250 monstros'], ['pontos', 16, 'Chegue à onda 16'], ['chefes', 4, 'Derrote 4 chefes']] },
  'drift-na-serra': { craque: 14000,
    doDia: [['metros', 500, 'Derrape 500 metros'], ['combo', 2, 'Emende derrapadas até o x2'], ['volta', 1, 'Complete a volta'], ['metros', 700, 'Derrape 700 metros'], ['combo', 3, 'Emende derrapadas até o x3']],
    missoes: [['volta', 1, 'Complete uma volta'], ['pontos', 3000, 'Faça 3.000 pontos'], ['metros', 300, 'Derrape 300 metros'], ['combo', 2, 'Emende derrapadas até o x2'], ['pontos', 6000, 'Faça 6.000 pontos'], ['metros', 600, 'Derrape 600 metros'], ['combo', 3, 'Emende derrapadas até o x3'], ['pontos', 10000, 'Faça 10.000 pontos'], ['metros', 900, 'Derrape 900 metros'], ['pontos', 15000, 'Faça 15.000 pontos'], ['metros', 1200, 'Derrape 1.200 metros'], ['pontos', 22000, 'Faça 22.000 pontos']] },
  'drift-no-lago': { craque: 14000,
    doDia: [['metros', 500, 'Derrape 500 metros'], ['combo', 2, 'Emende derrapadas até o x2'], ['volta', 1, 'Complete a volta'], ['limpa', 1500, 'Complete a volta sem bater, com 1.500 pontos'], ['combo', 3, 'Emende derrapadas até o x3']],
    missoes: [['volta', 1, 'Complete uma volta'], ['pontos', 3000, 'Faça 3.000 pontos'], ['metros', 300, 'Derrape 300 metros'], ['combo', 2, 'Emende derrapadas até o x2'], ['pontos', 6000, 'Faça 6.000 pontos'], ['limpa', 2000, 'Complete a volta sem bater, com 2.000 pontos'], ['combo', 3, 'Emende derrapadas até o x3'], ['pontos', 10000, 'Faça 10.000 pontos'], ['metros', 900, 'Derrape 900 metros'], ['limpa', 6000, 'Complete a volta sem bater, com 6.000 pontos'], ['pontos', 15000, 'Faça 15.000 pontos'], ['pontos', 22000, 'Faça 22.000 pontos']] },
  'resgate-no-temporal': { craque: 13,
    doDia: [['cheias', 1, 'Leve 4 pescadores de uma só vez'], ['viagens', 3, 'Volte ao farol com gente 3 vezes'], ['noFim', 1, 'Entregue alguém com menos de 10 segundos no relógio'], ['cheias', 2, 'Encha o barco e volte ao farol 2 vezes'], ['viagens', 4, 'Volte ao farol com gente 4 vezes']],
    missoes: [['pontos', 2, 'Resgate 2 pescadores'], ['viagens', 2, 'Volte ao farol com gente 2 vezes'], ['pontos', 5, 'Resgate 5 pescadores'], ['cheias', 1, 'Leve 4 pescadores de uma só vez'], ['viagens', 4, 'Volte ao farol com gente 4 vezes'], ['pontos', 9, 'Resgate 9 pescadores'], ['noFim', 1, 'Entregue alguém com menos de 10 segundos no relógio'], ['cheias', 2, 'Encha o barco e volte ao farol 2 vezes'], ['pontos', 13, 'Resgate 13 pescadores'], ['cheias', 3, 'Encha o barco e volte ao farol 3 vezes'], ['pontos', 18, 'Resgate 18 pescadores']] },
  'desenhe-e-corra': { craque: 8000,
    doDia: [['rivais', 4, 'Chegue na frente de 4 rivais'], ['chegou', 1, 'Termine a corrida'], ['rivais', 5, 'Chegue na frente de 5 rivais'], ['limpa', 1, 'Termine a corrida sem sair da pista'], ['rivais', 3, 'Chegue na frente de 3 rivais']],
    missoes: [['propria', 1, 'Termine uma corrida na sua pista'], ['rivais', 1, 'Chegue na frente de um rival'], ['pontos', 3000, 'Faça 3.000 pontos'], ['ponte', 1, 'Termine uma corrida em uma pista com ponte'], ['rivais', 4, 'Chegue na frente de 4 rivais'], ['pontos', 6000, 'Faça 6.000 pontos'], ['limpa', 1, 'Termine uma corrida sem sair da pista'], ['venceu', 1, 'Vença a corrida'], ['pontos', 8500, 'Faça 8.500 pontos'], ['craque', 1, 'Vença no ritmo Craque'], ['pontos', 9500, 'Faça 9.500 pontos']] },
  'samurai-saltador': { craque: 65,
    doDia: [['lanternas', 2, 'Corte 2 lanternas'], ['sequencia', 12, 'Pule 12 bambus seguidos sem cair'], ['lanternas', 1, 'Corte uma lanterna'], ['sequencia', 18, 'Pule 18 bambus seguidos sem cair'], ['lanternas', 3, 'Corte 3 lanternas']],
    missoes: [['pontos', 6, 'Pule 6 bambus'], ['sequencia', 6, 'Pule 6 bambus seguidos sem cair'], ['lanternas', 1, 'Corte uma lanterna'], ['pontos', 20, 'Pule 20 bambus'], ['sequencia', 15, 'Pule 15 bambus seguidos sem cair'], ['lanternas', 3, 'Corte 3 lanternas'], ['pontos', 45, 'Pule 45 bambus'], ['sequencia', 30, 'Pule 30 bambus seguidos sem cair'], ['lanternas', 6, 'Corte 6 lanternas'], ['pontos', 80, 'Pule 80 bambus'], ['sequencia', 50, 'Pule 50 bambus seguidos sem cair'], ['sino', 1, 'Toque o sino do templo']] },
  'voo-na-costa': { craque: 2400,
    doDia: [['centros', 4, 'Passe no centro de 4 aros'], ['limpa', 1, 'Termine sem bater nem perder aro'], ['centros', 6, 'Passe no centro de 6 aros'], ['seguidos', 8, 'Passe por 8 aros seguidos'], ['centros', 5, 'Passe no centro de 5 aros']],
    missoes: [['seguidos', 4, 'Passe por 4 aros seguidos'], ['centros', 2, 'Passe no centro de 2 aros'], ['pontos', 1000, 'Faça 1.000 pontos'], ['limpa', 1, 'Complete uma etapa sem bater nem perder aro'], ['centros', 5, 'Passe no centro de 5 aros na mesma etapa'], ['pontos', 1700, 'Faça 1.700 pontos'], ['seguidos', 20, 'Passe por 20 aros seguidos'], ['centros', 8, 'Passe no centro de 8 aros na mesma etapa'], ['pontos', 2200, 'Faça 2.200 pontos'], ['percurso', 1, 'Voe o percurso completo'], ['pontos', 2500, 'Faça 2.500 pontos']] },
  'axolote-na-tinta': { craque: 2200,
    doDia: [['bichos', 5, 'Acerte 5 bichos com tinta'], ['cristais', 80, 'Pegue 80 cristais'], ['mundos', 3, 'Passe por 3 mundos'], ['bichos', 8, 'Acerte 8 bichos com tinta'], ['cristais', 120, 'Pegue 120 cristais']],
    missoes: [['cristais', 20, 'Pegue 20 cristais'], ['bichos', 2, 'Acerte 2 bichos com tinta'], ['pontos', 400, 'Faça 400 pontos'], ['mundos', 3, 'Passe por 3 mundos'], ['bichos', 6, 'Acerte 6 bichos com tinta'], ['cristais', 100, 'Pegue 100 cristais'], ['pontos', 1200, 'Faça 1.200 pontos'], ['mundos', 5, 'Passe por 5 mundos'], ['bichos', 15, 'Acerte 15 bichos com tinta'], ['pontos', 2500, 'Faça 2.500 pontos'], ['cristais', 300, 'Pegue 300 cristais'], ['pontos', 4000, 'Faça 4.000 pontos']] },
  'bike-na-ladeira': { craque: 4800,
    doDia: [['estrelas', 60, 'Pegue 60 estrelas'], ['manobras', 3, 'Faça 3 manobras'], ['limpa', 1, 'Chegue à praça sem cair'], ['estrelas', 75, 'Pegue 75 estrelas'], ['manobras', 5, 'Faça 5 manobras']],
    missoes: [['chegou', 1, 'Chegue à praça'], ['estrelas', 25, 'Pegue 25 estrelas'], ['manobras', 1, 'Faça uma manobra'], ['pontos', 2800, 'Faça 2.800 pontos'], ['estrelas', 55, 'Pegue 55 estrelas'], ['manobras', 4, 'Faça 4 manobras'], ['limpa', 1, 'Chegue à praça sem cair'], ['pontos', 3800, 'Faça 3.800 pontos'], ['estrelas', 80, 'Pegue 80 estrelas'], ['limpa', 60, 'Chegue à praça sem cair, com 60 estrelas'], ['pontos', 4800, 'Faça 4.800 pontos'], ['manobras', 8, 'Faça 8 manobras']] },
  'rasante-na-montanha': { craque: 4000,
    doDia: [['aros', 16, 'Passe por 16 aros'], ['giros', 6, 'Dê 6 giros'], ['limpo', 1, 'Chegue ao fim sem encostar no chão'], ['aros', 21, 'Passe por 21 aros'], ['giros', 9, 'Dê 9 giros']],
    missoes: [['aros', 5, 'Passe por 5 aros'], ['giros', 2, 'Dê 2 giros'], ['pontos', 2200, 'Faça 2.200 pontos'], ['aros', 12, 'Passe por 12 aros'], ['limpo', 1, 'Chegue ao fim sem encostar no chão'], ['giros', 7, 'Dê 7 giros'], ['pontos', 3200, 'Faça 3.200 pontos'], ['aros', 20, 'Passe por 20 aros'], ['limpo', 15, 'Chegue ao fim sem encostar no chão, com 15 aros'], ['pontos', 3800, 'Faça 3.800 pontos'], ['giros', 12, 'Dê 12 giros'], ['pontos', 4300, 'Faça 4.300 pontos']] },
  'manobras-na-neve': { craque: 4000,
    doDia: [['baloes', 28, 'Estoure 28 balões'], ['manobras', 4, 'Faça 4 manobras'], ['limpo', 1, 'Chegue ao fim sem cair, com uma manobra ou mais'], ['baloes', 36, 'Estoure 36 balões'], ['manobras', 6, 'Faça 6 manobras']],
    missoes: [['baloes', 10, 'Estoure 10 balões'], ['manobras', 1, 'Faça uma manobra'], ['pontos', 2000, 'Faça 2.000 pontos'], ['baloes', 25, 'Estoure 25 balões'], ['manobras', 4, 'Faça 4 manobras'], ['limpo', 1, 'Chegue ao fim sem cair, com uma manobra ou mais'], ['pontos', 2800, 'Faça 2.800 pontos'], ['baloes', 40, 'Estoure 40 balões'], ['limpo', 5, 'Chegue ao fim sem cair, com 5 manobras'], ['pontos', 3600, 'Faça 3.600 pontos'], ['manobras', 10, 'Faça 10 manobras'], ['pontos', 4300, 'Faça 4.300 pontos']] },
  'kart-dos-bichos': { craque: 4700,
    doDia: [['turbos', 5, 'Solte 5 turbos de derrapagem'], ['acertos', 2, 'Acerte 2 rivais'], ['superturbos', 2, 'Solte 2 superturbos'], ['turbos', 8, 'Solte 8 turbos de derrapagem'], ['largada', 1, 'Faça a largada perfeita']],
    missoes: [['turbos', 2, 'Solte 2 turbos de derrapagem'], ['rivais', 3, 'Deixe 3 rivais para trás'], ['acertos', 1, 'Acerte 1 rival com um objeto'], ['turbos', 6, 'Solte 6 turbos de derrapagem'], ['rivais', 5, 'Chegue entre os 3 primeiros'], ['superturbos', 2, 'Solte 2 superturbos'], ['largada', 1, 'Faça a largada perfeita'], ['vitoria', 1, 'Vença uma corrida'], ['acertos', 3, 'Acerte 3 rivais na mesma corrida'], ['superturbos', 5, 'Solte 5 superturbos'], ['ileso', 1, 'Vença sem ser atingido'], ['folga', 5, 'Vença com 5 segundos de vantagem']] },
  'rali-na-chuva': { craque: 6300,
    doDia: [['curvas', 12, 'Faça 12 curvas limpas'], ['semsair', 1, 'Chegue sem precisar voltar à estrada'], ['seguidas', 7, 'Faça 7 curvas limpas seguidas'], ['curvas', 14, 'Faça 14 curvas limpas'], ['seguidas', 9, 'Faça 9 curvas limpas seguidas']],
    missoes: [['curvas', 2, 'Faça 2 curvas limpas'], ['chegou', 1, 'Chegue ao fim da estrada'], ['curvas', 6, 'Faça 6 curvas limpas'], ['seguidas', 4, 'Faça 4 curvas limpas seguidas'], ['pontos', 4000, 'Faça 4.000 pontos'], ['curvas', 11, 'Faça 11 curvas limpas'], ['semsair', 1, 'Chegue sem precisar voltar à estrada'], ['pontos', 5500, 'Faça 5.500 pontos'], ['seguidas', 12, 'Faça 12 curvas limpas seguidas'], ['pontos', 7000, 'Faça 7.000 pontos']] },
  'robos-no-subsolo': { craque: 15000,
    doDia: [['robos', 40, 'Destrua 40 robôs'], ['sequencia', 10, 'Destrua 10 robôs em sequência'], ['salas', 5, 'Limpe 5 salas'], ['armas', 1, 'Ache uma arma nova'], ['intactas', 2, 'Limpe 2 salas sem levar dano']],
    missoes: [['salas', 2, 'Limpe 2 salas'], ['robos', 25, 'Destrua 25 robôs'], ['andar', 2, 'Chegue ao andar 2'], ['sequencia', 8, 'Destrua 8 robôs em sequência'], ['armas', 1, 'Ache uma arma nova'], ['intactas', 3, 'Limpe 3 salas sem levar dano'], ['andar', 3, 'Chegue ao andar 3'], ['descarga', 5, 'Acerte 5 robôs com uma Descarga'], ['guardioes', 1, 'Derrote um guardião'], ['andar', 6, 'Chegue ao andar 6']] },
  'do-lago-ao-farol': { craque: 6500,
    doDia: [['atras', 1, 'Deixe 1 rival para trás'], ['atras', 2, 'Deixe 2 rivais para trás'], ['limpa', 1, 'Chegue sem bater'], ['rapido', 160, 'Passe de 160 km/h'], ['passadas', 2, 'Faça 2 ultrapassagens']],
    missoes: [['chegou', 1, 'Chegue ao fim de um trecho'], ['rapido', 140, 'Passe de 140 km/h'], ['passadas', 1, 'Ultrapasse um rival'], ['limpa', 1, 'Chegue sem bater'], ['atras', 2, 'Deixe 2 rivais para trás'], ['rapido', 180, 'Passe de 180 km/h'], ['podio', 1, 'Chegue entre os três primeiros'], ['passadas', 4, 'Faça 4 ultrapassagens'], ['vitoria', 1, 'Vença uma corrida'], ['pontos', 8500, 'Faça 8.500 pontos']] },
  'saltos-no-canion': { craque: 7000,
    doDia: [['davez', 1, 'Acerte a manobra da vez'], ['limpos', 4, 'Faça 4 pousos limpos'], ['diferentes', 3, 'Faça 3 manobras diferentes'], ['davez', 2, 'Acerte a manobra da vez 2 vezes'], ['mortal', 1, 'Acerte um mortal']],
    missoes: [['manobras', 1, 'Faça uma manobra'], ['limpos', 3, 'Faça 3 pousos limpos'], ['chegou', 1, 'Chegue ao fim da trilha'], ['davez', 1, 'Acerte a manobra da vez'], ['diferentes', 3, 'Faça 3 manobras diferentes'], ['mortal', 1, 'Acerte um mortal'], ['combo', 2, 'Junte 2 manobras em um salto'], ['semcair', 1, 'Desça sem cair'], ['diferentes', 6, 'Faça 6 manobras diferentes'], ['pontos', 8000, 'Faça 8.000 pontos']] },
  'duelo-de-dragoes': { craque: 6000,
    doDia: [['teleguiado', 1, 'Derrube um com o tiro teleguiado'], ['seguidas', 2, 'Derrube 2 sem cair'], ['santuario', 1, 'Cure-se em uma ilha do céu'], ['quedas', 4, 'Derrube 4 dragões'], ['poder', 1, 'Derrube um com o poder do dragão']],
    missoes: [['quedas', 1, 'Derrube um dragão'], ['santuario', 1, 'Cure-se em uma ilha do céu'], ['quedas', 3, 'Derrube 3 dragões'], ['teleguiado', 1, 'Derrube um com o tiro teleguiado'], ['seguidas', 2, 'Derrube 2 sem cair'], ['sopro', 1, 'Derrube um com o sopro'], ['time', 1, 'Vença uma batalha em times'], ['poder', 1, 'Derrube um com o poder do dragão'], ['lider', 1, 'Termine em primeiro'], ['quedas', 8, 'Derrube 8 dragões']] },
  'vida-na-ilha': { craque: 1200,
    doDia: [['insetos', 5, 'Pegue 5 insetos'], ['fosseis', 2, 'Desenterre 2 fósseis'], ['peixes', 2, 'Pesque 2 peixes'], ['praia', 4, 'Ache 4 coisas na praia'], ['variados', 5, 'Pegue 5 espécies diferentes']],
    missoes: [['praia', 4, 'Na gincana, ache 4 coisas na praia'], ['conversas', 3, 'Converse 3 vezes na sua ilha'], ['peixes', 1, 'Na gincana, pesque um peixe'], ['feitas', 3, 'Faça 3 coisas com receitas'], ['insetos', 3, 'Na gincana, pegue 3 insetos'], ['doados', 5, 'Doe 5 achados ao museu'], ['pontos', 400, 'Faça 400 pontos na gincana'], ['moveis', 5, 'Ponha 5 móveis na sua ilha'], ['casa', 1, 'Aumente a sua casa'], ['pontos', 700, 'Faça 700 pontos na gincana']] },
  'pesca-em-alto-mar': { craque: 620,
    doDia: [['peixes', 5, 'Pesque 5 peixes'], ['variados', 4, 'Pesque 4 espécies'], ['seguidos', 4, 'Pesque 4 seguidos sem perder'], ['grandes', 1, 'Pesque 1 peixe dos grandes'], ['peixes', 7, 'Pesque 7 peixes']],
    missoes: [['pescados', 1, 'Pesque o primeiro peixe'], ['especies', 3, 'Anote 3 espécies no caderno'], ['melhorias', 1, 'Compre uma melhoria com a Marta'], ['pescados', 15, 'Pesque 15 peixes'], ['especies', 7, 'Anote 7 espécies no caderno'], ['melhorias', 4, 'Compre 4 melhorias'], ['baleia', 1, 'Encontre a baleia'], ['especies', 12, 'Anote 12 espécies no caderno'], ['melhorias', 10, 'Compre 10 melhorias'], ['especies', 18, 'Complete o caderno']] },
  'moto-a-mil': { craque: 6500,
    doDia: [['kmh', 220, 'Passe de 220 km/h'], ['limpa', 1, 'Chegue sem cair'], ['atras', 1, 'Deixe 1 rival para trás'], ['kmh', 250, 'Passe de 250 km/h'], ['podio', 1, 'Chegue entre os três primeiros']],
    missoes: [['chegou', 1, 'Chegue ao fim de um trecho'], ['kmh', 200, 'Passe de 200 km/h'], ['passadas', 1, 'Ultrapasse um rival'], ['limpa', 1, 'Chegue sem cair'], ['kmh', 240, 'Passe de 240 km/h'], ['podio', 1, 'Chegue entre os três primeiros'], ['salto', 25, 'Fique um quarto de segundo no ar'], ['vitoria', 1, 'Vença uma corrida'], ['kmh', 280, 'Passe de 280 km/h'], ['pontos', 7500, 'Faça 7.500 pontos']] },
  'monstro-guloso': { craque: 1600,
    doDia: [['sequencia', 20, 'Emende 20 mordidas sem parar'], ['tamanho', 4, 'Chegue ao tamanho 4'], ['hamburguer', 1, 'Pegue o hambúrguer que foge'], ['mordidas', 60, 'Coma 60 coisas na mesma partida'], ['impulsos', 5, 'Dê 5 impulsos na mesma partida'], ['sequencia', 35, 'Emende 35 mordidas sem parar']],
    missoes: [['pontos', 100, 'Faça 100 pontos'], ['mordidas', 20, 'Coma 20 coisas na mesma partida'], ['tamanho', 2, 'Cresça para o tamanho 2'], ['sequencia', 10, 'Emende 10 mordidas sem parar'], ['impulsos', 3, 'Dê 3 impulsos na mesma partida'], ['pontos', 400, 'Faça 400 pontos'], ['tamanho', 3, 'Chegue ao tamanho 3'], ['sequencia', 25, 'Emende 25 mordidas sem parar'], ['mordidas', 60, 'Coma 60 coisas na mesma partida'], ['tamanho', 4, 'Chegue ao tamanho 4'], ['pontos', 1000, 'Faça 1.000 pontos'], ['hamburguer', 1, 'Pegue o hambúrguer que foge']] },
  'sinuca-do-caramelo': { craque: 1500,
    doDia: [['sequencia', 2, 'Encaçape 2 seguidas'], ['bolas', 4, 'Encaçape 4 bolas suas'], ['sequencia', 3, 'Encaçape 3 seguidas'], ['bolas', 5, 'Encaçape 5 bolas suas'], ['vitoria', 1, 'Ganhe a partida']],
    missoes: [['bolas', 1, 'Encaçape uma bola sua'], ['pontos', 200, 'Faça 200 pontos'], ['sequencia', 2, 'Encaçape 2 seguidas'], ['bolas', 3, 'Encaçape 3 bolas suas'], ['pontos', 600, 'Faça 600 pontos'], ['bolas', 5, 'Encaçape 5 bolas suas'], ['sequencia', 3, 'Encaçape 3 seguidas'], ['vitoria', 1, 'Ganhe a partida'], ['pontos', 1500, 'Faça 1.500 pontos'], ['sequencia', 5, 'Encaçape 5 seguidas']] },
  'basquete-no-terraco': { craque: 45,
    doDia: [['sequencia', 3, 'Acerte 3 seguidas'], ['limpas', 4, 'Faça 4 cestas limpas'], ['cestas', 8, 'Faça 8 cestas'], ['vento', 5, 'Faça 5 cestas com vento'], ['sequencia', 4, 'Acerte 4 seguidas']],
    missoes: [['cestas', 1, 'Faça uma cesta'], ['pontos', 10, 'Faça 10 pontos'], ['limpas', 2, 'Faça 2 cestas limpas'], ['sequencia', 3, 'Acerte 3 seguidas'], ['pontos', 20, 'Faça 20 pontos'], ['vento', 4, 'Faça 4 cestas com vento'], ['cestas', 9, 'Faça 9 cestas'], ['sequencia', 5, 'Acerte 5 seguidas'], ['limpas', 7, 'Faça 7 cestas limpas'], ['pontos', 40, 'Faça 40 pontos']] },
  'golfe-das-capivaras': { craque: 380,
    doDia: [['green', 2, 'Chegue ao green no tempo do par em 2 buracos'], ['pares', 2, 'Faça o par em 2 buracos'], ['birdies', 1, 'Faça um birdie, uma tacada abaixo do par'], ['mosca', 2, 'Acerte 2 tacadas seguidas na mosca'], ['pares', 3, 'Faça o par nos 3 buracos']],
    missoes: [['buracos', 1, 'Termine um buraco'], ['pontos', 100, 'Faça 100 pontos'], ['green', 1, 'Chegue ao green no tempo do par'], ['pares', 1, 'Faça um par'], ['pontos', 200, 'Faça 200 pontos'], ['putt', 4, 'Acerte um putt de 4 metros'], ['birdies', 1, 'Faça um birdie'], ['pares', 3, 'Faça o par nos 3 buracos'], ['perto', 1, 'Chegue ao green a menos de 3 metros do buraco'], ['pontos', 400, 'Faça 400 pontos']] },
  'trinca-do-toto': { craque: 14000,
    doDia: [['cadeia', 5, 'Faça uma reação de 5 em cadeia'], ['tarefa', 1, 'Limpe toda a lama'], ['tarefa', 1, 'Abra todas as caixas'], ['tarefa', 1, 'Entregue todos os ossos'], ['disparadas', 4, 'Use a disparada 4 vezes']],
    missoes: [['fases', 1, 'Vença a primeira fase'], ['poderes', 1, 'Junte 4 em linha'], ['pontos', 5000, 'Faça 5.000 pontos na partida rápida'], ['bombas', 1, 'Junte em L ou em T e solte o Latidão'], ['disparadas', 2, 'Use a disparada 2 vezes na mesma partida'], ['fases', 6, 'Vença 6 fases'], ['dourados', 1, 'Junte 5 em linha e crie o Totó Dourado'], ['cadeia', 6, 'Faça uma reação de 6 em cadeia'], ['tres', 3, 'Ganhe as 3 patinhas em 3 fases'], ['pontos', 12000, 'Faça 12.000 pontos na partida rápida'], ['trocas', 1, 'Troque um poder com outro poder'], ['fases', 24, 'Vença 24 fases']] },
  'pula-pula-nas-nuvens': { craque: 2900,
    doDia: [['chegou', 1, 'Chegue até o fim'], ['triplos', 2, 'Faça 2 piruetas triplas'], ['podio', 1, 'Chegue entre os três primeiros'], ['turbos', 2, 'Pise em 2 pisos amarelos'], ['semqueda', 1, 'Chegue sem cair']],
    missoes: [['bandeiras', 1, 'Passe pela primeira bandeira'], ['triplos', 1, 'Faça uma pirueta tripla'], ['chegou', 1, 'Chegue até o fim'], ['turbos', 2, 'Pise em 2 pisos amarelos'], ['podio', 1, 'Chegue entre os três primeiros'], ['pontos', 2200, 'Faça 2.200 pontos'], ['semqueda', 1, 'Chegue sem cair'], ['venceu', 1, 'Vença a corrida'], ['rapido', 1, 'Chegue em até 35 segundos'], ['pontos', 3200, 'Faça 3.200 pontos']] },
  'skate-no-expediente': { craque: 15000,
    doDia: [['metas', 2, 'Cumpra 2 compromissos'], ['flips', 4, 'Faça 4 flips'], ['sequencia', 3, 'Encaixe 3 manobras numa linha'], ['metas', 3, 'Cumpra 3 compromissos'], ['flips', 6, 'Faça 6 flips']],
    missoes: [['metas', 1, 'Cumpra um compromisso'], ['pontos', 1500, 'Faça 1.500 pontos'], ['flips', 3, 'Faça 3 flips'], ['sequencia', 3, 'Encaixe 3 manobras numa linha'], ['metas', 3, 'Cumpra 3 compromissos'], ['pontos', 7000, 'Faça 7.000 pontos'], ['flips', 8, 'Faça 8 flips'], ['sequencia', 5, 'Encaixe 5 manobras numa linha'], ['metas', 5, 'Cumpra 5 compromissos'], ['pontos', 14000, 'Faça 14.000 pontos']] },
  'pedra-no-rio': { craque: 90,
    doDia: [['melhor', 15, 'Faça 15 quiques em um arremesso'], ['perfeitos', 2, 'Dê o giro perfeito 2 vezes'], ['melhor', 18, 'Faça 18 quiques em um arremesso'], ['perfeitos', 3, 'Dê o giro perfeito 3 vezes'], ['menor', 10, 'Faça 10 quiques ou mais em todos']],
    missoes: [['pontos', 25, 'Faça 25 quiques'], ['melhor', 10, 'Faça 10 quiques em um arremesso'], ['perfeitos', 1, 'Dê o giro perfeito uma vez'], ['pontos', 45, 'Faça 45 quiques'], ['melhor', 15, 'Faça 15 quiques em um arremesso'], ['perfeitos', 3, 'Dê o giro perfeito 3 vezes'], ['pontos', 65, 'Faça 65 quiques'], ['menor', 10, 'Faça 10 quiques ou mais em todos'], ['pontos', 80, 'Faça 80 quiques'], ['melhor', 22, 'Faça 22 quiques em um arremesso']] },
  'pingue-pongue-relampago': { craque: 2200,
    doDia: [['rali', 8, 'Faça um rali de 8 rebatidas'], ['feitos', 7, 'Marque 7 pontos'], ['cortadas', 2, 'Dê 2 cortadas'], ['vitorias', 1, 'Vença a partida'], ['rali', 12, 'Faça um rali de 12 rebatidas']],
    missoes: [['feitos', 3, 'Marque 3 pontos'], ['rali', 6, 'Faça um rali de 6 rebatidas'], ['cortadas', 1, 'Dê uma cortada'], ['feitos', 8, 'Marque 8 pontos'], ['vitorias', 1, 'Vença uma partida'], ['rali', 12, 'Faça um rali de 12 rebatidas'], ['pontos', 2000, 'Faça 2.000 pontos'], ['cortadas', 4, 'Dê 4 cortadas'], ['rali', 20, 'Faça um rali de 20 rebatidas'], ['pontos', 4000, 'Faça 4.000 pontos']] },
  'sapo-estagiario': { craque: 500,
    doDia: [['metros', 22, 'Chegue ao Cânion dos Servidores'], ['lambidas', 40, 'Dê 40 lambidas'], ['metros', 15, 'Suba 15 metros'], ['pombos', 1, 'Lamba um pombo'], ['firme', 15, 'Suba 15 metros sem cair']],
    missoes: [['metros', 8, 'Suba 8 metros'], ['lambidas', 20, 'Dê 20 lambidas'], ['metros', 22, 'Chegue ao Cânion dos Servidores'], ['pombos', 1, 'Lamba um pombo'], ['firme', 15, 'Suba 15 metros sem cair'], ['metros', 47, 'Chegue ao Penhasco do Placar'], ['lambidas', 100, 'Dê 100 lambidas em uma escalada'], ['metros', 76, 'Chegue à Geleira do Limite de Uso'], ['metros', 102, 'Chegue ao Pico da Empolgação'], ['topo', 1, 'Chegue ao topo']] },
  'cata-certo': { craque: 3000,
    doDia: [['itens', 40, 'Separe 40 itens'], ['sequencia', 15, 'Acerte 15 seguidas'], ['certos', 45, 'Acerte 45 de primeira'], ['achados', 1, 'Guarde um achado curioso'], ['sequencia', 25, 'Acerte 25 seguidas']],
    missoes: [['itens', 10, 'Separe 10 itens'], ['sequencia', 10, 'Acerte 10 seguidas'], ['estrelas', 1, 'Ganhe uma estrela em um turno'], ['itens', 50, 'Separe 50 itens em um turno'], ['sequencia', 25, 'Acerte 25 seguidas'], ['estrelas', 2, 'Ganhe 2 estrelas em um turno'], ['achados', 1, 'Guarde um achado curioso'], ['pontos', 2000, 'Faça 2.000 pontos'], ['estrelas', 3, 'Ganhe 3 estrelas em um turno'], ['sequencia', 50, 'Acerte 50 seguidas']] },
  'xadrez-de-caderno': { craque: 2400,
    doDia: [['resolvidos', 4, 'Resolva 4 problemas'], ['sequencia', 3, 'Acerte 3 seguidos'], ['resolvidos', 6, 'Resolva 6 problemas'], ['xeques', 2, 'Dê 2 xeques'], ['sequencia', 5, 'Acerte 5 seguidos']],
    missoes: [['resolvidos', 1, 'Resolva um problema'], ['sequencia', 3, 'Acerte 3 problemas seguidos'], ['capturas', 3, 'Capture 3 peças em uma partida'], ['resolvidos', 5, 'Resolva 5 problemas'], ['vitorias', 1, 'Vença uma partida'], ['xeques', 3, 'Dê 3 xeques'], ['sequencia', 6, 'Acerte 6 problemas seguidos'], ['pontos', 1000, 'Faça 1.000 pontos'], ['resolvidos', 10, 'Resolva 10 problemas'], ['chines', 1, 'Vença no xadrez chinês']] },
  'rei-cansado': { craque: 2000,
    doDia: [['resolvidos', 4, 'Resolva 4 desafios'], ['sequencia', 3, 'Acerte 3 seguidos'], ['duplas', 1, 'Resolva um de 2 jogadas'], ['resolvidos', 6, 'Resolva 6 desafios'], ['sequencia', 5, 'Acerte 5 seguidos']],
    missoes: [['resolvidos', 1, 'Resolva um desafio'], ['sequencia', 3, 'Acerte 3 desafios seguidos'], ['duplas', 1, 'Resolva um de 2 jogadas'], ['resolvidos', 5, 'Resolva 5 desafios'], ['xeques', 3, 'Dê 3 xeques em uma partida'], ['entregues', 8, 'Leve 8 xeques-mates'], ['sequencia', 6, 'Acerte 6 desafios seguidos'], ['pontos', 1000, 'Faça 1.000 pontos'], ['resolvidos', 10, 'Resolva 10 desafios'], ['vitorias', 1, 'Vença uma partida']] },
}

/** Os tres alvos do dia, na ordem das estrelas. */
export function estrelasDe(jogo: Jogo, dia: number): Alvo[] {
  const { craque, doDia } = PLANOS[jogo], { meta } = desafioDe(jogo, dia), p = (n: number): Alvo => ['pontos', n, `${REGRAS[jogo].verbo[0]} ${lerValor(jogo, n)}`]
  return [p(meta), doDia[(dia + REGRAS[jogo].passo) % doDia.length]!, p(craque)]
}
const ler = (chave: string): string => { try { return localStorage.getItem(chave) ?? '' } catch { return '' } }
const gravar = (chave: string, valor: string): void => { try { localStorage.setItem(chave, valor) } catch { /* aba anonima */ } }
/** As estrelas ganhas naquele dia, um bit para cada. */
export function estrelasGanhas(jogo: Jogo, dia: number): number { const [d, bits] = ler(`${jogo}.estrelas`).split(':').map(Number); return d === dia ? bits! & 7 : 0 }
/** As missoes cumpridas, um bit para cada. */
export const missoesFeitas = (jogo: Jogo): number => Math.max(0, Math.floor(Number(ler(`${jogo}.missoes`))) || 0) & (1 << PLANOS[jogo].missoes.length) - 1
/** As tres primeiras que faltam. */
export const abertas = (jogo: Jogo, feitas: number): number[] => PLANOS[jogo].missoes.map((_, i) => i).filter(i => !(feitas >> i & 1)).slice(0, 3)

/** dia: o do desafio, ou zero na partida livre. Desafio de outro dia nao mostra nem guarda nada. */
export function criarMissoes(jogo: Jogo, dia: number) {
  const vale = !dia || dia === diaDeHoje(), alvos = vale ? dia ? estrelasDe(jogo, dia) : PLANOS[jogo].missoes : [], chave = `${jogo}.${dia ? 'estrelas' : 'missoes'}`
  let bits = dia ? estrelasGanhas(jogo, dia) : missoesFeitas(jogo), contam = dia ? [0, 1, 2] : abertas(jogo, bits), novas = 0, visto = 0
  const listas = ['tela', 'fim', 'pausa'].flatMap(id => {
    const topo = document.querySelector(id === 'pausa' ? '#pausa #pausa-estado' : `#${id} .p-topo > p`); if (!topo || !vale) return []
    const s = document.createElement('div'); s.className = 'missoes'; topo.after(s); return [s]
  })
  const conta = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c }
  function mostrar() {
    for (const s of listas) {
      const h = document.createElement('p'), l = document.createElement('ul'), n = conta(bits); h.className = 'missoes-titulo'
      h.textContent = dia ? `Estrelas de hoje: ${n} de 3` : n === alvos.length ? 'Todas as missões cumpridas!' : `Missões: ${n} de ${alvos.length}`
      for (const i of contam) {
        const li = document.createElement('li'), feito = (bits >> i & 1) === 1; li.className = feito ? 'feita' : ''; li.textContent = alvos[i]![2]
        if (feito) { const f = document.createElement('span'); f.className = 'so-leitor'; f.textContent = ' (feito)'; li.append(f) }
        l.append(li)
      }
      s.replaceChildren(h, l)
    }
  }
  mostrar()
  return {
    /** Nova partida: abre as missoes seguintes e esquece o que foi ganho na anterior. */
    comecar() { novas = 0; if (!dia) contam = abertas(jogo, bits); mostrar() },
    /** Confere a partida e guarda na hora. Devolve o que dizer, ou vazio. Pode ser chamado a cada quadro: so olha quatro vezes por segundo, menos no fim. */
    ver(pontos: number, feitos: () => Record<string, number>, fim = false): string {
      const agora = performance.now(); if (!vale || !fim && agora - visto < 250) return ''
      visto = agora; const f: Record<string, number> = { ...feitos(), pontos }, ganhou = contam.filter(i => !(bits >> i & 1) && (f[alvos[i]![0]] ?? 0) >= alvos[i]![1]); if (!ganhou.length) return ''
      for (const i of ganhou) { bits |= 1 << i; novas |= 1 << i }
      gravar(chave, dia ? `${dia}:${bits}` : String(bits)); mostrar()
      return dia ? (bits === 7 ? 'Três estrelas!' : ganhou.includes(0) ? 'Desafio vencido! Continue!' : `Estrela! ${alvos[ganhou[0]!]![2]}`) : `Missão cumprida! ${alvos[ganhou[0]!]![2]}`
    },
    get novas() { return conta(novas) },
  }
}
