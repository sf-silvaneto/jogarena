// Desafios do dia, cartas e conquistas. O site, os jogos e os testes usam este mesmo arquivo; por isso ele so importa o cadastro
// (o Defenda o Fogo recebe uma copia sem os tipos, na montagem). Fica tudo no aparelho.
// Album do mes: cada dia do mes tem o seu bicho, e cada bicho entra uma vez por mes. Nada e sorteado nem se perde por faltar:
// a carta aparece antes de jogar, e cada desafio a mais no mesmo dia recupera um bicho que ficou para tras.
import { IDS, REGRAS, type Jogo } from '../cadastro.ts'
export type { Jogo }
export interface Guardado { cartas: Record<string, number>; dias: number[]; vencidos: number; hoje: { dia: number; jogos: string[]; /** Os bichos ganhos hoje, para mostrar todos. */ cartas?: string[] }; /** Por mes ("202612"), um bit para cada bicho ganho. */ meses: Record<string, number> }
export interface Resultado { novas: string[]; meta: number; venceu: boolean }

/** Dia no horario de Brasilia. A mesma conta existe em servidor/ranking.ts e no Defenda o Fogo. */
export const diaDeHoje = (agora = Date.now()): number => Math.floor((agora - 3 * 3600000) / 86400000)

export const BICHOS = [
  { id: 'capivara', nome: 'Capivara' }, { id: 'onca', nome: 'Onça-pintada' }, { id: 'tucano', nome: 'Tucano' }, { id: 'tatu', nome: 'Tatu-bola' },
  { id: 'boto', nome: 'Boto-cor-de-rosa' }, { id: 'jabuti', nome: 'Jabuti' }, { id: 'arara', nome: 'Arara-azul' }, { id: 'coruja', nome: 'Corujinha-do-mato' },
  { id: 'lobo', nome: 'Lobo-guará' }, { id: 'perereca', nome: 'Perereca' }, { id: 'baleia', nome: 'Baleia-jubarte' }, { id: 'mico', nome: 'Mico-leão-dourado' },
  { id: 'tamandua', nome: 'Tamanduá-bandeira' }, { id: 'bemtevi', nome: 'Bem-te-vi' }, { id: 'jacare', nome: 'Jacaré' }, { id: 'preguica', nome: 'Bicho-preguiça' },
  { id: 'guara', nome: 'Guará' }, { id: 'quati', nome: 'Quati' }, { id: 'tartaruga', nome: 'Tartaruga-marinha' }, { id: 'jaguatirica', nome: 'Jaguatirica' },
  { id: 'borboleta', nome: 'Borboleta-azul' }, { id: 'anta', nome: 'Anta' }, { id: 'guaiamum', nome: 'Guaiamum' }, { id: 'sabia', nome: 'Sabiá-laranjeira' },
  { id: 'peixe-boi', nome: 'Peixe-boi' }, { id: 'sagui', nome: 'Sagui' }, { id: 'sucuri', nome: 'Sucuri' }, { id: 'cutia', nome: 'Cutia' },
  { id: 'harpia', nome: 'Harpia' }, { id: 'ariranha', nome: 'Ariranha' }, { id: 'urubu-rei', nome: 'Urubu-rei' },
]
/** Do mais facil ao mais dificil. O nivel aparece escrito na carta. */
export const NIVEIS = ['', 'Fácil', 'Média', 'Difícil', 'Lendária'] as const
/** Com jogo e sem "mede", vale a marca da partida, que e a mesma do recorde. Com "mede", um feito da partida (Feitos) ou uma das contas do album (contas).
 * O nivel de pontos vem de volta.ts; carta ganha nunca se perde, entao mudar um valor so vale para quem ainda nao tem. */
