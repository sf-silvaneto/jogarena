// Trinca do Totó. Este arquivo liga a partida (partida.ts) e a cena (cena/tela.ts) as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio do dia,
// limite de tempo, controle e aviso de erro. Sao dois modos: as fases, com o caminho guardado no aparelho, e a partida rapida, que vale recorde, desafio e ranking.
import './jogo.css';
import type { Ponto } from './cena/contas.ts';
import { NOME_DA_FIG } from './cena/coreografia.ts';
import { enderecoDe } from './cena/pincel.ts';
import { criarTela, type Tela } from './cena/tela.ts';
import { criarComandos } from './comandos.ts';
import { criarCaminho, criarMapa } from './fases-feitas.ts';
import { JOGADAS, Partida, TAREFA, type Alvo, type Dificuldade } from './partida.ts';
import { Acaso } from './regras/acaso.ts';
import { DO_DIA } from './regras/do-dia.ts';
import { FASES } from './regras/fases.ts';
import { escolher } from './regras/robo.ts';
import { colunaDe, linhaDe } from './regras/tabuleiro.ts';
import { criarSom } from './som.ts';
import { consolo, dicaDaFase, nomeDaFase, nomeDoAlvo, noticia, pedidoDaFase, PECAS, TAREFAS } from './textos.ts';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { encerrarComCerteza, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarNitidez } from '../../comum/nitidez.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarVibracao } from '../../comum/vibrar.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. */
const ID = 'trinca-do-toto';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo, o dia do desafio e a fase do convite que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999), FASE = META && !DIA ? numero('fase', FASES) : 0;
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo, milhar = (n: number) => Math.round(n).toLocaleString('pt-BR');
const NIVEIS = ['Muitas jogadas em cada fase, para brincar sem pressa.', 'Jogadas na medida: dá para vencer com atenção.', 'Poucas jogadas: cada uma precisa valer muito.'];

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const som = criarSom(comecaMudo(), volumeGeral(), ler(`${ID}.musica`) !== 'nao'), caminho = criarCaminho(`${ID}.fases`);
  type Etapa = 'abertura' | 'jogo' | 'fim';
  let etapa: Etapa = 'abertura', pausado = false, esgotou = false, vale = false, t = 0, fimEm = 0, venceu = false;
  let modo: 'fases' | 'rapida' = DIA || META && !FASE ? 'rapida' : FASE || ler(`${ID}.modo`) !== 'rapida' ? 'fases' : 'rapida', nivel = Math.min(2, Math.max(0, Number(ler(`${ID}.nivel`) || 1))) as Dificuldade, escolhida = FASE ? FASE - 1 : caminho.proxima;
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const calmo = () => menosMovimento(), jogando = () => etapa === 'jogo' && !pausado && !fimEm;
  let tela!: Tela; const cmd = criarComandos(jogando, () => tela, {
    disparar: () => { if (tela.dan.premio) tela.dan.apressar(); else if (tela.dan.disparar()) tela.mao.pega = -1; },
    andou: i => { const q = tela.dan.partida.tab.pecas[i]?.item; $('falado').textContent = `${!q ? 'vazio' : q.e === 'peca' ? PECAS[q.tipo]![0] + (q.poder ? q.poder === 'bomba' ? ' com Latidão' : ' com disparada' : '') : q.e === 'dourado' ? 'Totó Dourado' : q.e}, coluna ${colunaDe(i) + 1}, linha ${linhaDe(i) + 1}`; },
    escolheu: () => som.tocar('clique', .5),
  }), vibrar = criarVibracao(() => cmd.toque);
  tela = await criarTela($<HTMLCanvasElement>('cena'), $<HTMLCanvasElement>('letras'), { calmo, tocar: (s, a) => { if (etapa === 'jogo') som.tocar(s, a); }, vibrar: (f, ms) => { if (etapa === 'jogo') vibrar(f, ms); }, alvo: ondeFicaOAlvo, parou, acabou });
  const { dan, mao } = tela; document.body.classList.toggle('calmo', calmo());
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga e lembra o que o aparelho aguentou. Ver docs/guias/nitidez-no-celular.md.
  // As manchas de luz e o reflexo das pecas saem antes da nitidez.
  const DEGRAUS = [{ pontos: 5e6, teto: 2.5, rico: true }, { pontos: 3e6, teto: 2, rico: true }, { pontos: 2e6, teto: 1.75, rico: false }, { pontos: 1.1e6, teto: 1.4, rico: false }, { pontos: 6e5, teto: 1, rico: false }];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  let lugares: Ponto[] = [];
  function medir() {
    const l = Math.max(1, document.documentElement.clientWidth), a = Math.max(1, document.documentElement.clientHeight), d = DEGRAUS[nitidez.nivel]!, b = getComputedStyle($('borda')), px = (v: string) => parseFloat(v) || 0, placa = $('placa').getBoundingClientRect(), topo = px(b.paddingTop), pe = px(b.paddingBottom);
    tela.medir({ l, a, nitidez: Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(d.pontos / (l * a))), topo, pe, esq: px(b.paddingLeft), dir: px(b.paddingRight), placar: placa.height ? placa.bottom : topo + (a >= 600 && l > a ? 170 : 100), barra: $('disparada').offsetHeight || 50, rico: d.rico, titulo: $('tela').hidden && etapa === 'jogo' ? -1 : Math.max(0, $('titulo').getBoundingClientRect().top) });
    const { bx, by, c, linhas } = tela.lugares, s = document.documentElement.style; s.setProperty('--meio', `${bx + c * 3.5}px`); s.setProperty('--alto', `${by + c * (linhas[0] + linhas[1] + 1) / 2}px`); s.setProperty('--faixa', `${tela.emPe ? by + c * linhas[0] - 24 : a - pe - $('disparada').offsetHeight - 34}px`); s.setProperty('--recado', `${tela.emPe ? bx + c * 3.5 : (bx + px(b.paddingLeft)) / 2 - 8}px`); s.setProperty('--coluna', `${bx - px(b.paddingLeft) - 26}px`);
    lugares = [...$('alvos').children].map(e => { const r = (e.querySelector('img') ?? e).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); if (dan.partida) void tela.vestir();
  }
  function ondeFicaOAlvo(i: number): Ponto { return lugares[i] ?? { x: tela.lugares.bx, y: 40 }; }

  // --- placar
  let alvos: Alvo[] = [], mostrados: number[] = [];
  const figuraDo = (a: Alvo) => a.e === 'peca' ? NOME_DA_FIG[a.tipo]! : a.e === 'lama' ? 'mud2' : a.e === 'ossos' ? 'bone' : a.e === 'caixas' ? 'box' : 'p_star';
  const temNaTela = (a: Alvo) => { const m = dan.mostra; return Math.min(a.precisa, a.e === 'pontos' ? Math.round(m.pontos) : a.e === 'peca' ? m.tipos[a.tipo]! : a.e === 'lama' ? m.lama : a.e === 'ossos' ? m.ossos : m.caixas); };
  function montarPlacar() {
    const p = dan.partida, [duas, tres] = p.fase.patas; alvos = p.alvos(); mostrados = alvos.map(() => -1);
    $('alvos').replaceChildren(...alvos.map(a => { const s = document.createElement('span'), i = new Image(), b = document.createElement('b'); s.className = 'alvo'; i.src = enderecoDe(figuraDo(a)); i.alt = nomeDoAlvo(a); s.append(i, b); return s; }));
    if (p.rapida) { const s = document.createElement('span'); s.className = 'alvo-texto'; s.id = 'tarefa-diz'; s.textContent = alvos.length ? `${TAREFAS[alvos[0]!.e]}: +${milhar(TAREFA)}` : 'Faça o máximo de pontos'; $('alvos').append(s); }
    // Na rapida a barra vai ate a meta ou o recorde; na fase, ate as tres patinhas.
    const marcas = p.rapida ? [] : [.07, duas / tres, 1]; $('trilho').querySelectorAll('img').forEach(i => i.remove()); for (const m of marcas) { const i = new Image(); i.src = enderecoDe('paw_gold'); i.alt = ''; i.style.left = `${m * 100}%`; $('trilho').append(i); }
    $('rotulo').textContent = ALVO ? `de ${milhar(ALVO)}` : p.rapida ? recorde ? `recorde ${milhar(recorde)}` : 'pontos' : `pontos · fase ${p.numero + 1}`;
  }
  const mudar = (el: HTMLElement, texto: string) => { if (el.textContent !== texto) el.textContent = texto; };
  function painel() {
    const p = dan.partida, m = dan.mostra, pontos = Math.round(m.pontos), [duas, tres] = p.fase.patas; mudar($('pontos'), milhar(pontos)); mudar($('resta'), String(p.restam)); mudar($('resta-nome'), p.restam === 1 ? 'jogada' : 'jogadas'); $('jogadas').classList.toggle('pouco', p.restam <= 3 && !dan.premio);
    alvos.forEach((a, i) => {
      const tem = temNaTela(a), el = $('alvos').children[i] as HTMLElement; if (tem !== mostrados[i]) { mostrados[i] = tem; const falta = a.precisa - tem; mudar(el.querySelector('b')!, falta > 0 ? milhar(falta) : 'feito'); el.classList.toggle('feito', falta <= 0); }
      const pula = m.pulso[i]! > 0; if (pula !== el.classList.contains('pulou')) el.classList.toggle('pulou', pula);
    });
    if (p.rapida && p.tarefaFeita && $('tarefa-diz')) mudar($('tarefa-diz'), 'Tarefa feita!');
    $('cheio').style.setProperty('--p', String(Math.min(1, pontos / (p.rapida ? ALVO || Math.max(recorde, 8000) : tres)))); if (!p.rapida) $('trilho').querySelectorAll('img').forEach((i, k) => i.classList.toggle('ganha', pontos >= [1, duas, tres][k]!));
    const carga = Math.min(1, p.tab.carga / 50), b = $('disparada'), pronta = p.tab.cheio && !dan.premio && !dan.acabada; b.style.setProperty('--p', String(carga)); b.classList.toggle('pronta', pronta); b.classList.toggle('passou', carga > .5); mudar($('disparada-nome'), pronta ? cmd.toque ? 'Toque: DISPARADA!' : cmd.temControle ? 'X: DISPARADA!' : 'E: DISPARADA!' : dan.premio && !dan.pressa && !dan.acabada ? cmd.toque ? 'Toque para acelerar' : cmd.temControle ? 'X para acelerar' : 'E para acelerar' : 'Disparada');
    const quadro = pronta && !calmo() && Math.floor(t * 12) % 2 ? 'toto_run2' : 'toto_run1', c = $<HTMLImageElement>('corredor'); if (c.dataset.q !== quadro) { c.dataset.q = quadro; c.src = enderecoDe(quadro); }
    document.body.classList.toggle('pidao', dan.fase.e === 'pede');
    if (!recadoAte) { const q = missoes.ver(p.rapida ? p.pontos : 0, feitos); if (q) { recado(q, 2.4); $('falado').textContent = q; } }
  }

  // --- recados
  let recadoAte = 0, cartaoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function cartao(p: Partida) {
    const f = p.fase; $('cartao-qual').textContent = p.rapida ? ALVO ? `${FACA} ${valor(ALVO)}` : 'Partida rápida' : `Fase ${p.numero + 1} · ${nomeDaFase(p.numero)}`;
    $('cartao-pedido').textContent = p.rapida ? `${JOGADAS} jogadas para fazer o máximo de pontos.` : pedidoDaFase(p.alvos()); $('cartao-dica').textContent = p.rapida ? alvos.length ? `${TAREFAS[alvos[0]!.e]} e ganhe mais ${milhar(TAREFA)}.` : 'O que sobrar no tabuleiro estoura no fim.' : dicaDaFase(p.numero, f.dica);
    $('cartao').className = 'vivo'; cartaoAte = t + 3.8;
  }
  function tirarCartao() { if (cartaoAte) { cartaoAte = 0; $('cartao').className = ''; } }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  let passou = false;
  function nova(): Partida { const semente = crypto.getRandomValues(new Uint32Array(1))[0]!; return modo === 'rapida' ? DIA ? Partida.rapida(DIA) : Partida.rapida(semente % DO_DIA.length, semente) : new Partida(escolhida, semente, false, nivel); }
  function iniciar() {
    if (naTela()) return;
    vale = DIA === diaDeHoje(); etapa = 'jogo'; pausado = false; fimEm = 0; venceu = false; passou = false; recadoAte = 0; $('recado').className = ''; mao.cursor = mao.pega = -1; cmd.soltar();
    const p = nova(); void tela.montar(p); montarPlacar(); mostrarTelas(); medir(); som.abrir(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(modo === 'rapida' ? DIA : 0);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    cartao(p); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** O tabuleiro parou: diz como esta, para quem usa leitor de tela, e confere a meta. */
  function parou() {
    if (etapa !== 'jogo') return; const p = dan.partida, faltam = p.alvos().filter(a => a.tem < a.precisa).map(a => `${a.precisa - a.tem} ${nomeDoAlvo(a)}`);
    $('falado').textContent = `${valor(p.pontos)}. ${p.restam === 1 ? 'Resta 1 jogada' : `Restam ${p.restam} jogadas`}${faltam.length ? `. Faltam ${faltam.join(' e ')}` : ''}${p.tab.cheio ? '. Disparada pronta' : ''}.`;
    if (ALVO && !passou && p.pontos >= ALVO) { passou = true; recado('Desafio vencido! Continue!', 2.4); }
  }
  function acabou(ganhou: boolean) { if (etapa !== 'jogo') return; venceu = ganhou; mao.cursor = mao.pega = -1; fimEm = t + (ganhou ? 1.1 : .5); }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => { const p = dan.partida, c = p.tab.contas; return { cadeia: c.melhorCadeia, poderes: c.poderes, bombas: c.bombas, dourados: c.dourados, trocas: c.trocas, duplas: c.duplas, disparadas: p.disparadas, tarefa: p.tarefaFeita ? 1 : 0, lama: c.lama, caixas: c.caixas, ossos: c.ossos, fases: caminho.vencidas, tres: caminho.tres }; };
  /** Guarda recorde, desafio e cartas. So a partida rapida vale pontos; nas fases contam os feitos. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = dan.partida.rapida ? dan.partida.pontos : 0, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (etapa === 'jogo' && dan.partida.pontos) guardarPontos(); };
  const patas = document.createElement('div'); patas.id = 'patas'; patas.hidden = true; $('titulo').after(patas);
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    const p = dan.partida, ganhouFase = !p.rapida && venceu && !encerrou, pontos = p.pontos; if (ganhouFase) { caminho.vencer(p.numero, p.patinhas); if (!FASE) escolhida = Math.min(p.numero + 1, FASES - 1); }
    etapa = 'fim'; fimEm = 0; guardarTempo(); cmd.soltar(); tirarCartao(); $('recado').className = ''; const { n, novo, premio } = guardarPontos(); ganhas = []; $('titulo').className = 'fim'; patas.hidden = !ganhouFase;
    if (p.rapida) {
      $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('jogar').textContent = 'Jogar de novo'; const c = p.tab.contas;
      $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${milhar(META)}.` : `Faltou pouco: são mais ${milhar(META - n + 1)} para vencer o desafio. Tente de novo!`)
        : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `${p.tarefaFeita ? 'Você cumpriu a tarefa. ' : ''}Sua maior reação foi de ${c.melhorCadeia} em cadeia.`;
      $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    } else {
      $('titulo').textContent = ganhouFase ? `Fase ${p.numero + 1} vencida!` : encerrou ? 'Partida encerrada' : 'Quase!'; $('jogar').textContent = ganhouFase && !FASE ? 'Próxima fase' : 'Tentar de novo'; if (ganhouFase && FASE) $('jogar').textContent = 'Jogar de novo';
      patas.replaceChildren(...[1, 2, 3].map(k => { const i = new Image(), tem = k <= p.patinhas; i.src = enderecoDe('paw_gold'); i.alt = k === 1 ? `${p.patinhas} de 3 patinhas` : ''; if (!tem) i.className = 'falta'; return i; }));
      const faltou = p.alvos().filter(a => a.tem < a.precisa).map(a => `${milhar(a.precisa - a.tem)} ${nomeDoAlvo(a)}`);
      $('texto').textContent = FASE && ganhouFase ? (pontos > META ? `Desafio vencido! Você passou a marca de ${milhar(META)}.` : `Faltou pouco: são mais ${milhar(META - pontos + 1)} para vencer o desafio.`) : ganhouFase ? noticia(p.numero) : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `Faltaram ${faltou.join(' e ')}. ${consolo()}`;
      $('recorde').textContent = ganhouFase ? `${valor(pontos)}${p.patinhas < 3 ? `. Com ${milhar(p.fase.patas[p.patinhas - 1]!)}, são ${p.patinhas + 1} patinhas.` : ''}` : ''; $('recorde').hidden = !ganhouFase;
    }
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' ';
    const conta = p.rapida ? n : ganhouFase ? pontos : 0, link = conviteDaPartida(ID, conta, p.rapida && DIA ? DIA : null); $('desafiar').hidden = !conta; $<HTMLAnchorElement>('desafiar').href = p.rapida ? link : link.replace(`meta%3D${conta}`, `meta%3D${conta}%26fase%3D${p.numero + 1}`);
    ranking.oferecer(p.rapida ? n : 0); mostrarTelas(); medir();
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = etapa !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = $('barra').hidden = menu; $('pausa').hidden = !pausado; $('escolha').hidden = !!(DIA || META) || fim; escolhas();
    if (pausado) {
      const p = dan.partida; $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + (p.rapida ? ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.' : ' As fases que você já venceu ficam guardadas.'); opcoes();
      mostrarEstado(milhar(p.pontos), REGRAS[ID].unidade[p.pontos === 1 ? 0 : 1], p.rapida ? linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : '') : `Fase ${p.numero + 1}: ${pedidoDaFase(p.alvos())}`);
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(som.musica)); }
  function pausar(x: boolean) { if (etapa !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); som.pausar(x); mostrarTelas(); }

  // --- fases ou rapida, e a tela das fases
  const mapa = criarMapa(caminho, n => { escolhida = n; $('tela').hidden = false; jogar(); }, () => { $('tela').hidden = false; escolhas(); $('ver-fases').focus({ preventScroll: true }); });
  const doModo = [...$('escolha').querySelectorAll<HTMLElement>('[data-modo]')], doNivel = [...$('nivel').querySelectorAll<HTMLElement>('button')];
  function escolhas() {
    for (const b of doModo) b.setAttribute('aria-pressed', String(b.dataset.modo === modo)); for (const b of doNivel) b.setAttribute('aria-pressed', String(Number(b.dataset.nivel) === nivel)); $('nivel-diz').textContent = NIVEIS[nivel]!;
    const v = $('ver-fases'), b = document.createElement('b'), s = document.createElement('span'), i = document.createElement('i'); v.hidden = modo !== 'fases'; b.textContent = `Fase ${escolhida + 1}`; s.append(b, ` ${nomeDaFase(escolhida)}`); i.textContent = 'Ver todas'; v.replaceChildren(s, i);
    $('dica').textContent = modo === 'rapida' ? DIA ? 'Hoje o tabuleiro é o mesmo para todos.' : META ? '' : `${JOGADAS} jogadas para fazer o máximo de pontos.` : '';
  }
  for (const b of doModo) b.addEventListener('click', () => { modo = b.dataset.modo === 'rapida' ? 'rapida' : 'fases'; gravar(`${ID}.modo`, modo); escolhas(); });
  for (const b of doNivel) b.addEventListener('click', () => { nivel = Number(b.dataset.nivel) as Dificuldade; gravar(`${ID}.nivel`, String(nivel)); escolhas(); });
  $('ver-fases').addEventListener('click', () => { $('tela').hidden = true; mapa.abrir(); });

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('disparada').addEventListener('click', () => { if (!jogando()) return; dan.acordar(); if (dan.premio) dan.apressar(); else if (dan.disparar()) mao.pega = -1; (document.activeElement as HTMLElement | null)?.blur(); });
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.mudo; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.abrir(); } });
  $('musica').addEventListener('click', () => { som.ligarMusica(!som.musica); gravar(`${ID}.musica`, som.musica ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && etapa === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; if (jogando()) tirarCartao(); }, true);
  addEventListener('keydown', () => { if (jogando()) tirarCartao(); });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.abrir(); }, { passive: true });
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (etapa === 'jogo' && !pausado) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && etapa === 'jogo' && !pausado) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : mapa.aberto ? $('mapa') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) { if (b.pausa) pausar(true); else if (jogando()) { if (b.confirma || b.extra || b.passo || b.lado) tirarCartao(); cmd.quadro(dt, b); } return; }
    if (el.id !== 'mapa' && passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa && !b.lado) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'mapa') { if (b.fecha) mapa.fechar(); else if (b.confirma) (document.activeElement as HTMLElement | null)?.click(); else if (b.passo || b.lado) mapa.andar(b.passo, b.lado); return; }
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro. Ao fundo da abertura, o robo joga sozinho.
  const robo = new Acaso(7); let proxima = 0;
  function passear() { if (dan.acabada) { void tela.montar(Partida.rapida(Math.floor(Math.random() * DO_DIA.length), Math.floor(Math.random() * 1e6))); proxima = t + 1.5; return; } if (!dan.livre || t < proxima) return; proxima = t + 1.1; if (dan.disparar()) return; const j = escolher(dan.partida, robo, .3); if (j) dan.trocar(j.a, j.b); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto || mapa.aberto) return;
    t += dt;
    if (etapa === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    if (etapa === 'abertura') passear(); dan.quadro(dt); if (jogando()) cmd.atender(); if (etapa === 'jogo') painel();
    if (fimEm && t >= fimEm) terminar();
    if (cartaoAte && t > cartaoAte) tirarCartao(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { tela.desenhar(); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || mapa.aberto) return;
    desenhar(); nitidez.quadro(etapa === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = (motivo: 'erro' | 'video' = 'erro') => { cancelAnimationFrame(andando); andando = -1; pararComAviso(motivo, () => { guardarNoMeio(); etapa = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, () => pararJogo()), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };
  $('cena').addEventListener('webglcontextlost', e => { e.preventDefault(); pararJogo('video'); });

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}${FASE ? ` na fase ${FASE}` : ''}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  medir(); await tela.montar(DIA ? Partida.rapida(DIA) : modo === 'fases' ? new Partida(escolhida, 1, false, 1) : Partida.rapida(0)); medir(); await document.fonts?.load('20px "Lilita One"').catch(() => { /* sem a letra, vai a Rubik */ });
  for (let i = 0; i < 60; i++) dan.quadro(1 / 60); avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas(); medir();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar, tela,
    /** Avanca a animacao ate a pessoa poder jogar, ou a partida acabar. */
    parar(seg = 60) { for (let n = 0; n < seg * 60 && etapa === 'jogo' && !(dan.livre && !fimEm); n++) avancar(1 / 60); },
    /** Joga sozinho, pelo mesmo caminho de quem joga. */
    robo(jogadas: number, desleixo = .35) { for (let n = 0; n < jogadas && etapa === 'jogo'; n++) { this.parar(); if (etapa !== 'jogo') return; if (dan.disparar()) continue; const j = escolher(dan.partida, robo, desleixo); if (!j) return; dan.trocar(j.a, j.b); this.parar(); } },
    fase(n: number, dificuldade: Dificuldade = 1) { modo = 'fases'; escolhida = n; nivel = dificuldade; pausado = false; iniciar(); }, rapida(dia = 0, semente = 1) { modo = 'rapida'; iniciar(); void tela.montar(Partida.rapida(dia, semente)); montarPlacar(); medir(); },
    encherMedidor() { dan.partida.tab.carga = 50; }, partida: () => dan.partida, dica: () => escolher(dan.partida, robo, 0), acharJogada: () => dan.partida.tab.jogadas()[0],
    naTela: (i: number) => tela.naTela(i),
    estado: () => ({ etapa, pausado, modo, fase: dan.partida.numero, pontos: dan.partida.pontos, restam: dan.partida.restam, livre: dan.livre && !fimEm, animando: dan.fase.e, premio: dan.premio, carga: dan.partida.tab.carga, cursor: mao.cursor, pega: mao.pega, vencidas: caminho.vencidas, toque: cmd.toque, nivel: nitidez.nivel, celula: tela.lugares.c, emPe: tela.emPe }),
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
