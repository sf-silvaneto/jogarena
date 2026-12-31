// Desafios do dia, cartas e conquistas. O site, os jogos e os testes usam este mesmo arquivo; por isso ele so importa o cadastro
// (o Defenda o Fogo recebe uma copia sem os tipos, na montagem). Fica tudo no aparelho.
// Album do mes: cada dia do mes tem o seu bicho, e cada bicho entra uma vez por mes. Nada e sorteado nem se perde por faltar:
// a carta e surpresa ate ser ganha, e o segundo desafio vencido no dia recupera um bicho que ficou para tras. Os outros do dia nao dao bicho.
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
/** O que cada jogo conta alem da marca: o "feitos" de cada src/jogo.ts diz quais sao. Ponto so vale para uma conquista por jogo, a do nivel Dificil; as outras sao coisas que acontecem na partida. */
export type Feitos = Record<string, number>
/** Conquistas que sairam em dezembro de 2026, quando as de pontos deram lugar a feitos. Ninguem ganha mais, mas quem ja tinha continua com a peca (o "antes" de avatar.ts). */
export const APOSENTADAS = ['defenda-o-fogo-5', 'defenda-o-fogo-10', 'defenda-o-fogo-abates', 'defenda-o-fogo-30', 'drift-na-serra-bronze', 'drift-na-serra-prata', 'drift-na-serra-mestre', 'drift-no-lago-bronze', 'drift-no-lago-prata', 'drift-no-lago-mestre', 'resgate-no-temporal-bronze', 'resgate-no-temporal-prata', 'resgate-no-temporal-lenda', 'desenhe-e-corra-bronze', 'desenhe-e-corra-prata', 'samurai-saltador-bronze', 'samurai-saltador-prata', 'samurai-saltador-mestre', 'voo-na-costa-bronze', 'voo-na-costa-prata', 'voo-na-costa-mestre', 'axolote-na-tinta-bronze', 'axolote-na-tinta-prata', 'axolote-na-tinta-mestre', 'bike-na-ladeira-bronze', 'bike-na-ladeira-prata', 'bike-na-ladeira-mestre', 'rasante-na-montanha-bronze', 'rasante-na-montanha-prata', 'rasante-na-montanha-mestre', 'manobras-na-neve-bronze', 'manobras-na-neve-prata', 'manobras-na-neve-mestre']
const FOGO = REGRAS['defenda-o-fogo'].nome, SERRA = REGRAS['drift-na-serra'].nome, LAGO = REGRAS['drift-no-lago'].nome, TEMPORAL = REGRAS['resgate-no-temporal'].nome, DESENHE = REGRAS['desenhe-e-corra'].nome, SAMURAI = REGRAS['samurai-saltador'].nome, VOO = REGRAS['voo-na-costa'].nome, AXOLOTE = REGRAS['axolote-na-tinta'].nome, BIKE = REGRAS['bike-na-ladeira'].nome, RASANTE = REGRAS['rasante-na-montanha'].nome, NEVE = REGRAS['manobras-na-neve'].nome, KART = REGRAS['kart-dos-bichos'].nome, RALI = REGRAS['rali-na-chuva'].nome, ROBOS = REGRAS['robos-no-subsolo'].nome, FAROL = REGRAS['do-lago-ao-farol'].nome, CANION = REGRAS['saltos-no-canion'].nome, DUELO = REGRAS['duelo-de-dragoes'].nome, ILHA = REGRAS['vida-na-ilha'].nome, PESCA = REGRAS['pesca-em-alto-mar'].nome, MOTO = REGRAS['moto-a-mil'].nome, MONSTRO = REGRAS['monstro-guloso'].nome, SINUCA = REGRAS['sinuca-do-caramelo'].nome, BASQUETE = REGRAS['basquete-no-terraco'].nome, GOLFE = REGRAS['golfe-das-capivaras'].nome, TRINCA = REGRAS['trinca-do-toto'].nome, PULA = REGRAS['pula-pula-nas-nuvens'].nome, SKATE = REGRAS['skate-no-expediente'].nome, PEDRA = REGRAS['pedra-no-rio'].nome, PINGUE = REGRAS['pingue-pongue-relampago'].nome, SAPO = REGRAS['sapo-estagiario'].nome, CATA = REGRAS['cata-certo'].nome, XADREZ = REGRAS['xadrez-de-caderno'].nome, REI = REGRAS['rei-cansado'].nome
export const CONQUISTAS: Conquista[] = [
  { id: 'defenda-o-fogo-torres', nome: 'Muralha completa', como: `Construa os quatro tipos de torre na mesma partida de ${FOGO}`, nivel: 1, valor: 4, jogo: 'defenda-o-fogo', mede: 'torres' },
  { id: 'defenda-o-fogo-chefe', nome: 'Tombo de chefe', como: `Derrote um chefe em ${FOGO}`, nivel: 1, valor: 1, jogo: 'defenda-o-fogo', mede: 'chefes' },
  { id: 'defenda-o-fogo-voadores', nome: 'Céu limpo', como: `Derrube 25 monstros voadores na mesma partida de ${FOGO}`, nivel: 2, valor: 25, jogo: 'defenda-o-fogo', mede: 'voadores' },
  { id: 'defenda-o-fogo-maximas', nome: 'Torre de mestre', como: `Leve três torres ao nível máximo na mesma partida de ${FOGO}`, nivel: 2, valor: 3, jogo: 'defenda-o-fogo', mede: 'maximas' },
  { id: 'defenda-o-fogo-20', nome: 'Fogo que não apaga', como: `Chegue à onda 20 em ${FOGO}`, nivel: 3, valor: 20, jogo: 'defenda-o-fogo' },
  { id: 'defenda-o-fogo-intacto', nome: 'Lampião inteiro', como: `Passe as 5 primeiras ondas de ${FOGO} sem deixar nenhum monstro chegar ao fogo`, nivel: 3, valor: 5, jogo: 'defenda-o-fogo', mede: 'limpas' },
  { id: 'defenda-o-fogo-chefes', nome: 'Três cabeças', como: `Derrote 3 chefes na mesma partida de ${FOGO}`, nivel: 3, valor: 3, jogo: 'defenda-o-fogo', mede: 'chefes' },
  { id: 'defenda-o-fogo-reinos', nome: 'Cinco reinos', como: `Derrote os chefes dos cinco mapas na mesma partida de ${FOGO}`, nivel: 4, valor: 5, jogo: 'defenda-o-fogo', mede: 'chefes' },
  { id: 'drift-na-serra-volta', nome: 'Bandeirada', como: `Complete uma volta em ${SERRA}`, nivel: 1, valor: 1, jogo: 'drift-na-serra', mede: 'volta' },
  { id: 'drift-na-serra-nitro', nome: 'Pé no nitro', como: `Solte o nitro no meio de uma derrapada em ${SERRA}`, nivel: 1, valor: 1, jogo: 'drift-na-serra', mede: 'nitro' },
  { id: 'drift-na-serra-combo', nome: 'Zigue-zague', como: `Emende derrapadas até o x3 em ${SERRA}`, nivel: 2, valor: 3, jogo: 'drift-na-serra', mede: 'combo' },
  { id: 'drift-na-serra-ponte', nome: 'Ponte de lado', como: `Derrape 20 metros em cima das pontes de ${SERRA}, na mesma volta`, nivel: 2, valor: 20, jogo: 'drift-na-serra', mede: 'ponte' },
  { id: 'drift-na-serra-metros', nome: 'Pneu fumegante', como: `Derrape mil metros em uma volta de ${SERRA}`, nivel: 3, valor: 1000, jogo: 'drift-na-serra', mede: 'metros' },
  { id: 'drift-na-serra-longa', nome: 'Curva inteira', como: `Segure uma derrapada só por 80 metros em ${SERRA}`, nivel: 3, valor: 80, jogo: 'drift-na-serra', mede: 'seguida' },
  { id: 'drift-na-serra-ouro', nome: 'Ouro na serra', como: `Faça 18 mil pontos em ${SERRA}`, nivel: 3, valor: 18000, jogo: 'drift-na-serra' },
  { id: 'drift-na-serra-emendas', nome: 'Rei do zigue-zague', como: `Troque de lado 8 vezes sem perder a derrapada em ${SERRA}`, nivel: 4, valor: 8, jogo: 'drift-na-serra', mede: 'emendas' },
  { id: 'drift-no-lago-volta', nome: 'Passeio no lago', como: `Complete uma volta em ${LAGO}`, nivel: 1, valor: 1, jogo: 'drift-no-lago', mede: 'volta' },
  { id: 'drift-no-lago-angulo', nome: 'Janela na frente', como: `Deixe o carro a 45 graus em ${LAGO}`, nivel: 1, valor: 45, jogo: 'drift-no-lago', mede: 'angulo' },
  { id: 'drift-no-lago-combo', nome: 'Dança das pétalas', como: `Emende derrapadas até o x3 em ${LAGO}`, nivel: 2, valor: 3, jogo: 'drift-no-lago', mede: 'combo' },
  { id: 'drift-no-lago-alameda', nome: 'Alameda das cerejeiras', como: `Derrape 40 metros na alameda das cerejeiras de ${LAGO}`, nivel: 2, valor: 40, jogo: 'drift-no-lago', mede: 'lugar' },
  { id: 'drift-no-lago-limpa', nome: 'Sem um arranhão', como: `Complete a volta de ${LAGO} com 4 mil pontos, sem bater nem voltar para a pista`, nivel: 3, valor: 4000, jogo: 'drift-no-lago', mede: 'limpa' },
  { id: 'drift-no-lago-ponte', nome: 'Ponte sobre o rio', como: `Derrape 40 metros em cima das pontes de ${LAGO}, na mesma volta`, nivel: 3, valor: 40, jogo: 'drift-no-lago', mede: 'ponte' },
  { id: 'drift-no-lago-ouro', nome: 'Ouro no lago', como: `Faça 18 mil pontos em ${LAGO}`, nivel: 3, valor: 18000, jogo: 'drift-no-lago' },
  { id: 'drift-no-lago-triplo', nome: 'Dono do x3', como: `Derrape 500 metros com o x3 aceso em uma volta de ${LAGO}`, nivel: 4, valor: 500, jogo: 'drift-no-lago', mede: 'triplo' },
  { id: 'resgate-no-temporal-primeiro', nome: 'Luz do farol', como: `Traga alguém do mar até o farol em ${TEMPORAL}`, nivel: 1, valor: 1, jogo: 'resgate-no-temporal', mede: 'viagens' },
  { id: 'resgate-no-temporal-cheio', nome: 'Barco cheio', como: `Leve 4 pescadores de uma só vez em ${TEMPORAL}`, nivel: 1, valor: 1, jogo: 'resgate-no-temporal', mede: 'cheias' },
  { id: 'resgate-no-temporal-triz', nome: 'Por um triz', como: `Alcance um bote com menos de 8 segundos de espera em ${TEMPORAL}`, nivel: 2, valor: 1, jogo: 'resgate-no-temporal', mede: 'triz' },
  { id: 'resgate-no-temporal-tarde', nome: 'Em cima da hora', como: `Entregue alguém no farol com menos de 10 segundos no relógio em ${TEMPORAL}`, nivel: 2, valor: 1, jogo: 'resgate-no-temporal', mede: 'noFim' },
  { id: 'resgate-no-temporal-frota', nome: 'Lotação total', como: `Encha o barco e volte ao farol 3 vezes na mesma partida de ${TEMPORAL}`, nivel: 3, valor: 3, jogo: 'resgate-no-temporal', mede: 'cheias' },
  { id: 'resgate-no-temporal-longe', nome: 'Mar aberto', como: `Alcance dois botes a mais de 280 metros do farol na mesma partida de ${TEMPORAL}`, nivel: 3, valor: 2, jogo: 'resgate-no-temporal', mede: 'longe' },
  { id: 'resgate-no-temporal-ouro', nome: 'Dono do temporal', como: `Leve 16 pescadores ao farol em ${TEMPORAL}`, nivel: 3, valor: 16, jogo: 'resgate-no-temporal' },
  { id: 'resgate-no-temporal-cinco', nome: 'Uma frota em um barco', como: `Encha o barco e volte ao farol 5 vezes na mesma partida de ${TEMPORAL}`, nivel: 4, valor: 5, jogo: 'resgate-no-temporal', mede: 'cheias' },
  { id: 'desenhe-e-corra-traco', nome: 'Primeiro traço', como: `Termine uma corrida em uma pista que você desenhou em ${DESENHE}`, nivel: 1, valor: 1, jogo: 'desenhe-e-corra', mede: 'propria' },
  { id: 'desenhe-e-corra-passou', nome: 'Tchau, rival', como: `Ultrapasse dois carros na mesma corrida de ${DESENHE}`, nivel: 1, valor: 2, jogo: 'desenhe-e-corra', mede: 'passados' },
  { id: 'desenhe-e-corra-ponte', nome: 'Por cima e por baixo', como: `Termine uma corrida em uma pista com ponte em ${DESENHE}`, nivel: 2, valor: 1, jogo: 'desenhe-e-corra', mede: 'ponte' },
  { id: 'desenhe-e-corra-volta', nome: 'Volta mais rápida', como: `Termine uma corrida de ${DESENHE} com a volta mais rápida de todos`, nivel: 2, valor: 1, jogo: 'desenhe-e-corra', mede: 'maisRapida' },
  { id: 'desenhe-e-corra-limpa', nome: 'Dentro da linha', como: `Termine uma corrida de ${DESENHE} sem sair da pista`, nivel: 3, valor: 1, jogo: 'desenhe-e-corra', mede: 'limpa' },
  { id: 'desenhe-e-corra-venceu', nome: 'Primeiro da folha', como: `Passe os sete rivais em uma corrida de ${DESENHE}`, nivel: 3, valor: 1, jogo: 'desenhe-e-corra', mede: 'venceu' },
  { id: 'desenhe-e-corra-ouro', nome: 'Nota dez', como: `Faça 9 mil pontos em ${DESENHE}`, nivel: 3, valor: 9000, jogo: 'desenhe-e-corra' },
  { id: 'desenhe-e-corra-craque', nome: 'Obra-prima', como: `Passe os sete rivais no ritmo Craque em ${DESENHE}`, nivel: 4, valor: 1, jogo: 'desenhe-e-corra', mede: 'craque' },
  { id: 'samurai-saltador-lanterna', nome: 'Luz cortada', como: `Corte uma lanterna em ${SAMURAI}`, nivel: 1, valor: 1, jogo: 'samurai-saltador', mede: 'lanternas' },
  { id: 'samurai-saltador-cerca', nome: 'Cerca cortada', como: `Corte uma cerca de bambu com a espada em ${SAMURAI}`, nivel: 1, valor: 1, jogo: 'samurai-saltador', mede: 'cercas' },
  { id: 'samurai-saltador-seguidos', nome: 'Meias secas', como: `Pule 20 bambus seguidos sem cair em ${SAMURAI}`, nivel: 2, valor: 20, jogo: 'samurai-saltador', mede: 'sequencia' },
  { id: 'samurai-saltador-tambor', nome: 'Som de tambor', como: `Pule em cima do tambor e voe alto em ${SAMURAI}`, nivel: 2, valor: 1, jogo: 'samurai-saltador', mede: 'tambores' },
  { id: 'samurai-saltador-fio', nome: 'Fio da espada', como: `Corte 5 lanternas na mesma partida de ${SAMURAI}`, nivel: 3, valor: 5, jogo: 'samurai-saltador', mede: 'lanternas' },
  { id: 'samurai-saltador-ouro', nome: 'Folha dourada', como: `Pule 70 bambus em ${SAMURAI}`, nivel: 3, valor: 70, jogo: 'samurai-saltador' },
  { id: 'samurai-saltador-sino', nome: 'Toque do sino', como: `Chegue ao sino do templo em ${SAMURAI}`, nivel: 4, valor: 1, jogo: 'samurai-saltador', mede: 'sino' },
  { id: 'samurai-saltador-panda', nome: 'Carona do panda', como: `Pule em cima de um panda em ${SAMURAI}`, nivel: 3, valor: 1, jogo: 'samurai-saltador', mede: 'pandas' },
  { id: 'voo-na-costa-seis', nome: 'Fila de aros', como: `Passe por 6 aros seguidos em ${VOO}`, nivel: 1, valor: 6, jogo: 'voo-na-costa', mede: 'seguidos' },
  { id: 'voo-na-costa-centro', nome: 'Na mosca', como: `Passe no centro de 3 aros na mesma etapa de ${VOO}`, nivel: 1, valor: 3, jogo: 'voo-na-costa', mede: 'centros' },
  { id: 'voo-na-costa-limpa', nome: 'Asas inteiras', como: `Complete uma etapa de ${VOO} sem bater nem perder aro`, nivel: 2, valor: 1, jogo: 'voo-na-costa', mede: 'limpa' },
  { id: 'voo-na-costa-baixo', nome: 'Barriga na água', como: `Voe 8 segundos seguidos a menos de 25 metros do chão ou do mar em ${VOO}`, nivel: 2, valor: 8, jogo: 'voo-na-costa', mede: 'baixo' },
  { id: 'voo-na-costa-percurso', nome: 'Costa inteira', como: `Voe o percurso completo de ${VOO}, na partida livre`, nivel: 3, valor: 1, jogo: 'voo-na-costa', mede: 'percurso' },
  { id: 'voo-na-costa-ouro', nome: 'Asa dourada', como: `Faça 2.300 pontos em ${VOO}`, nivel: 3, valor: 2300, jogo: 'voo-na-costa' },
  { id: 'voo-na-costa-mira', nome: 'Mira de harpia', como: `Passe no centro de 10 aros na mesma etapa de ${VOO}`, nivel: 4, valor: 10, jogo: 'voo-na-costa', mede: 'centros' },
  { id: 'voo-na-costa-jato', nome: 'Piloto de jato', como: `Termine uma etapa de ${VOO} com o jato, passando por 9 aros ou mais`, nivel: 3, valor: 9, jogo: 'voo-na-costa', mede: 'jato' },
  { id: 'axolote-na-tinta-mundo', nome: 'Mundo novo', como: `Chegue ao segundo mundo na mesma partida de ${AXOLOTE}`, nivel: 1, valor: 2, jogo: 'axolote-na-tinta', mede: 'mundos' },
  { id: 'axolote-na-tinta-cristais', nome: 'Bolso brilhante', como: `Pegue 60 cristais na mesma partida de ${AXOLOTE}`, nivel: 1, valor: 60, jogo: 'axolote-na-tinta', mede: 'cristais' },
  { id: 'axolote-na-tinta-bichos', nome: 'Pintor de bichos', como: `Acerte 10 bichos com tinta na mesma partida de ${AXOLOTE}`, nivel: 2, valor: 10, jogo: 'axolote-na-tinta', mede: 'bichos' },
  { id: 'axolote-na-tinta-planadores', nome: 'Asa pintada', como: `Acerte 4 bichos voadores com tinta na mesma partida de ${AXOLOTE}`, nivel: 2, valor: 4, jogo: 'axolote-na-tinta', mede: 'planadores' },
  { id: 'axolote-na-tinta-mundos', nome: 'Passaporte colorido', como: `Passe por 7 mundos na mesma partida de ${AXOLOTE}`, nivel: 3, valor: 7, jogo: 'axolote-na-tinta', mede: 'mundos' },
  { id: 'axolote-na-tinta-ouro', nome: 'Pincel dourado', como: `Faça 2.500 pontos em ${AXOLOTE}`, nivel: 3, valor: 2500, jogo: 'axolote-na-tinta' },
  { id: 'axolote-na-tinta-mira', nome: 'Arco-íris completo', como: `Acerte 30 bichos com tinta na mesma partida de ${AXOLOTE}`, nivel: 4, valor: 30, jogo: 'axolote-na-tinta', mede: 'bichos' },
  { id: 'axolote-na-tinta-certos', nome: 'Pontaria de pintor', como: `Acerte 12 tiros de tinta seguidos em ${AXOLOTE}, sem errar nenhum`, nivel: 3, valor: 12, jogo: 'axolote-na-tinta', mede: 'certos' },
  { id: 'bike-na-ladeira-praca', nome: 'Chegada na praça', como: `Desça até a praça em ${BIKE}`, nivel: 1, valor: 1, jogo: 'bike-na-ladeira', mede: 'chegou' },
  { id: 'bike-na-ladeira-estrelas', nome: 'Bolso estrelado', como: `Pegue 50 estrelas na mesma descida de ${BIKE}`, nivel: 1, valor: 50, jogo: 'bike-na-ladeira', mede: 'estrelas' },
  { id: 'bike-na-ladeira-manobras', nome: 'Mãos ao alto', como: `Faça 4 manobras na mesma descida de ${BIKE}`, nivel: 2, valor: 4, jogo: 'bike-na-ladeira', mede: 'manobras' },
  { id: 'bike-na-ladeira-ar', nome: 'Um segundo no céu', como: `Fique um segundo inteiro no ar em um salto de ${BIKE}`, nivel: 2, valor: 1, jogo: 'bike-na-ladeira', mede: 'ar' },
  { id: 'bike-na-ladeira-limpa', nome: 'Sem um arranhão', como: `Chegue à praça sem cair, com 40 estrelas ou mais, em ${BIKE}`, nivel: 3, valor: 40, jogo: 'bike-na-ladeira', mede: 'limpa' },
  { id: 'bike-na-ladeira-ouro', nome: 'Rei da ladeira', como: `Faça 4.500 pontos em ${BIKE}`, nivel: 3, valor: 4500, jogo: 'bike-na-ladeira' },
  { id: 'bike-na-ladeira-ceu', nome: 'Caçador de estrelas', como: `Pegue 90 estrelas na mesma descida de ${BIKE}`, nivel: 4, valor: 90, jogo: 'bike-na-ladeira', mede: 'estrelas' },
  { id: 'bike-na-ladeira-saltos', nome: 'Nenhum salto à toa', como: `Faça uma manobra em todos os saltos de uma descida de ${BIKE}, com 3 saltos ou mais`, nivel: 3, valor: 3, jogo: 'bike-na-ladeira', mede: 'enfeitados' },
  { id: 'rasante-na-montanha-pouso', nome: 'Paraquedas aberto', como: `Voe até o fim da montanha em ${RASANTE}`, nivel: 1, valor: 1, jogo: 'rasante-na-montanha', mede: 'chegou' },
  { id: 'rasante-na-montanha-aros', nome: 'Boa mira', como: `Passe por 15 aros no mesmo voo de ${RASANTE}`, nivel: 1, valor: 15, jogo: 'rasante-na-montanha', mede: 'aros' },
  { id: 'rasante-na-montanha-giros', nome: 'Parafuso', como: `Dê 10 giros no mesmo voo de ${RASANTE}`, nivel: 2, valor: 10, jogo: 'rasante-na-montanha', mede: 'giros' },
  { id: 'rasante-na-montanha-rente', nome: 'Colado na neve', como: `Voe 6 segundos seguidos rente ao chão em ${RASANTE}`, nivel: 2, valor: 6, jogo: 'rasante-na-montanha', mede: 'rente' },
  { id: 'rasante-na-montanha-limpo', nome: 'Nem um floco', como: `Chegue ao fim sem encostar no chão, com 20 aros ou mais, em ${RASANTE}`, nivel: 3, valor: 20, jogo: 'rasante-na-montanha', mede: 'limpo' },
  { id: 'rasante-na-montanha-ouro', nome: 'Rei da montanha', como: `Faça 4.000 pontos em ${RASANTE}`, nivel: 3, valor: 4000, jogo: 'rasante-na-montanha' },
  { id: 'rasante-na-montanha-colar', nome: 'Colar de aros', como: `Passe por 30 aros no mesmo voo de ${RASANTE}`, nivel: 4, valor: 30, jogo: 'rasante-na-montanha', mede: 'aros' },
  { id: 'rasante-na-montanha-agulhas', nome: 'Entre as agulhas', como: `Chegue ao fim do Passo das Agulhas, o caminho mais estreito de ${RASANTE}, com 12 aros ou mais`, nivel: 3, valor: 12, jogo: 'rasante-na-montanha', mede: 'agulhas' },
  { id: 'manobras-na-neve-volta', nome: 'Volta inteira', como: `Dê uma volta inteira no ar, com pouso de pé, em ${NEVE}`, nivel: 1, valor: 360, jogo: 'manobras-na-neve', mede: 'giro' },
  { id: 'manobras-na-neve-baloes', nome: 'Festa na ladeira', como: `Estoure 25 balões na mesma descida de ${NEVE}`, nivel: 1, valor: 25, jogo: 'manobras-na-neve', mede: 'baloes' },
  { id: 'manobras-na-neve-manobras', nome: 'Pé de vento', como: `Faça 5 manobras na mesma descida de ${NEVE}`, nivel: 2, valor: 5, jogo: 'manobras-na-neve', mede: 'manobras' },
  { id: 'manobras-na-neve-mortal', nome: 'De ponta-cabeça', como: `Acerte um mortal em ${NEVE}`, nivel: 2, valor: 1, jogo: 'manobras-na-neve', mede: 'mortais' },
  { id: 'manobras-na-neve-limpo', nome: 'De pé até o fim', como: `Chegue ao fim sem cair, com 8 manobras ou mais, em ${NEVE}`, nivel: 3, valor: 8, jogo: 'manobras-na-neve', mede: 'limpo' },
  { id: 'manobras-na-neve-ouro', nome: 'Dono da ladeira', como: `Faça 3.900 pontos em ${NEVE}`, nivel: 3, valor: 3900, jogo: 'manobras-na-neve' },
  { id: 'manobras-na-neve-festa', nome: 'Nenhum escapa', como: `Estoure 52 balões na mesma descida de ${NEVE}`, nivel: 4, valor: 52, jogo: 'manobras-na-neve', mede: 'baloes' },
  { id: 'manobras-na-neve-duplo', nome: 'Mortal duplo', como: `Acerte dois mortais no mesmo salto de ${NEVE}`, nivel: 3, valor: 2, jogo: 'manobras-na-neve', mede: 'mortais' },
  { id: 'kart-dos-bichos-turbos', nome: 'Pé no turbo', como: `Solte 4 turbos de derrapagem na mesma corrida de ${KART}`, nivel: 1, valor: 4, jogo: 'kart-dos-bichos', mede: 'turbos' },
  { id: 'kart-dos-bichos-acertos', nome: 'Olha a jaca!', como: `Acerte um rival com um objeto em ${KART}`, nivel: 1, valor: 1, jogo: 'kart-dos-bichos', mede: 'acertos' },
  { id: 'kart-dos-bichos-podio', nome: 'Foto do pódio', como: `Chegue entre os três primeiros em ${KART}`, nivel: 2, valor: 5, jogo: 'kart-dos-bichos', mede: 'rivais' },
  { id: 'kart-dos-bichos-largada', nome: 'Largada perfeita', como: `Acelere na hora certa da contagem e largue com turbo em ${KART}`, nivel: 2, valor: 1, jogo: 'kart-dos-bichos', mede: 'largada' },
  { id: 'kart-dos-bichos-vitoria', nome: 'Rei da pista', como: `Vença uma corrida de ${KART}`, nivel: 3, valor: 1, jogo: 'kart-dos-bichos', mede: 'vitoria' },
  { id: 'kart-dos-bichos-ouro', nome: 'Capacete de ouro', como: `Faça 5.000 pontos em ${KART}`, nivel: 3, valor: 5000, jogo: 'kart-dos-bichos' },
  { id: 'kart-dos-bichos-ileso', nome: 'Ninguém me pega', como: `Vença sem ser atingido em ${KART}`, nivel: 3, valor: 1, jogo: 'kart-dos-bichos', mede: 'ileso' },
  { id: 'kart-dos-bichos-semajuda', nome: 'Só no volante', como: `Vença sem usar objetos e sem ser atingido em ${KART}`, nivel: 4, valor: 1, jogo: 'kart-dos-bichos', mede: 'semajuda' },
  { id: 'rali-na-chuva-chegada', nome: 'Fim da estrada', como: `Chegue ao fim da estrada em ${RALI}`, nivel: 1, valor: 1, jogo: 'rali-na-chuva', mede: 'chegou' },
  { id: 'rali-na-chuva-curvas', nome: 'Boa leitura', como: `Faça 8 curvas limpas na mesma corrida de ${RALI}`, nivel: 1, valor: 8, jogo: 'rali-na-chuva', mede: 'curvas' },
  { id: 'rali-na-chuva-veloz', nome: 'Pé embaixo', como: `Passe de 140 km/h em ${RALI}`, nivel: 2, valor: 140, jogo: 'rali-na-chuva', mede: 'rapido' },
  { id: 'rali-na-chuva-seguidas', nome: 'No ritmo do copiloto', como: `Faça 8 curvas limpas seguidas em ${RALI}`, nivel: 2, valor: 8, jogo: 'rali-na-chuva', mede: 'seguidas' },
  { id: 'rali-na-chuva-noite', nome: 'Farol aceso', como: `Chegue na Serra ao Anoitecer sem voltar à estrada nenhuma vez em ${RALI}`, nivel: 3, valor: 1, jogo: 'rali-na-chuva', mede: 'noite' },
  { id: 'rali-na-chuva-ouro', nome: 'Troféu na chuva', como: `Faça 7.000 pontos em ${RALI}`, nivel: 3, valor: 7000, jogo: 'rali-na-chuva' },
  { id: 'rali-na-chuva-semajuda', nome: 'Só no braço', como: `Faça 14 curvas limpas com a ajuda desligada em ${RALI}`, nivel: 3, valor: 14, jogo: 'rali-na-chuva', mede: 'semajuda' },
  { id: 'rali-na-chuva-perfeita', nome: 'Estrada perfeita', como: `Chegue com todas as curvas limpas em ${RALI}`, nivel: 4, valor: 1, jogo: 'rali-na-chuva', mede: 'perfeita' },
  { id: 'robos-no-subsolo-descida', nome: 'Primeiro elevador', como: `Chegue ao andar 2 em ${ROBOS}`, nivel: 1, valor: 2, jogo: 'robos-no-subsolo', mede: 'andar' },
  { id: 'robos-no-subsolo-sequencia', nome: 'Um atrás do outro', como: `Destrua 10 robôs em sequência em ${ROBOS}`, nivel: 1, valor: 10, jogo: 'robos-no-subsolo', mede: 'sequencia' },
  { id: 'robos-no-subsolo-choque', nome: 'Água e Raio', como: `Acerte 5 robôs molhados com um só Raio em ${ROBOS}`, nivel: 2, valor: 5, jogo: 'robos-no-subsolo', mede: 'choque' },
  { id: 'robos-no-subsolo-intactas', nome: 'Sem um arranhão', como: `Limpe 4 salas sem levar dano na mesma partida de ${ROBOS}`, nivel: 2, valor: 4, jogo: 'robos-no-subsolo', mede: 'intactas' },
  { id: 'robos-no-subsolo-guardiao', nome: 'Eco da Matriarca', como: `Derrote o guardião do andar 3 em ${ROBOS}`, nivel: 3, valor: 1, jogo: 'robos-no-subsolo', mede: 'guardioes' },
  { id: 'robos-no-subsolo-descarga', nome: 'Sala inteira', como: `Acerte 8 robôs com uma só Descarga em ${ROBOS}`, nivel: 3, valor: 8, jogo: 'robos-no-subsolo', mede: 'descarga' },
  { id: 'robos-no-subsolo-ouro', nome: 'Lenda do subsolo', como: `Faça 25.000 pontos em ${ROBOS}`, nivel: 3, valor: 25000, jogo: 'robos-no-subsolo' },
  { id: 'robos-no-subsolo-matriarca', nome: 'Fim da Matriarca', como: `Desça os nove andares e derrote a Matriarca em ${ROBOS}`, nivel: 4, valor: 1, jogo: 'robos-no-subsolo', mede: 'nucleo' },
  { id: 'do-lago-ao-farol-chegada', nome: 'Fim do trecho', como: `Chegue ao fim de uma corrida em ${FAROL}`, nivel: 1, valor: 1, jogo: 'do-lago-ao-farol', mede: 'chegou' },
  { id: 'do-lago-ao-farol-cabine', nome: 'Mãos no volante', como: `Termine uma corrida vendo de dentro do carro em ${FAROL}`, nivel: 1, valor: 1, jogo: 'do-lago-ao-farol', mede: 'cabine' },
  { id: 'do-lago-ao-farol-podio', nome: 'Entre os três', como: `Chegue entre os três primeiros em ${FAROL}`, nivel: 2, valor: 1, jogo: 'do-lago-ao-farol', mede: 'podio' },
  { id: 'do-lago-ao-farol-limpa', nome: 'Lataria inteira', como: `Termine uma corrida sem bater em ${FAROL}`, nivel: 2, valor: 1, jogo: 'do-lago-ao-farol', mede: 'limpa' },
  { id: 'do-lago-ao-farol-vitoria', nome: 'Primeiro na vila', como: `Vença uma corrida em ${FAROL}`, nivel: 3, valor: 1, jogo: 'do-lago-ao-farol', mede: 'vitoria' },
  { id: 'do-lago-ao-farol-chuva', nome: 'Pódio molhado', como: `Chegue entre os três primeiros na chuva em ${FAROL}`, nivel: 3, valor: 1, jogo: 'do-lago-ao-farol', mede: 'chuva' },
  { id: 'do-lago-ao-farol-ouro', nome: 'Lenda da serra', como: `Faça 8.000 pontos em ${FAROL}`, nivel: 3, valor: 8000, jogo: 'do-lago-ao-farol' },
  { id: 'do-lago-ao-farol-farol', nome: 'Luz do farol', como: `Vença a viagem inteira, de 24 km, em ${FAROL}`, nivel: 4, valor: 1, jogo: 'do-lago-ao-farol', mede: 'farol' },
  { id: 'saltos-no-canion-chegada', nome: 'Poeira no rosto', como: `Chegue ao fim de uma trilha em ${CANION}`, nivel: 1, valor: 1, jogo: 'saltos-no-canion', mede: 'chegou' },
  { id: 'saltos-no-canion-manobra', nome: 'Olha, sem as mãos', como: `Acerte 3 manobras em uma partida de ${CANION}`, nivel: 1, valor: 3, jogo: 'saltos-no-canion', mede: 'manobras' },
  { id: 'saltos-no-canion-mortal', nome: 'De cabeça para baixo', como: `Acerte um mortal em ${CANION}`, nivel: 2, valor: 1, jogo: 'saltos-no-canion', mede: 'mortal' },
  { id: 'saltos-no-canion-semcair', nome: 'Roupa limpa', como: `Desça uma trilha sem cair em ${CANION}`, nivel: 2, valor: 1, jogo: 'saltos-no-canion', mede: 'semcair' },
  { id: 'saltos-no-canion-variado', nome: 'Repertório cheio', como: `Faça 6 manobras diferentes em uma partida de ${CANION}`, nivel: 3, valor: 6, jogo: 'saltos-no-canion', mede: 'diferentes' },
  { id: 'saltos-no-canion-combo', nome: 'Tudo no mesmo salto', como: `Junte 2 manobras em um salto em ${CANION}`, nivel: 3, valor: 2, jogo: 'saltos-no-canion', mede: 'combo' },
  { id: 'saltos-no-canion-ouro', nome: 'Lenda do cânion', como: `Faça 8.000 pontos em ${CANION}`, nivel: 3, valor: 8000, jogo: 'saltos-no-canion' },
  { id: 'saltos-no-canion-ventania', nome: 'Dono da Ventania', como: `Desça a trilha Ventania sem cair em ${CANION}`, nivel: 4, valor: 1, jogo: 'saltos-no-canion', mede: 'ventania' },
  { id: 'duelo-de-dragoes-caca', nome: 'Primeira caçada', como: `Derrube um dragão em ${DUELO}`, nivel: 1, valor: 1, jogo: 'duelo-de-dragoes', mede: 'quedas' },
  { id: 'duelo-de-dragoes-ilha', nome: 'Luz das ilhas', como: `Cure-se em uma ilha do céu em ${DUELO}`, nivel: 1, valor: 1, jogo: 'duelo-de-dragoes', mede: 'santuario' },
  { id: 'duelo-de-dragoes-sopro', nome: 'Bafo quente', como: `Derrube um dragão com o sopro em ${DUELO}`, nivel: 2, valor: 1, jogo: 'duelo-de-dragoes', mede: 'sopro' },
  { id: 'duelo-de-dragoes-teleguiado', nome: 'Na mira', como: `Derrube um dragão com o tiro teleguiado em ${DUELO}`, nivel: 2, valor: 1, jogo: 'duelo-de-dragoes', mede: 'teleguiado' },
  { id: 'duelo-de-dragoes-sequencia', nome: 'Fome de dragão', como: `Derrube 5 dragões sem cair em ${DUELO}`, nivel: 3, valor: 5, jogo: 'duelo-de-dragoes', mede: 'seguidas' },
  { id: 'duelo-de-dragoes-lider', nome: 'No alto da torre', como: `Termine em primeiro em ${DUELO}`, nivel: 3, valor: 1, jogo: 'duelo-de-dragoes', mede: 'lider' },
  { id: 'duelo-de-dragoes-ouro', nome: 'Lenda dos céus', como: `Faça 8.000 pontos em ${DUELO}`, nivel: 3, valor: 8000, jogo: 'duelo-de-dragoes' },
  { id: 'duelo-de-dragoes-intocado', nome: 'Escamas de aço', como: `Termine em primeiro sem cair em ${DUELO}`, nivel: 4, valor: 1, jogo: 'duelo-de-dragoes', mede: 'intocado' },
  { id: 'vida-na-ilha-conversa', nome: 'Boa vizinhança', como: `Converse 5 vezes com os vizinhos em ${ILHA}`, nivel: 1, valor: 5, jogo: 'vida-na-ilha', mede: 'conversas' },
  { id: 'vida-na-ilha-praia', nome: 'Pé na areia', como: `Ache 6 coisas na praia em uma gincana de ${ILHA}`, nivel: 1, valor: 6, jogo: 'vida-na-ilha', mede: 'praia' },
  { id: 'vida-na-ilha-pesca', nome: 'Boa fisgada', como: `Pesque 6 peixes em uma gincana de ${ILHA}`, nivel: 2, valor: 6, jogo: 'vida-na-ilha', mede: 'peixes' },
  { id: 'vida-na-ilha-museu', nome: 'Sala de museu', como: `Doe 15 achados ao museu em ${ILHA}`, nivel: 2, valor: 15, jogo: 'vida-na-ilha', mede: 'doados' },
  { id: 'vida-na-ilha-casa', nome: 'Chave nova', como: `Aumente a sua casa em ${ILHA}`, nivel: 3, valor: 1, jogo: 'vida-na-ilha', mede: 'casa' },
  { id: 'vida-na-ilha-amigos', nome: 'Amizade de ilha', como: `Chegue a três corações com um vizinho em ${ILHA}`, nivel: 3, valor: 1, jogo: 'vida-na-ilha', mede: 'amigos' },
  { id: 'vida-na-ilha-ouro', nome: 'Gincana dourada', como: `Faça 1.500 pontos em ${ILHA}`, nivel: 3, valor: 1500, jogo: 'vida-na-ilha' },
  { id: 'vida-na-ilha-estrelas', nome: 'Ilha cinco estrelas', como: `Chegue a 5 estrelas na nota da ilha em ${ILHA}`, nivel: 4, valor: 5, jogo: 'vida-na-ilha', mede: 'estrelas' },
  { id: 'pesca-em-alto-mar-fisgada', nome: 'Primeira fisgada', como: `Pesque 3 peixes em uma pescaria rápida de ${PESCA}`, nivel: 1, valor: 3, jogo: 'pesca-em-alto-mar', mede: 'peixes' },
  { id: 'pesca-em-alto-mar-anotado', nome: 'Caderno aberto', como: `Anote 5 espécies no caderno de ${PESCA}`, nivel: 1, valor: 5, jogo: 'pesca-em-alto-mar', mede: 'especies' },
  { id: 'pesca-em-alto-mar-variados', nome: 'Mar variado', como: `Pesque 6 espécies em uma pescaria rápida de ${PESCA}`, nivel: 2, valor: 6, jogo: 'pesca-em-alto-mar', mede: 'variados' },
  { id: 'pesca-em-alto-mar-baleia', nome: 'Vizinha gigante', como: `Encontre a baleia em ${PESCA}`, nivel: 2, valor: 1, jogo: 'pesca-em-alto-mar', mede: 'baleia' },
  { id: 'pesca-em-alto-mar-barco', nome: 'Barco equipado', como: `Compre 8 melhorias em ${PESCA}`, nivel: 3, valor: 8, jogo: 'pesca-em-alto-mar', mede: 'melhorias' },
  { id: 'pesca-em-alto-mar-camurupim', nome: 'Rei da prata', como: `Pesque um camurupim de 20 kg em ${PESCA}`, nivel: 3, valor: 20, jogo: 'pesca-em-alto-mar', mede: 'camurupim' },
  { id: 'pesca-em-alto-mar-ouro', nome: 'Pescaria de ouro', como: `Faça 700 pontos em ${PESCA}`, nivel: 3, valor: 700, jogo: 'pesca-em-alto-mar' },
  { id: 'pesca-em-alto-mar-caderno', nome: 'Caderno completo', como: `Anote as 18 espécies de ${PESCA}`, nivel: 4, valor: 18, jogo: 'pesca-em-alto-mar', mede: 'especies' },
  { id: 'moto-a-mil-chegada', nome: 'Primeira chegada', como: `Chegue ao fim de um trecho em ${MOTO}`, nivel: 1, valor: 1, jogo: 'moto-a-mil', mede: 'chegou' },
  { id: 'moto-a-mil-salto', nome: 'Rodas no ar', como: `Fique um quarto de segundo no ar em um salto em ${MOTO}`, nivel: 1, valor: 25, jogo: 'moto-a-mil', mede: 'salto' },
  { id: 'moto-a-mil-podio', nome: 'Entre os três', como: `Chegue entre os três primeiros em ${MOTO}`, nivel: 2, valor: 1, jogo: 'moto-a-mil', mede: 'podio' },
  { id: 'moto-a-mil-limpa', nome: 'Sem arranhão', como: `Termine uma corrida sem cair em ${MOTO}`, nivel: 2, valor: 1, jogo: 'moto-a-mil', mede: 'limpa' },
  { id: 'moto-a-mil-vitoria', nome: 'Na frente de todos', como: `Vença uma corrida em ${MOTO}`, nivel: 3, valor: 1, jogo: 'moto-a-mil', mede: 'vitoria' },
  { id: 'moto-a-mil-foguete', nome: 'Mais de 280', como: `Passe de 280 km/h em ${MOTO}`, nivel: 3, valor: 280, jogo: 'moto-a-mil', mede: 'kmh' },
  { id: 'moto-a-mil-ouro', nome: 'Dono da estrada', como: `Faça 7.500 pontos em ${MOTO}`, nivel: 3, valor: 7500, jogo: 'moto-a-mil' },
  { id: 'moto-a-mil-volta', nome: 'A ilha inteira', como: `Complete a volta inteira, de 60 km, em ${MOTO}`, nivel: 4, valor: 1, jogo: 'moto-a-mil', mede: 'volta' },
  { id: 'monstro-guloso-primeira', nome: 'A primeira mordida', como: `Coma a primeira coisa numa partida em ${MONSTRO}`, nivel: 1, valor: 1, jogo: 'monstro-guloso', mede: 'mordidas' },
  { id: 'monstro-guloso-impulso', nome: 'Partiu, cidade', como: `Dê um impulso numa partida em ${MONSTRO}`, nivel: 1, valor: 1, jogo: 'monstro-guloso', mede: 'impulsos' },
  { id: 'monstro-guloso-tamanho3', nome: 'Cresceu o apetite', como: `Chegue ao tamanho 3 numa partida em ${MONSTRO}`, nivel: 2, valor: 3, jogo: 'monstro-guloso', mede: 'tamanho' },
  { id: 'monstro-guloso-sequencia', nome: 'Sem parar de mastigar', como: `Emende 15 mordidas sem parar numa partida em ${MONSTRO}`, nivel: 2, valor: 15, jogo: 'monstro-guloso', mede: 'sequencia' },
  { id: 'monstro-guloso-tamanho4', nome: 'Do tamanho de uma loja', como: `Chegue ao tamanho 4 numa partida em ${MONSTRO}`, nivel: 3, valor: 4, jogo: 'monstro-guloso', mede: 'tamanho' },
  { id: 'monstro-guloso-ouro', nome: 'Banquete na cidade', como: `Faça 2.500 pontos em ${MONSTRO}`, nivel: 3, valor: 2500, jogo: 'monstro-guloso' },
  { id: 'monstro-guloso-tamanho5', nome: 'Do tamanho de uma torre', como: `Chegue ao tamanho 5 numa partida em ${MONSTRO}`, nivel: 3, valor: 5, jogo: 'monstro-guloso', mede: 'tamanho' },
  { id: 'monstro-guloso-hamburguer', nome: 'O hambúrguer fugitivo', como: `Pegue o hambúrguer que foge numa partida em ${MONSTRO}`, nivel: 4, valor: 1, jogo: 'monstro-guloso', mede: 'hamburguer' },
  { id: 'sinuca-do-caramelo-primeira', nome: 'Caiu a primeira', como: `Encaçape uma bola sua numa partida de ${SINUCA}`, nivel: 1, valor: 1, jogo: 'sinuca-do-caramelo', mede: 'bolas' },
  { id: 'sinuca-do-caramelo-seguidas', nome: 'Taco quente', como: `Encaçape 3 bolas seguidas em ${SINUCA}`, nivel: 1, valor: 3, jogo: 'sinuca-do-caramelo', mede: 'sequencia' },
  { id: 'sinuca-do-caramelo-vitoria', nome: 'Dono da mesa', como: `Ganhe uma partida de ${SINUCA}`, nivel: 2, valor: 1, jogo: 'sinuca-do-caramelo', mede: 'vitoria' },
  { id: 'sinuca-do-caramelo-sete', nome: 'As sete', como: `Encaçape 7 bolas na mesma partida de ${SINUCA}`, nivel: 2, valor: 7, jogo: 'sinuca-do-caramelo', mede: 'bolas' },
  { id: 'sinuca-do-caramelo-embalo', nome: 'Ninguém mais senta', como: `Encaçape 5 bolas seguidas em ${SINUCA}`, nivel: 3, valor: 5, jogo: 'sinuca-do-caramelo', mede: 'sequencia' },
  { id: 'sinuca-do-caramelo-ouro', nome: 'Taco de ouro', como: `Faça 2.000 pontos em ${SINUCA}`, nivel: 3, valor: 2000, jogo: 'sinuca-do-caramelo' },
  { id: 'sinuca-do-caramelo-limpa', nome: 'Mão firme', como: `Ganhe uma partida de ${SINUCA} sem fazer falta`, nivel: 3, valor: 1, jogo: 'sinuca-do-caramelo', mede: 'limpa' },
  { id: 'sinuca-do-caramelo-craque', nome: 'Craque da sinuca', como: `Ganhe do Craque em ${SINUCA}`, nivel: 4, valor: 1, jogo: 'sinuca-do-caramelo', mede: 'craque' },
  { id: 'basquete-no-terraco-primeira', nome: 'Caiu na rede', como: `Faça uma cesta em ${BASQUETE}`, nivel: 1, valor: 1, jogo: 'basquete-no-terraco', mede: 'cestas' },
  { id: 'basquete-no-terraco-limpas', nome: 'Só rede', como: `Faça 3 cestas limpas na mesma partida de ${BASQUETE}`, nivel: 1, valor: 3, jogo: 'basquete-no-terraco', mede: 'limpas' },
  { id: 'basquete-no-terraco-tabela', nome: 'De tabela', como: `Faça uma cesta de tabela em ${BASQUETE}`, nivel: 2, valor: 1, jogo: 'basquete-no-terraco', mede: 'tabela' },
  { id: 'basquete-no-terraco-seguidas', nome: 'Mão quente', como: `Acerte 4 seguidas em ${BASQUETE}`, nivel: 2, valor: 4, jogo: 'basquete-no-terraco', mede: 'sequencia' },
  { id: 'basquete-no-terraco-vento', nome: 'Contra o vento', como: `Faça 7 cestas com vento na mesma partida de ${BASQUETE}`, nivel: 3, valor: 7, jogo: 'basquete-no-terraco', mede: 'vento' },
  { id: 'basquete-no-terraco-ouro', nome: 'Bola de ouro', como: `Faça 50 pontos em ${BASQUETE}`, nivel: 3, valor: 50, jogo: 'basquete-no-terraco' },
  { id: 'basquete-no-terraco-buzina', nome: 'Até a buzina', como: `Faça 5 cestas nos últimos 20 segundos de ${BASQUETE}`, nivel: 3, valor: 5, jogo: 'basquete-no-terraco', mede: 'fim' },
  { id: 'basquete-no-terraco-rei', nome: 'Dono do terraço', como: `Acerte 9 seguidas em ${BASQUETE}`, nivel: 4, valor: 9, jogo: 'basquete-no-terraco', mede: 'sequencia' },
  { id: 'golfe-das-capivaras-primeira', nome: 'Dentro do buraco', como: `Termine um buraco em ${GOLFE}`, nivel: 1, valor: 1, jogo: 'golfe-das-capivaras', mede: 'buracos' },
  { id: 'golfe-das-capivaras-par', nome: 'No par', como: `Faça um par em ${GOLFE}`, nivel: 1, valor: 1, jogo: 'golfe-das-capivaras', mede: 'pares' },
  { id: 'golfe-das-capivaras-birdie', nome: 'Passarinho', como: `Faça um birdie em ${GOLFE}`, nivel: 2, valor: 1, jogo: 'golfe-das-capivaras', mede: 'birdies' },
  { id: 'golfe-das-capivaras-putt', nome: 'Putt comprido', como: `Acerte um putt de 8 metros em ${GOLFE}`, nivel: 2, valor: 8, jogo: 'golfe-das-capivaras', mede: 'putt' },
  { id: 'golfe-das-capivaras-mosca', nome: 'Mão firme', como: `Acerte 4 tacadas seguidas na mosca em ${GOLFE}`, nivel: 3, valor: 4, jogo: 'golfe-das-capivaras', mede: 'mosca' },
  { id: 'golfe-das-capivaras-longe', nome: 'Lá no fundo', como: `Faça uma tacada de 250 metros que pare na grama baixa em ${GOLFE}`, nivel: 3, valor: 250, jogo: 'golfe-das-capivaras', mede: 'longe' },
  { id: 'golfe-das-capivaras-ouro', nome: 'Bola dourada', como: `Faça 450 pontos em ${GOLFE}`, nivel: 3, valor: 450, jogo: 'golfe-das-capivaras' },
  { id: 'golfe-das-capivaras-rei', nome: 'Capivara campeã', como: `Faça birdie nos três buracos da mesma partida de ${GOLFE}`, nivel: 4, valor: 3, jogo: 'golfe-das-capivaras', mede: 'birdies' },
  { id: 'trinca-do-toto-fase', nome: 'Bom garoto', como: `Vença uma fase de ${TRINCA}`, nivel: 1, valor: 1, jogo: 'trinca-do-toto', mede: 'fases' },
  { id: 'trinca-do-toto-latido', nome: 'Que latido!', como: `Junte em L ou em T e crie um Latidão em ${TRINCA}`, nivel: 1, valor: 1, jogo: 'trinca-do-toto', mede: 'bombas' },
  { id: 'trinca-do-toto-dourado', nome: 'Cinco de uma vez', como: `Junte cinco em linha em ${TRINCA}`, nivel: 2, valor: 1, jogo: 'trinca-do-toto', mede: 'dourados' },
  { id: 'trinca-do-toto-passeio', nome: 'Dois passeios', como: `Vença 12 fases de ${TRINCA}`, nivel: 2, valor: 12, jogo: 'trinca-do-toto', mede: 'fases' },
  { id: 'trinca-do-toto-cadeia', nome: 'Efeito dominó', como: `Faça uma reação de 10 em cadeia em ${TRINCA}`, nivel: 3, valor: 10, jogo: 'trinca-do-toto', mede: 'cadeia' },
  { id: 'trinca-do-toto-patas', nome: 'Patas de ouro', como: `Ganhe as três patinhas em 10 fases de ${TRINCA}`, nivel: 3, valor: 10, jogo: 'trinca-do-toto', mede: 'tres' },
  { id: 'trinca-do-toto-ouro', nome: 'Totó de ouro', como: `Faça 15.000 pontos na partida rápida de ${TRINCA}`, nivel: 3, valor: 15000, jogo: 'trinca-do-toto' },
  { id: 'trinca-do-toto-dupla', nome: 'Dois Totós', como: `Troque um Totó Dourado com outro em ${TRINCA}`, nivel: 4, valor: 1, jogo: 'trinca-do-toto', mede: 'duplas' },
  { id: 'pula-pula-nas-nuvens-chegada', nome: 'Cheguei!', como: `Chegue até o fim em ${PULA}`, nivel: 1, valor: 1, jogo: 'pula-pula-nas-nuvens', mede: 'chegou' },
  { id: 'pula-pula-nas-nuvens-pirueta', nome: 'Pirueta!', como: `Faça uma pirueta tripla em ${PULA}`, nivel: 1, valor: 1, jogo: 'pula-pula-nas-nuvens', mede: 'triplos' },
  { id: 'pula-pula-nas-nuvens-podio', nome: 'No pódio', como: `Chegue entre os três primeiros em ${PULA}`, nivel: 2, valor: 1, jogo: 'pula-pula-nas-nuvens', mede: 'podio' },
  { id: 'pula-pula-nas-nuvens-acrobata', nome: 'Cinco piruetas', como: `Faça 5 piruetas triplas em uma corrida de ${PULA}`, nivel: 2, valor: 5, jogo: 'pula-pula-nas-nuvens', mede: 'triplos' },
  { id: 'pula-pula-nas-nuvens-campeao', nome: 'Primeiro das nuvens', como: `Vença uma corrida de ${PULA}`, nivel: 3, valor: 1, jogo: 'pula-pula-nas-nuvens', mede: 'venceu' },
  { id: 'pula-pula-nas-nuvens-inteiro', nome: 'Sem escorregar', como: `Chegue sem cair nenhuma vez em ${PULA}`, nivel: 3, valor: 1, jogo: 'pula-pula-nas-nuvens', mede: 'semqueda' },
  { id: 'pula-pula-nas-nuvens-voando', nome: 'Voando baixo', como: `Chegue em até 35 segundos em ${PULA}`, nivel: 3, valor: 1, jogo: 'pula-pula-nas-nuvens', mede: 'rapido' },
  { id: 'pula-pula-nas-nuvens-rei', nome: 'Rei das nuvens', como: `Faça 3.200 pontos em ${PULA}`, nivel: 4, valor: 3200, jogo: 'pula-pula-nas-nuvens' },
  { id: 'skate-no-expediente-primeira', nome: 'Bom dia', como: `Cumpra um compromisso da agenda em ${SKATE}`, nivel: 1, valor: 1, jogo: 'skate-no-expediente', mede: 'metas' },
  { id: 'skate-no-expediente-flip', nome: 'Primeiro flip', como: `Acerte uma manobra de flip em ${SKATE}`, nivel: 1, valor: 1, jogo: 'skate-no-expediente', mede: 'flips' },
  { id: 'skate-no-expediente-linha', nome: 'Em sequência', como: `Encaixe 5 manobras numa linha em ${SKATE}`, nivel: 2, valor: 5, jogo: 'skate-no-expediente', mede: 'sequencia' },
  { id: 'skate-no-expediente-manha', nome: 'Manhã produtiva', como: `Cumpra 3 compromissos em uma partida de ${SKATE}`, nivel: 2, valor: 3, jogo: 'skate-no-expediente', mede: 'metas' },
  { id: 'skate-no-expediente-giro', nome: 'Avaliação 360', como: `Acerte um 360 Flip em ${SKATE}`, nivel: 3, valor: 1, jogo: 'skate-no-expediente', mede: 'giros' },
  { id: 'skate-no-expediente-intacto', nome: 'Sem um arranhão', como: `Faça 3.000 pontos sem nenhum tombo em ${SKATE}`, nivel: 3, valor: 1, jogo: 'skate-no-expediente', mede: 'semqueda' },
  { id: 'skate-no-expediente-cheia', nome: 'Agenda cheia', como: `Cumpra 6 compromissos em uma partida de ${SKATE}`, nivel: 3, valor: 6, jogo: 'skate-no-expediente', mede: 'metas' },
  { id: 'skate-no-expediente-rei', nome: 'Funcionário do mês', como: `Faça 15.000 pontos em ${SKATE}`, nivel: 4, valor: 15000, jogo: 'skate-no-expediente' },
  { id: 'pedra-no-rio-primeira', nome: 'Tchibum', como: `Faça 10 quiques em um arremesso em ${PEDRA}`, nivel: 1, valor: 10, jogo: 'pedra-no-rio', mede: 'melhor' },
  { id: 'pedra-no-rio-giro', nome: 'Giro perfeito', como: `Solte a pedra no verde em ${PEDRA}`, nivel: 1, valor: 1, jogo: 'pedra-no-rio', mede: 'perfeitos' },
  { id: 'pedra-no-rio-quinze', nome: 'Quinze pulos', como: `Faça 15 quiques em um arremesso em ${PEDRA}`, nivel: 2, valor: 15, jogo: 'pedra-no-rio', mede: 'melhor' },
  { id: 'pedra-no-rio-constante', nome: 'Nenhuma afundou cedo', como: `Faça 10 quiques ou mais nos 5 arremessos de ${PEDRA}`, nivel: 2, valor: 10, jogo: 'pedra-no-rio', mede: 'menor' },
  { id: 'pedra-no-rio-firme', nome: 'Pulso firme', como: `Dê o giro perfeito nos 5 arremessos de uma partida de ${PEDRA}`, nivel: 3, valor: 5, jogo: 'pedra-no-rio', mede: 'perfeitos' },
  { id: 'pedra-no-rio-longe', nome: 'Sumiu no horizonte', como: `Faça 25 quiques em um arremesso em ${PEDRA}`, nivel: 3, valor: 25, jogo: 'pedra-no-rio', mede: 'melhor' },
  { id: 'pedra-no-rio-certeiro', nome: 'Braço certeiro', como: `Faça 15 quiques ou mais nos 5 arremessos de ${PEDRA}`, nivel: 3, valor: 15, jogo: 'pedra-no-rio', mede: 'menor' },
  { id: 'pedra-no-rio-rei', nome: 'Dono do rio', como: `Faça 150 quiques em uma partida de ${PEDRA}`, nivel: 4, valor: 150, jogo: 'pedra-no-rio' },
  { id: 'pingue-pongue-relampago-primeira', nome: 'Primeiro ponto', como: `Marque um ponto em ${PINGUE}`, nivel: 1, valor: 1, jogo: 'pingue-pongue-relampago', mede: 'feitos' },
  { id: 'pingue-pongue-relampago-cortada', nome: 'Cortada', como: `Dê uma cortada em ${PINGUE}`, nivel: 1, valor: 1, jogo: 'pingue-pongue-relampago', mede: 'cortadas' },
  { id: 'pingue-pongue-relampago-troca', nome: 'Troca de bolas', como: `Faça um rali de 15 rebatidas em ${PINGUE}`, nivel: 2, valor: 15, jogo: 'pingue-pongue-relampago', mede: 'rali' },
  { id: 'pingue-pongue-relampago-set', nome: 'Set meu', como: `Vença uma partida de ${PINGUE}`, nivel: 2, valor: 1, jogo: 'pingue-pongue-relampago', mede: 'vitorias' },
  { id: 'pingue-pongue-relampago-cortador', nome: 'Mão pesada', como: `Dê 8 cortadas em uma partida de ${PINGUE}`, nivel: 3, valor: 8, jogo: 'pingue-pongue-relampago', mede: 'cortadas' },
  { id: 'pingue-pongue-relampago-lavada', nome: 'Lavada', como: `Vença um set de ${PINGUE} deixando o adversário com 5 pontos ou menos`, nivel: 3, valor: 1, jogo: 'pingue-pongue-relampago', mede: 'lavada' },
  { id: 'pingue-pongue-relampago-interminavel', nome: 'Ninguém deixa cair', como: `Faça um rali de 30 rebatidas em ${PINGUE}`, nivel: 3, valor: 30, jogo: 'pingue-pongue-relampago', mede: 'rali' },
  { id: 'pingue-pongue-relampago-rei', nome: 'Dono da mesa', como: `Faça 5.000 pontos em uma partida de ${PINGUE}`, nivel: 4, valor: 5000, jogo: 'pingue-pongue-relampago' },
  { id: 'sapo-estagiario-primeira', nome: 'Primeira lambida', como: `Dê uma lambida em ${SAPO}`, nivel: 1, valor: 1, jogo: 'sapo-estagiario', mede: 'lambidas' },
  { id: 'sapo-estagiario-canion', nome: 'Saiu do vale', como: `Chegue a 22 metros em ${SAPO}`, nivel: 1, valor: 22, jogo: 'sapo-estagiario', mede: 'metros' },
  { id: 'sapo-estagiario-pombo', nome: 'Amigo dos pombos', como: `Lamba um pombo em ${SAPO}`, nivel: 2, valor: 1, jogo: 'sapo-estagiario', mede: 'pombos' },
  { id: 'sapo-estagiario-placar', nome: 'Acima do placar', como: `Chegue a 47 metros em ${SAPO}`, nivel: 2, valor: 47, jogo: 'sapo-estagiario', mede: 'metros' },
  { id: 'sapo-estagiario-firme', nome: 'Sem escorregar', como: `Suba 30 metros sem cair em ${SAPO}`, nivel: 3, valor: 30, jogo: 'sapo-estagiario', mede: 'firme' },
  { id: 'sapo-estagiario-geleira', nome: 'Sapo no gelo', como: `Chegue a 76 metros em ${SAPO}`, nivel: 3, valor: 76, jogo: 'sapo-estagiario', mede: 'metros' },
  { id: 'sapo-estagiario-topo', nome: 'Contrato assinado', como: `Chegue ao topo em ${SAPO}`, nivel: 3, valor: 1, jogo: 'sapo-estagiario', mede: 'topo' },
  { id: 'sapo-estagiario-rei', nome: 'Sapo-presidente', como: `Faça 2.500 pontos em uma escalada de ${SAPO}`, nivel: 4, valor: 2500, jogo: 'sapo-estagiario' },
  { id: 'cata-certo-primeira', nome: 'Primeira separação', como: `Separe um item em ${CATA}`, nivel: 1, valor: 1, jogo: 'cata-certo', mede: 'itens' },
  { id: 'cata-certo-turno', nome: 'Cinquenta na caçamba', como: `Separe 50 itens em um turno de ${CATA}`, nivel: 1, valor: 50, jogo: 'cata-certo', mede: 'itens' },
  { id: 'cata-certo-mao', nome: 'Mão certa', como: `Acerte 20 seguidas em ${CATA}`, nivel: 2, valor: 20, jogo: 'cata-certo', mede: 'sequencia' },
  { id: 'cata-certo-estrelas', nome: 'Turno exemplar', como: `Ganhe 3 estrelas em um turno de ${CATA}`, nivel: 2, valor: 3, jogo: 'cata-certo', mede: 'estrelas' },
  { id: 'cata-certo-achado', nome: 'Olha o que apareceu', como: `Guarde um achado curioso em ${CATA}`, nivel: 2, valor: 1, jogo: 'cata-certo', mede: 'achados' },
  { id: 'cata-certo-fina', nome: 'Triagem fina', como: `Acerte 80 de primeira em um turno de ${CATA}`, nivel: 3, valor: 80, jogo: 'cata-certo', mede: 'certos' },
  { id: 'cata-certo-mistura', nome: 'Sem misturar', como: `Acerte 50 seguidas em ${CATA}`, nivel: 3, valor: 50, jogo: 'cata-certo', mede: 'sequencia' },
  { id: 'cata-certo-rei', nome: 'Mestre da triagem', como: `Faça 5.000 pontos em um turno de ${CATA}`, nivel: 4, valor: 5000, jogo: 'cata-certo' },
  { id: 'xadrez-de-caderno-primeira', nome: 'Primeira linha', como: `Resolva um problema em ${XADREZ}`, nivel: 1, valor: 1, jogo: 'xadrez-de-caderno', mede: 'resolvidos' },
  { id: 'xadrez-de-caderno-fila', nome: 'Cinco seguidos', como: `Acerte 5 problemas seguidos em ${XADREZ}`, nivel: 1, valor: 5, jogo: 'xadrez-de-caderno', mede: 'sequencia' },
  { id: 'xadrez-de-caderno-dez', nome: 'Caderno cheio', como: `Resolva 10 problemas em uma partida de ${XADREZ}`, nivel: 2, valor: 10, jogo: 'xadrez-de-caderno', mede: 'resolvidos' },
  { id: 'xadrez-de-caderno-xeques', nome: 'Xeque atrás de xeque', como: `Dê 5 xeques em uma partida de ${XADREZ}`, nivel: 2, valor: 5, jogo: 'xadrez-de-caderno', mede: 'xeques' },
  { id: 'xadrez-de-caderno-captura', nome: 'Mão cheia', como: `Capture 10 peças em uma partida de ${XADREZ}`, nivel: 2, valor: 10, jogo: 'xadrez-de-caderno', mede: 'capturas' },
  { id: 'xadrez-de-caderno-vitoria', nome: 'Xeque-mate', como: `Vença o computador em ${XADREZ}`, nivel: 3, valor: 1, jogo: 'xadrez-de-caderno', mede: 'vitorias' },
  { id: 'xadrez-de-caderno-chines', nome: 'Do outro lado do rio', como: `Vença no xadrez chinês em ${XADREZ}`, nivel: 3, valor: 1, jogo: 'xadrez-de-caderno', mede: 'chines' },
  { id: 'xadrez-de-caderno-rei', nome: 'Mestre do caderno', como: `Faça 3.000 pontos nos problemas de ${XADREZ}`, nivel: 4, valor: 3000, jogo: 'xadrez-de-caderno' },
  { id: 'rei-cansado-primeira', nome: 'Primeira soneca', como: `Resolva um desafio em ${REI}`, nivel: 1, valor: 1, jogo: 'rei-cansado', mede: 'resolvidos' },
  { id: 'rei-cansado-fila', nome: 'Sono em dia', como: `Acerte 5 desafios seguidos em ${REI}`, nivel: 1, valor: 5, jogo: 'rei-cansado', mede: 'sequencia' },
  { id: 'rei-cansado-dupla', nome: 'Duas jogadas à frente', como: `Resolva um desafio de 2 jogadas em ${REI}`, nivel: 2, valor: 1, jogo: 'rei-cansado', mede: 'duplas' },
  { id: 'rei-cansado-dez', nome: 'Férias merecidas', como: `Resolva 10 desafios em uma partida de ${REI}`, nivel: 2, valor: 10, jogo: 'rei-cansado', mede: 'resolvidos' },
  { id: 'rei-cansado-xeques', nome: 'Acorda, majestade', como: `Dê 5 xeques em uma partida de ${REI}`, nivel: 2, valor: 5, jogo: 'rei-cansado', mede: 'xeques' },
  { id: 'rei-cansado-vitoria', nome: 'Aposentado', como: `Vença uma partida contra o computador em ${REI}`, nivel: 3, valor: 1, jogo: 'rei-cansado', mede: 'vitorias' },
  { id: 'rei-cansado-conselheiro', nome: 'Mais esperto que o Conselheiro', como: `Vença o Conselheiro em ${REI}`, nivel: 3, valor: 1, jogo: 'rei-cansado', mede: 'mestre' },
  { id: 'rei-cansado-rei', nome: 'Descanso real', como: `Faça 3.000 pontos nos desafios de ${REI}`, nivel: 4, valor: 3000, jogo: 'rei-cansado' },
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
  { id: 'dono', nome: 'Dono da Jogarena', como: 'Ganhe a carta Difícil de pontos em quaisquer três destes jogos: onda 20 em Defenda o Fogo, 18 mil pontos em um Drift, 16 pescadores em Resgate no Temporal, 9 mil pontos em Desenhe e Corra, 70 bambus em Samurai Saltador, 2.300 pontos em Voo na Costa, 2.500 em Axolote na Tinta, 4.500 em Bike na Ladeira, 4.000 em Rasante na Montanha, 3.900 em Manobras na Neve, 5.000 em Kart dos Bichos, 7.000 em Rali na Chuva, 25.000 em Robôs no Subsolo, 8.000 em Do Lago ao Farol, 8.000 em Saltos no Cânion, 8.000 em Duelo de Dragões, 1.500 em Vida na Ilha , 700 em Pesca em Alto-Mar ou 7.500 em Moto a Mil', nivel: 4, valor: 3, mede: 'ouros' },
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
/** Quantos bichos cabem em um dia: o do dia e um recuperado. */
export const BICHOS_POR_DIA = 2
/** Quantos desafios ja foram vencidos no dia. E por eles, e nao pela lista de cartas de hoje, que se conta: a lista nao vai para a conta. */
export const vencidosNoDia = (g: Pick<Guardado, 'hoje'>, dia: number): number => g.hoje.dia === dia ? g.hoje.jogos.length : 0
/** O bicho que o proximo desafio vencido hoje da: o do dia ou, se ele ja entrou, o ultimo que ficou para tras no mes. Nulo se nao falta nenhum ou se os do dia ja sairam. */
export function proximaCarta(g: Pick<Guardado, 'meses' | 'hoje'>, dia: number): { id: string; nome: string; indice: number } | null {
  if (vencidosNoDia(g, dia) >= BICHOS_POR_DIA) return null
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
  return ` ${jogo === 'defenda-o-fogo' ? `Chegando à ${alvo}` : `Com ${alvo}`}, você também ganha uma carta surpresa.`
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
  if (amigo) return { titulo: jogo === 'defenda-o-fogo' ? `Passe da ${lerValor(jogo, amigo)}` : `${REGRAS[jogo].verbo[0]} mais de ${lerValor(jogo, amigo)}`, texto: `Você foi desafiado!${carta ? ` ${jogo === 'defenda-o-fogo' ? 'Na' : 'Com'} ${alvo}, ganha uma carta.` : ''}` }
  if (!dia) return null
  return { titulo: `${REGRAS[jogo].verbo[0]} ${alvo}${REGRAS[jogo].largadaMuda ? ' em uma volta' : ''}`, texto: dia !== diaDeHoje() ? 'Desafio de outro dia: não dá mais carta.' : carta ? 'Desafio de hoje: vale uma carta surpresa.' : 'Desafio de hoje.' }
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
const OUROS = ['defenda-o-fogo-20', 'drift-na-serra-ouro', 'drift-no-lago-ouro', 'resgate-no-temporal-ouro', 'desenhe-e-corra-ouro', 'samurai-saltador-ouro', 'voo-na-costa-ouro', 'axolote-na-tinta-ouro', 'bike-na-ladeira-ouro', 'rasante-na-montanha-ouro', 'manobras-na-neve-ouro', 'kart-dos-bichos-ouro', 'rali-na-chuva-ouro', 'robos-no-subsolo-ouro', 'do-lago-ao-farol-ouro', 'saltos-no-canion-ouro', 'duelo-de-dragoes-ouro', 'vida-na-ilha-ouro', 'pesca-em-alto-mar-ouro', 'moto-a-mil-ouro', 'monstro-guloso-ouro', 'sinuca-do-caramelo-ouro', 'basquete-no-terraco-ouro', 'golfe-das-capivaras-ouro', 'trinca-do-toto-ouro', 'pula-pula-nas-nuvens-rei', 'skate-no-expediente-rei', 'pedra-no-rio-rei', 'pingue-pongue-relampago-rei', 'sapo-estagiario-rei', 'cata-certo-rei', 'xadrez-de-caderno-rei', 'rei-cansado-rei']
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
export function maisPerto(g: Pick<Guardado, 'cartas' | 'meses' | 'dias' | 'vencidos' | 'hoje'>, r: Marcas, quantas: number, semJogos: Jogo[] = []): { c: Conquista; tem: number }[] {
  return CONQUISTAS.flatMap((c, i) => { const tem = g.cartas[c.id] || (c.jogo && semJogos.includes(c.jogo)) ? null : andamento(c, g, r); return tem === null ? [] : [{ c, tem, i }] })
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
        const carta = proximaCarta(g, dia)
        g.hoje.jogos.push(jogo); g.vencidos++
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
/** Cartas dadas pelo dono, no painel. O bicho entra tambem no mes de hoje. Ganhar de novo o que ja tem nao muda nada. */
export function receberPresentes(ids: string[]): void {
  const g = carregar(), dia = diaDeHoje(), { chave, tamanho } = dataDe(dia)
  for (const id of ids) {
    const i = BICHOS.findIndex(b => b.id === id)
    if (i < 0 && !CONQUISTAS.some(c => c.id === id)) continue
    g.cartas[id] ??= dia
    if (i >= 0 && i < tamanho) g.meses[chave] = (g.meses[chave] ?? 0) | 1 << i
  }
  conquistar(g, dia, {})
  salvar(g)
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