export interface Conquista { id: string; nome: string; como: string; nivel: 1 | 2 | 3 | 4; valor: number; jogo?: Jogo; mede?: string }
/** O que cada jogo conta alem da marca: chefes, abates, limpas; volta, combo, metros, limpa; cheias, noFim; propria, ponte, limpa, venceu, craque; lanternas, sequencia, sino; centros, limpa, percurso; cristais, bichos, mundos; estrelas, manobras, limpa; aros, giros, limpo; baloes, manobras, limpo. */
export type Feitos = Record<string, number>
const FOGO = REGRAS['defenda-o-fogo'].nome, SERRA = REGRAS['drift-na-serra'].nome, LAGO = REGRAS['drift-no-lago'].nome, TEMPORAL = REGRAS['resgate-no-temporal'].nome, DESENHE = REGRAS['desenhe-e-corra'].nome, SAMURAI = REGRAS['samurai-saltador'].nome, VOO = REGRAS['voo-na-costa'].nome, AXOLOTE = REGRAS['axolote-na-tinta'].nome, BIKE = REGRAS['bike-na-ladeira'].nome, RASANTE = REGRAS['rasante-na-montanha'].nome, NEVE = REGRAS['manobras-na-neve'].nome
export const CONQUISTAS: Conquista[] = [
  { id: 'defenda-o-fogo-5', nome: 'Fogo aceso', como: `Chegue à onda 5 em ${FOGO}`, nivel: 1, valor: 5, jogo: 'defenda-o-fogo' },
  { id: 'defenda-o-fogo-chefe', nome: 'Tombo de chefe', como: `Derrote um chefe em ${FOGO}`, nivel: 1, valor: 1, jogo: 'defenda-o-fogo', mede: 'chefes' },
  { id: 'defenda-o-fogo-10', nome: 'Guarda do fogo', como: `Chegue à onda 10 em ${FOGO}`, nivel: 2, valor: 10, jogo: 'defenda-o-fogo' },
  { id: 'defenda-o-fogo-abates', nome: 'Chuva de flechas', como: `Derrote 150 monstros em uma partida de ${FOGO}`, nivel: 2, valor: 150, jogo: 'defenda-o-fogo', mede: 'abates' },
  { id: 'defenda-o-fogo-20', nome: 'Fogo que não apaga', como: `Chegue à onda 20 em ${FOGO}`, nivel: 3, valor: 20, jogo: 'defenda-o-fogo' },
  { id: 'defenda-o-fogo-intacto', nome: 'Lampião inteiro', como: `Passe as 5 primeiras ondas de ${FOGO} sem deixar nenhum monstro chegar ao fogo`, nivel: 3, valor: 5, jogo: 'defenda-o-fogo', mede: 'limpas' },
  { id: 'defenda-o-fogo-chefes', nome: 'Três cabeças', como: `Derrote 3 chefes na mesma partida de ${FOGO}`, nivel: 3, valor: 3, jogo: 'defenda-o-fogo', mede: 'chefes' },
  { id: 'defenda-o-fogo-30', nome: 'Rei da fogueira', como: `Chegue à onda 30 em ${FOGO}`, nivel: 4, valor: 30, jogo: 'defenda-o-fogo' },
  { id: 'drift-na-serra-volta', nome: 'Bandeirada', como: `Complete uma volta em ${SERRA}`, nivel: 1, valor: 1, jogo: 'drift-na-serra', mede: 'volta' },
  { id: 'drift-na-serra-bronze', nome: 'Bronze na serra', como: `Faça 4 mil pontos em ${SERRA}`, nivel: 1, valor: 4000, jogo: 'drift-na-serra' },
  { id: 'drift-na-serra-combo', nome: 'Zigue-zague', como: `Emende derrapadas até o x3 em ${SERRA}`, nivel: 2, valor: 3, jogo: 'drift-na-serra', mede: 'combo' },
  { id: 'drift-na-serra-prata', nome: 'Prata na serra', como: `Faça 10 mil pontos em ${SERRA}`, nivel: 2, valor: 10000, jogo: 'drift-na-serra' },
  { id: 'drift-na-serra-metros', nome: 'Pneu fumegante', como: `Derrape mil metros em uma volta de ${SERRA}`, nivel: 3, valor: 1000, jogo: 'drift-na-serra', mede: 'metros' },
  { id: 'drift-na-serra-ouro', nome: 'Ouro na serra', como: `Faça 18 mil pontos em ${SERRA}`, nivel: 3, valor: 18000, jogo: 'drift-na-serra' },
  { id: 'drift-na-serra-mestre', nome: 'Volante de ouro', como: `Faça 28 mil pontos em ${SERRA}`, nivel: 4, valor: 28000, jogo: 'drift-na-serra' },
  { id: 'drift-no-lago-volta', nome: 'Passeio no lago', como: `Complete uma volta em ${LAGO}`, nivel: 1, valor: 1, jogo: 'drift-no-lago', mede: 'volta' },
  { id: 'drift-no-lago-bronze', nome: 'Bronze no lago', como: `Faça 4 mil pontos em ${LAGO}`, nivel: 1, valor: 4000, jogo: 'drift-no-lago' },
  { id: 'drift-no-lago-combo', nome: 'Dança das pétalas', como: `Emende derrapadas até o x3 em ${LAGO}`, nivel: 2, valor: 3, jogo: 'drift-no-lago', mede: 'combo' },
  { id: 'drift-no-lago-prata', nome: 'Prata no lago', como: `Faça 10 mil pontos em ${LAGO}`, nivel: 2, valor: 10000, jogo: 'drift-no-lago' },
  { id: 'drift-no-lago-limpa', nome: 'Sem um arranhão', como: `Complete a volta de ${LAGO} com 4 mil pontos, sem bater nem voltar para a pista`, nivel: 3, valor: 4000, jogo: 'drift-no-lago', mede: 'limpa' },
  { id: 'drift-no-lago-ouro', nome: 'Ouro no lago', como: `Faça 18 mil pontos em ${LAGO}`, nivel: 3, valor: 18000, jogo: 'drift-no-lago' },
  { id: 'drift-no-lago-mestre', nome: 'Taça do lago', como: `Faça 28 mil pontos em ${LAGO}`, nivel: 4, valor: 28000, jogo: 'drift-no-lago' },
  { id: 'resgate-no-temporal-bronze', nome: 'Primeiro farol', como: `Leve 5 pescadores ao farol em ${TEMPORAL}`, nivel: 1, valor: 5, jogo: 'resgate-no-temporal' },
  { id: 'resgate-no-temporal-cheio', nome: 'Barco cheio', como: `Leve 4 pescadores de uma só vez em ${TEMPORAL}`, nivel: 1, valor: 1, jogo: 'resgate-no-temporal', mede: 'cheias' },
  { id: 'resgate-no-temporal-prata', nome: 'Porto seguro', como: `Leve 10 pescadores ao farol em ${TEMPORAL}`, nivel: 2, valor: 10, jogo: 'resgate-no-temporal' },
  { id: 'resgate-no-temporal-tarde', nome: 'Em cima da hora', como: `Entregue alguém no farol com menos de 10 segundos no relógio em ${TEMPORAL}`, nivel: 2, valor: 1, jogo: 'resgate-no-temporal', mede: 'noFim' },
  { id: 'resgate-no-temporal-frota', nome: 'Lotação total', como: `Encha o barco e volte ao farol 3 vezes na mesma partida de ${TEMPORAL}`, nivel: 3, valor: 3, jogo: 'resgate-no-temporal', mede: 'cheias' },
  { id: 'resgate-no-temporal-ouro', nome: 'Dono do temporal', como: `Leve 16 pescadores ao farol em ${TEMPORAL}`, nivel: 3, valor: 16, jogo: 'resgate-no-temporal' },
  { id: 'resgate-no-temporal-lenda', nome: 'Lenda do farol', como: `Leve 20 pescadores ao farol em ${TEMPORAL}`, nivel: 4, valor: 20, jogo: 'resgate-no-temporal' },
  { id: 'desenhe-e-corra-traco', nome: 'Primeiro traço', como: `Termine uma corrida em uma pista que você desenhou em ${DESENHE}`, nivel: 1, valor: 1, jogo: 'desenhe-e-corra', mede: 'propria' },
  { id: 'desenhe-e-corra-bronze', nome: 'Lápis apontado', como: `Faça 4 mil pontos em ${DESENHE}`, nivel: 1, valor: 4000, jogo: 'desenhe-e-corra' },
  { id: 'desenhe-e-corra-ponte', nome: 'Por cima e por baixo', como: `Termine uma corrida em uma pista com ponte em ${DESENHE}`, nivel: 2, valor: 1, jogo: 'desenhe-e-corra', mede: 'ponte' },
  { id: 'desenhe-e-corra-prata', nome: 'Mão firme', como: `Faça 7 mil pontos em ${DESENHE}`, nivel: 2, valor: 7000, jogo: 'desenhe-e-corra' },
  { id: 'desenhe-e-corra-limpa', nome: 'Dentro da linha', como: `Termine uma corrida de ${DESENHE} sem sair da pista`, nivel: 3, valor: 1, jogo: 'desenhe-e-corra', mede: 'limpa' },
  { id: 'desenhe-e-corra-venceu', nome: 'Primeiro da folha', como: `Passe os sete rivais em uma corrida de ${DESENHE}`, nivel: 3, valor: 1, jogo: 'desenhe-e-corra', mede: 'venceu' },
  { id: 'desenhe-e-corra-ouro', nome: 'Nota dez', como: `Faça 9 mil pontos em ${DESENHE}`, nivel: 3, valor: 9000, jogo: 'desenhe-e-corra' },
  { id: 'desenhe-e-corra-craque', nome: 'Obra-prima', como: `Passe os sete rivais no ritmo Craque em ${DESENHE}`, nivel: 4, valor: 1, jogo: 'desenhe-e-corra', mede: 'craque' },
  { id: 'samurai-saltador-lanterna', nome: 'Luz cortada', como: `Corte uma lanterna em ${SAMURAI}`, nivel: 1, valor: 1, jogo: 'samurai-saltador', mede: 'lanternas' },
  { id: 'samurai-saltador-bronze', nome: 'Pé no bambu', como: `Pule 15 bambus em ${SAMURAI}`, nivel: 1, valor: 15, jogo: 'samurai-saltador' },
  { id: 'samurai-saltador-seguidos', nome: 'Meias secas', como: `Pule 20 bambus seguidos sem cair em ${SAMURAI}`, nivel: 2, valor: 20, jogo: 'samurai-saltador', mede: 'sequencia' },
  { id: 'samurai-saltador-prata', nome: 'Amigo do vento', como: `Pule 40 bambus em ${SAMURAI}`, nivel: 2, valor: 40, jogo: 'samurai-saltador' },
  { id: 'samurai-saltador-fio', nome: 'Fio da espada', como: `Corte 5 lanternas na mesma partida de ${SAMURAI}`, nivel: 3, valor: 5, jogo: 'samurai-saltador', mede: 'lanternas' },
  { id: 'samurai-saltador-ouro', nome: 'Folha dourada', como: `Pule 70 bambus em ${SAMURAI}`, nivel: 3, valor: 70, jogo: 'samurai-saltador' },
  { id: 'samurai-saltador-sino', nome: 'Toque do sino', como: `Chegue ao sino do templo em ${SAMURAI}`, nivel: 4, valor: 1, jogo: 'samurai-saltador', mede: 'sino' },
  { id: 'samurai-saltador-mestre', nome: 'Mestre do bambuzal', como: `Pule 60 bambus seguidos sem cair em ${SAMURAI}`, nivel: 4, valor: 60, jogo: 'samurai-saltador', mede: 'sequencia' },
  { id: 'voo-na-costa-bronze', nome: 'Primeiro voo', como: `Faça mil pontos em ${VOO}`, nivel: 1, valor: 1000, jogo: 'voo-na-costa' },
  { id: 'voo-na-costa-centro', nome: 'Na mosca', como: `Passe no centro de 3 aros na mesma etapa de ${VOO}`, nivel: 1, valor: 3, jogo: 'voo-na-costa', mede: 'centros' },
  { id: 'voo-na-costa-limpa', nome: 'Asas inteiras', como: `Complete uma etapa de ${VOO} sem bater nem perder aro`, nivel: 2, valor: 1, jogo: 'voo-na-costa', mede: 'limpa' },
  { id: 'voo-na-costa-prata', nome: 'Vento nas asas', como: `Faça 1.700 pontos em ${VOO}`, nivel: 2, valor: 1700, jogo: 'voo-na-costa' },
  { id: 'voo-na-costa-percurso', nome: 'Costa inteira', como: `Voe o percurso completo de ${VOO}, na partida livre`, nivel: 3, valor: 1, jogo: 'voo-na-costa', mede: 'percurso' },
  { id: 'voo-na-costa-ouro', nome: 'Asa dourada', como: `Faça 2.300 pontos em ${VOO}`, nivel: 3, valor: 2300, jogo: 'voo-na-costa' },
  { id: 'voo-na-costa-mira', nome: 'Mira de harpia', como: `Passe no centro de 10 aros na mesma etapa de ${VOO}`, nivel: 4, valor: 10, jogo: 'voo-na-costa', mede: 'centros' },
  { id: 'voo-na-costa-mestre', nome: 'Dono do céu', como: `Faça 2.600 pontos em ${VOO}`, nivel: 4, valor: 2600, jogo: 'voo-na-costa' },
  { id: 'axolote-na-tinta-bronze', nome: 'Primeiro pingo', como: `Faça 300 pontos em ${AXOLOTE}`, nivel: 1, valor: 300, jogo: 'axolote-na-tinta' },
  { id: 'axolote-na-tinta-cristais', nome: 'Bolso brilhante', como: `Pegue 60 cristais na mesma partida de ${AXOLOTE}`, nivel: 1, valor: 60, jogo: 'axolote-na-tinta', mede: 'cristais' },
  { id: 'axolote-na-tinta-bichos', nome: 'Pintor de bichos', como: `Acerte 10 bichos com tinta na mesma partida de ${AXOLOTE}`, nivel: 2, valor: 10, jogo: 'axolote-na-tinta', mede: 'bichos' },
  { id: 'axolote-na-tinta-prata', nome: 'Pé na tinta', como: `Faça mil pontos em ${AXOLOTE}`, nivel: 2, valor: 1000, jogo: 'axolote-na-tinta' },
  { id: 'axolote-na-tinta-mundos', nome: 'Passaporte colorido', como: `Passe por 7 mundos na mesma partida de ${AXOLOTE}`, nivel: 3, valor: 7, jogo: 'axolote-na-tinta', mede: 'mundos' },
  { id: 'axolote-na-tinta-ouro', nome: 'Pincel dourado', como: `Faça 2.500 pontos em ${AXOLOTE}`, nivel: 3, valor: 2500, jogo: 'axolote-na-tinta' },
  { id: 'axolote-na-tinta-mira', nome: 'Arco-íris completo', como: `Acerte 30 bichos com tinta na mesma partida de ${AXOLOTE}`, nivel: 4, valor: 30, jogo: 'axolote-na-tinta', mede: 'bichos' },
  { id: 'axolote-na-tinta-mestre', nome: 'Obra viva', como: `Faça 5 mil pontos em ${AXOLOTE}`, nivel: 4, valor: 5000, jogo: 'axolote-na-tinta' },
  { id: 'bike-na-ladeira-bronze', nome: 'Primeira ladeira', como: `Faça 2.500 pontos em ${BIKE}`, nivel: 1, valor: 2500, jogo: 'bike-na-ladeira' },
  { id: 'bike-na-ladeira-estrelas', nome: 'Bolso estrelado', como: `Pegue 50 estrelas na mesma descida de ${BIKE}`, nivel: 1, valor: 50, jogo: 'bike-na-ladeira', mede: 'estrelas' },
  { id: 'bike-na-ladeira-manobras', nome: 'Mãos ao alto', como: `Faça 4 manobras na mesma descida de ${BIKE}`, nivel: 2, valor: 4, jogo: 'bike-na-ladeira', mede: 'manobras' },
  { id: 'bike-na-ladeira-prata', nome: 'Roda quente', como: `Faça 3.500 pontos em ${BIKE}`, nivel: 2, valor: 3500, jogo: 'bike-na-ladeira' },
  { id: 'bike-na-ladeira-limpa', nome: 'Sem um arranhão', como: `Chegue à praça sem cair, com 40 estrelas ou mais, em ${BIKE}`, nivel: 3, valor: 40, jogo: 'bike-na-ladeira', mede: 'limpa' },
  { id: 'bike-na-ladeira-ouro', nome: 'Rei da ladeira', como: `Faça 4.500 pontos em ${BIKE}`, nivel: 3, valor: 4500, jogo: 'bike-na-ladeira' },
  { id: 'bike-na-ladeira-ceu', nome: 'Caçador de estrelas', como: `Pegue 90 estrelas na mesma descida de ${BIKE}`, nivel: 4, valor: 90, jogo: 'bike-na-ladeira', mede: 'estrelas' },
  { id: 'bike-na-ladeira-mestre', nome: 'Festa na praça', como: `Faça 5.500 pontos em ${BIKE}`, nivel: 4, valor: 5500, jogo: 'bike-na-ladeira' },
  { id: 'rasante-na-montanha-bronze', nome: 'Primeiro salto', como: `Faça 2.200 pontos em ${RASANTE}`, nivel: 1, valor: 2200, jogo: 'rasante-na-montanha' },
  { id: 'rasante-na-montanha-aros', nome: 'Boa mira', como: `Passe por 15 aros no mesmo voo de ${RASANTE}`, nivel: 1, valor: 15, jogo: 'rasante-na-montanha', mede: 'aros' },
  { id: 'rasante-na-montanha-giros', nome: 'Parafuso', como: `Dê 10 giros no mesmo voo de ${RASANTE}`, nivel: 2, valor: 10, jogo: 'rasante-na-montanha', mede: 'giros' },
  { id: 'rasante-na-montanha-prata', nome: 'Vento no capacete', como: `Faça 3.300 pontos em ${RASANTE}`, nivel: 2, valor: 3300, jogo: 'rasante-na-montanha' },
  { id: 'rasante-na-montanha-limpo', nome: 'Nem um floco', como: `Chegue ao fim sem encostar no chão, com 20 aros ou mais, em ${RASANTE}`, nivel: 3, valor: 20, jogo: 'rasante-na-montanha', mede: 'limpo' },
  { id: 'rasante-na-montanha-ouro', nome: 'Rei da montanha', como: `Faça 4.000 pontos em ${RASANTE}`, nivel: 3, valor: 4000, jogo: 'rasante-na-montanha' },
  { id: 'rasante-na-montanha-colar', nome: 'Colar de aros', como: `Passe por 30 aros no mesmo voo de ${RASANTE}`, nivel: 4, valor: 30, jogo: 'rasante-na-montanha', mede: 'aros' },
  { id: 'rasante-na-montanha-mestre', nome: 'Asas de ouro', como: `Faça 4.500 pontos em ${RASANTE}`, nivel: 4, valor: 4500, jogo: 'rasante-na-montanha' },
  { id: 'manobras-na-neve-bronze', nome: 'Primeira neve', como: `Faça 2.100 pontos em ${NEVE}`, nivel: 1, valor: 2100, jogo: 'manobras-na-neve' },
  { id: 'manobras-na-neve-baloes', nome: 'Festa na ladeira', como: `Estoure 25 balões na mesma descida de ${NEVE}`, nivel: 1, valor: 25, jogo: 'manobras-na-neve', mede: 'baloes' },
  { id: 'manobras-na-neve-manobras', nome: 'Pé de vento', como: `Faça 5 manobras na mesma descida de ${NEVE}`, nivel: 2, valor: 5, jogo: 'manobras-na-neve', mede: 'manobras' },
  { id: 'manobras-na-neve-prata', nome: 'Pó de estrela', como: `Faça 3.000 pontos em ${NEVE}`, nivel: 2, valor: 3000, jogo: 'manobras-na-neve' },
  { id: 'manobras-na-neve-limpo', nome: 'De pé até o fim', como: `Chegue ao fim sem cair, com 8 manobras ou mais, em ${NEVE}`, nivel: 3, valor: 8, jogo: 'manobras-na-neve', mede: 'limpo' },
  { id: 'manobras-na-neve-ouro', nome: 'Dono da ladeira', como: `Faça 3.900 pontos em ${NEVE}`, nivel: 3, valor: 3900, jogo: 'manobras-na-neve' },
  { id: 'manobras-na-neve-festa', nome: 'Nenhum escapa', como: `Estoure 52 balões na mesma descida de ${NEVE}`, nivel: 4, valor: 52, jogo: 'manobras-na-neve', mede: 'baloes' },
  { id: 'manobras-na-neve-mestre', nome: 'Prancha de ouro', como: `Faça 4.600 pontos em ${NEVE}`, nivel: 4, valor: 4600, jogo: 'manobras-na-neve' },
  { id: 'desafio-1', nome: 'Topei', como: 'Vença um desafio do dia', nivel: 1, valor: 1, mede: 'vencidos' },
  { id: 'explorador', nome: 'Bom de bússola', como: 'Marque pontos em três jogos diferentes', nivel: 1, valor: 3, mede: 'jogos' },
  { id: 'dupla', nome: 'Dose dupla', como: 'Vença dois desafios no mesmo dia', nivel: 1, valor: 2, mede: 'noDia' },
  { id: 'dias-3', nome: 'Três dias', como: 'Vença desafios em três dias, seguidos ou não', nivel: 1, valor: 3, mede: 'dias' },
  { id: 'tripla', nome: 'Tarde de jogos', como: 'Vença três desafios no mesmo dia', nivel: 2, valor: 3, mede: 'noDia' },
  { id: 'desafio-10', nome: 'Já virou costume', como: 'Vença dez desafios do dia', nivel: 2, valor: 10, mede: 'vencidos' },
  { id: 'dias-7', nome: 'Semana cheia', como: 'Vença desafios em sete dias, seguidos ou não', nivel: 2, valor: 7, mede: 'dias' },
  { id: 'mes-10', nome: 'Bando reunido', como: 'Junte 10 bichos no mesmo mês', nivel: 2, valor: 10, mede: 'noMes' },
  { id: 'reencontro', nome: 'Velho amigo', como: 'Ganhe o mesmo bicho em dois meses diferentes', nivel: 2, valor: 2, mede: 'repetido' },
  { id: 'quatro', nome: 'Trevo da sorte', como: 'Vença quatro desafios no mesmo dia', nivel: 3, valor: 4, mede: 'noDia' },
  { id: 'mes-20', nome: 'Mata viva', como: 'Junte 20 bichos no mesmo mês', nivel: 3, valor: 20, mede: 'noMes' },
  { id: 'dias-30', nome: 'Trinta dias', como: 'Vença desafios em trinta dias, seguidos ou não', nivel: 3, valor: 30, mede: 'dias' },
  { id: 'desafio-50', nome: 'Meia centena', como: 'Vença 50 desafios do dia', nivel: 3, valor: 50, mede: 'vencidos' },
  { id: 'colecao', nome: 'De olho em todos', como: 'Conheça os 31 bichos, em qualquer mês', nivel: 3, valor: 31, mede: 'colecao' },
  { id: 'mes-cheio', nome: 'Página completa', como: 'Junte todos os bichos de um mês', nivel: 4, valor: 1, mede: 'mesCheio' },
  { id: 'dono', nome: 'Dono da Jogarena', como: 'Ganhe a carta Difícil de pontos em quaisquer três destes jogos: onda 20 em Defenda o Fogo, 18 mil pontos em um Drift, 16 pescadores em Resgate no Temporal, 9 mil pontos em Desenhe e Corra, 70 bambus em Samurai Saltador, 2.300 pontos em Voo na Costa, 2.500 em Axolote na Tinta, 4.500 em Bike na Ladeira, 4.000 em Rasante na Montanha ou 3.900 em Manobras na Neve', nivel: 4, valor: 3, mede: 'ouros' },
]

/** Ano, mes (1 a 12), dia do mes, tamanho do mes e a chave usada em "meses". */
export function dataDe(dia: number): { ano: number; mes: number; diaDoMes: number; tamanho: number; chave: string } {
  const d = new Date(dia * 86400000), ano = d.getUTCFullYear(), mes = d.getUTCMonth() + 1
  return { ano, mes, diaDoMes: d.getUTCDate(), tamanho: new Date(Date.UTC(ano, mes, 0)).getUTCDate(), chave: String(ano * 100 + mes) }
}
export const cartaDoDia = (dia: number) => BICHOS[dataDe(dia).diaDoMes - 1]!
/** Se o bicho (0 a 30) ja entrou no mes daquele dia. */
export const temNoMes = (g: Pick<Guardado, 'meses'>, dia: number, indice: number): boolean => ((g.meses[dataDe(dia).chave] ?? 0) >> indice & 1) === 1
export function contarMes(marcas: number, tamanho = 31): number { let n = 0; for (let i = 0; i < tamanho; i++) n += marcas >> i & 1; return n }
/** Em quantos meses o bicho foi ganho: na segunda vez a carta vira prata, na terceira ouro, na sexta lendaria. */
export const vezes = (g: Pick<Guardado, 'meses'>, indice: number): number => Object.values(g.meses).filter(m => m >> indice & 1).length
export const brilho = (n: number): '' | 'prata' | 'ouro' | 'lendária' => n >= 6 ? 'lendária' : n >= 3 ? 'ouro' : n === 2 ? 'prata' : ''
/** O bicho que o proximo desafio vencido hoje da: o do dia ou, se ele ja entrou, o ultimo que ficou para tras no mes. Nulo se nao falta nenhum. */
export function proximaCarta(g: Pick<Guardado, 'meses'>, dia: number): { id: string; nome: string; indice: number } | null {
  for (let i = dataDe(dia).diaDoMes - 1; i >= 0; i--) if (!temNoMes(g, dia, i)) return { ...BICHOS[i]!, indice: i }
  return null
}

/** Os bichos ganhos hoje, na ordem do mes. Quem ganhou antes de a lista existir, ou trouxe o progresso de outro aparelho, ve so o do dia. */
export function cartasDeHoje(g: Pick<Guardado, 'meses' | 'hoje'>, dia: number): { id: string; nome: string }[] {
  const ids: unknown = g.hoje.dia === dia ? g.hoje.cartas : null, ganhas = Array.isArray(ids) ? BICHOS.filter(b => ids.includes(b.id)) : []
  return ganhas.length ? ganhas : temNoMes(g, dia, dataDe(dia).diaDoMes - 1) ? [cartaDoDia(dia)] : []
}

/** A meta do dia e, nas corridas, de que parte da volta o carro larga (0 a 1). */
export function desafioDe(jogo: Jogo, dia: number): { meta: number; largada: number } {
  const { metas, passo, largadaMuda } = REGRAS[jogo]
  return { meta: metas[(dia + passo) % 4]!, largada: largadaMuda ? ((dia * 5 + passo) % 7) / 7 : 0 }
}
export const lerValor = (jogo: Jogo, n: number): string => jogo === 'defenda-o-fogo' ? `onda ${n}` : `${n.toLocaleString('pt-BR')} ${REGRAS[jogo].unidade[n === 1 ? 0 : 1]}`
/** No convite de um amigo para o desafio de hoje: a meta que da a carta, que nao e a marca do amigo. Vazio em outro dia. */
export function cartaNoConvite(jogo: Jogo, dia: number): string {
  if (!dia || dia !== diaDeHoje()) return ''
  const alvo = lerValor(jogo, desafioDe(jogo, dia).meta)
  return ` ${jogo === 'defenda-o-fogo' ? `Chegando à ${alvo}` : `Com ${alvo}`}, você também ganha a carta de hoje, ${cartaDoDia(dia).nome}.`
}
/** Nas telas dos jogos: o rotulo do desafio e o nome da carta ganham cor propria (telas.css). O texto nao muda. */
export function colorir(el: Element) {
  const texto = el.textContent ?? '', rotulo = /^(Desafio (de hoje|do dia|de outro dia)[:.]|Você foi desafiado!)/.exec(texto)?.[0] ?? '', resto = texto.slice(rotulo.length)
  const nome = BICHOS.map(b => b.nome).filter(n => resto.endsWith(` ${n}.`)).sort((a, b) => b.length - a.length)[0] ?? ''
  const cor = (classe: string, t: string) => Object.assign(document.createElement('span'), { className: classe, textContent: t })
  if (rotulo) el.replaceChildren(cor('rotulo', rotulo), nome ? resto.slice(0, -nome.length - 1) : resto, ...(nome ? [cor('carta', nome), '.'] : []))
}
/** A meta desta partida, para a primeira tela de cada jogo. amigo: a marca de quem desafiou, ou zero. Nulo em partida livre. */
export function metaDaPartida(jogo: Jogo, amigo: number, dia: number): { titulo: string; texto: string } | null {
  const alvo = dia ? lerValor(jogo, desafioDe(jogo, dia).meta) : '', carta = dia && dia === diaDeHoje() ? proximaCarta(carregar(), dia) : null
  if (amigo) return { titulo: jogo === 'defenda-o-fogo' ? `Passe da ${lerValor(jogo, amigo)}` : `${REGRAS[jogo].verbo[0]} mais de ${lerValor(jogo, amigo)}`, texto: `Você foi desafiado!${carta ? ` ${jogo === 'defenda-o-fogo' ? 'Na' : 'Com'} ${alvo}, ganha a carta ${carta.nome}.` : ''}` }
  if (!dia) return null
  return { titulo: `${REGRAS[jogo].verbo[0]} ${alvo}${REGRAS[jogo].largadaMuda ? ' em uma volta' : ''}`, texto: dia !== diaDeHoje() ? 'Desafio de outro dia: não dá mais carta.' : carta ? `Desafio de hoje: vale a carta ${carta.nome}.` : 'Desafio de hoje.' }
}
const paraWhatsApp = (texto: string): string => `https://wa.me/?text=${encodeURIComponent(texto)}`
/** O jogo que nao abre no celular avisa antes do endereco. */
const avisoDeAparelho = (jogo: Jogo): string => REGRAS[jogo].onde.celular ? '' : 'Abra no computador: '
/** Convite do Defenda o Fogo: a semente e o mapa. */
export const conviteDoFogo = (onda: number, semente: number): string =>
  paraWhatsApp(`Cheguei à onda ${onda} no jogo ${FOGO}. Duvido você passar! https://jogarena.pages.dev/jogar/defenda-o-fogo/#semente=${semente}&meta=${onda}`)
/** Convite dos outros jogos. Com o dia, quem recebe joga a mesma partida: o mesmo ponto da pista ou os mesmos botes. */
export function conviteDaPartida(jogo: Jogo, valor: number, dia: number | null): string {
  return paraWhatsApp(`${REGRAS[jogo].verbo[2]} ${lerValor(jogo, valor)} no jogo ${REGRAS[jogo].nome}. Duvido você passar! ${avisoDeAparelho(jogo)}https://jogarena.pages.dev/jogar/${jogo}/#meta=${valor}${dia ? `&dia=${dia}` : ''}`)
}

/** Para chamar amigos depois de entrar no ranking: o lugar de hoje e o mesmo desafio. Vale para os jogos. */
export function conviteDoRanking(jogo: Jogo, posicao: number, pontos: number, dia: number): string {
  const link = `https://jogarena.pages.dev/jogar/${jogo}/#${jogo === 'defenda-o-fogo' ? `semente=${dia}&meta=${pontos}` : `meta=${pontos}&dia=${dia}`}`
  return paraWhatsApp(`Estou em ${posicao}º lugar hoje no ranking do jogo ${REGRAS[jogo].nome}, com ${jogo === 'defenda-o-fogo' ? 'a ' : ''}${lerValor(jogo, pontos)}. Duvido você passar! ${avisoDeAparelho(jogo)}${link}`)
}

let memoria = '' // aba anonima: vale enquanto a pagina estiver aberta
const ler = (chave: string): string => { try { return localStorage.getItem(chave) ?? '' } catch { return '' } }
const gravar = (chave: string, valor: string): void => { try { localStorage.setItem(chave, valor) } catch { /* idem */ } }
/** Aceita qualquer coisa que esteja guardada: o que nao fizer sentido volta ao comeco. */
export function abrirGuardado(texto: string): Guardado {
  let g: Partial<Guardado> = {}
  try { const v: unknown = JSON.parse(texto || '{}'); if (v && typeof v === 'object') g = v as Partial<Guardado> } catch { /* estragado */ }
  const numeros = (v: unknown): number[] => Array.isArray(v) ? v.filter(n => Number.isInteger(n)) : []
  const cartas = g.cartas && typeof g.cartas === 'object' && !Array.isArray(g.cartas) ? g.cartas : {}, meses: Record<string, number> = {}
  if (g.meses && typeof g.meses === 'object') for (const [m, n] of Object.entries(g.meses)) if (/^20\d\d(0[1-9]|1[0-2])$/.test(m) && Number.isInteger(n) && n > 0 && n < 2 ** 31) meses[m] = n
  // Bicho ganho antes do album do mes entra no mes em que foi ganho.
  BICHOS.forEach((b, i) => { const dia = cartas[b.id]; if (Number.isInteger(dia) && dia! > 20000 && dia! < 60000) { const { chave } = dataDe(dia!); meses[chave] = (meses[chave] ?? 0) | 1 << i } })
  return {
    cartas, meses, dias: numeros(g.dias), vencidos: Number(g.vencidos) || 0,
    hoje: g.hoje && Array.isArray(g.hoje.jogos) ? g.hoje : { dia: 0, jogos: [] },
  }
}
const carregar = () => abrirGuardado(ler('jogarena.album') || memoria)
function salvar(g: Guardado) { memoria = JSON.stringify(g); gravar('jogarena.album', memoria) }

type Marcas = Partial<Record<Jogo, number>>
const OUROS = ['defenda-o-fogo-20', 'drift-na-serra-ouro', 'drift-no-lago-ouro', 'resgate-no-temporal-ouro', 'desenhe-e-corra-ouro', 'samurai-saltador-ouro', 'voo-na-costa-ouro', 'axolote-na-tinta-ouro', 'bike-na-ladeira-ouro', 'rasante-na-montanha-ouro', 'manobras-na-neve-ouro']
const recordes = (): Marcas => Object.fromEntries(IDS.map(j => [j, Number(ler(`${j}.recorde`)) || 0]))
/** Os numeros das conquistas que nao sao de um jogo so. */
function contas(g: Pick<Guardado, 'cartas' | 'meses' | 'dias' | 'vencidos' | 'hoje'>, r: Marcas): Record<string, number> {
  const meses = Object.entries(g.meses), cheio = ([m, n]: [string, number]) => { const t = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(4)), 0)).getUTCDate(); return contarMes(n, t) >= t }
  return { vencidos: g.vencidos, dias: g.dias.length, noDia: g.hoje.jogos.length, noMes: Math.max(0, ...meses.map(([, n]) => contarMes(n))), mesCheio: Number(meses.some(cheio)), colecao: BICHOS.filter(b => g.cartas[b.id]).length,
    repetido: Math.max(...BICHOS.map((_, i) => vezes(g, i))), jogos: IDS.filter(j => (r[j] ?? 0) > 0).length, ouros: OUROS.filter(c => g.cartas[c]).length }
}
function conquistar(g: Guardado, hoje: number, marcas: Marcas, jogo?: Jogo, feitos: Feitos = {}): string[] {
  const novas: string[] = [], todas = recordes(); for (const j of IDS) todas[j] = Math.max(todas[j]!, marcas[j] ?? 0)
  for (const c of CONQUISTAS) {
    if (g.cartas[c.id]) continue
    // As contas sao refeitas a cada carta geral: "dono" depende das que acabaram de entrar.
    const tem = !c.jogo ? contas(g, todas)[c.mede!] : !c.mede ? marcas[c.jogo] : c.jogo === jogo ? feitos[c.mede] : 0
    if (!((tem ?? 0) >= c.valor)) continue
    g.cartas[c.id] = hoje
    novas.push(c.nome)
  }
  return novas
}
/** Quanto a pessoa ja tem de uma conquista. Nulo quando so da para saber dentro da partida. */
export function andamento(c: Conquista, g: Pick<Guardado, 'cartas' | 'meses' | 'dias' | 'vencidos' | 'hoje'>, r: Marcas): number | null {
  if (g.cartas[c.id]) return c.valor
  return c.jogo ? (c.mede ? null : Math.min(c.valor, r[c.jogo] ?? 0)) : c.mede === 'noDia' || c.mede === 'mesCheio' ? null : Math.min(c.valor, contas(g, r)[c.mede!] ?? 0)
}
/** As que faltam e ja estao mais adiantadas; no comeco, as mais faceis. */
export function maisPerto(g: Pick<Guardado, 'cartas' | 'meses' | 'dias' | 'vencidos' | 'hoje'>, r: Marcas, quantas: number, semJogo?: Jogo): { c: Conquista; tem: number }[] {
  return CONQUISTAS.flatMap((c, i) => { const tem = g.cartas[c.id] || c.jogo === semJogo && semJogo ? null : andamento(c, g, r); return tem === null ? [] : [{ c, tem, i }] })
    .sort((a, b) => b.tem / b.c.valor - a.tem / a.c.valor || a.c.nivel - b.c.nivel || a.i - b.i).slice(0, quantas).map(({ c, tem }) => ({ c, tem }))
}
/** Fim da partida (ou de uma onda). dia: o do desafio, ou null em partida livre. feitos: o que mais aconteceu na partida. Devolve o que a pessoa acabou de ganhar. */
export function registrar(jogo: Jogo, valor: number, dia: number | null, feitos: Feitos = {}): Resultado {
  const g = carregar(), novas: string[] = [], meta = dia ? desafioDe(jogo, dia).meta : 0, venceu = meta > 0 && valor >= meta
  if (dia) {
    const [d, melhor] = ler(`${jogo}.desafio`).split(':').map(Number)
    if (d !== dia || !(melhor! >= valor)) gravar(`${jogo}.desafio`, `${dia}:${valor}`)
    if (venceu) {
      if (g.hoje.dia !== dia) g.hoje = { dia, jogos: [] }
      if (!g.dias.includes(dia)) g.dias = [...g.dias, dia].slice(-60)
      if (!g.hoje.jogos.includes(jogo)) {
        g.hoje.jogos.push(jogo); g.vencidos++
        const carta = proximaCarta(g, dia)
        if (carta) {
          g.hoje.cartas = [...cartasDeHoje(g, dia).map(c => c.id), carta.id]
          const { chave } = dataDe(dia); g.meses[chave] = (g.meses[chave] ?? 0) | 1 << carta.indice; g.cartas[carta.id] ??= dia
          const b = brilho(vezes(g, carta.indice)); novas.push(b ? `${carta.nome} (${b})` : carta.nome)
        }
      }
    }
  }
  novas.push(...conquistar(g, dia ?? diaDeHoje(), { [jogo]: valor }, jogo, feitos))
  if (novas.length || venceu) salvar(g)
  return { novas, meta, venceu }
}
/** Para quem ja tinha recorde antes das cartas. Devolve verdadeiro se algo mudou. */
export function conferirRecordes(): boolean {
  const g = carregar(), novas = conquistar(g, diaDeHoje(), recordes())
  if (novas.length) salvar(g)
  return novas.length > 0
}
/** Para o "Continue jogando" da pagina inicial. */
export const comecou = (jogo: Jogo): void => gravar('jogarena.ultimo', jogo)

/** O que dizer no resultado; vazio quando nao ha novidade. */
export function fraseDoResultado(jogo: Jogo, r: Resultado): string {
  const partes: string[] = []
  if (r.meta) partes.push(r.venceu ? 'Você venceu o desafio de hoje!' : `Para vencer o desafio de hoje, ${REGRAS[jogo].verbo[0].toLowerCase()} ${lerValor(jogo, r.meta)}.`)
  if (r.novas.length) partes.push(`${r.novas.length > 1 ? 'Cartas novas' : 'Carta nova'}: ${r.novas.length > 4 ? `${r.novas.slice(0, 3).join(', ')} e mais ${r.novas.length - 3}` : r.novas.join(', ')}.`)
  return partes.join(' ')
}
