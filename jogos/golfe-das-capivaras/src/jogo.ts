// Golfe das Capivaras. Este arquivo liga a partida (partida.ts), a barra da tacada (barra.ts) e o desenho (cena.ts) as pecas comuns da Jogarena: telas, tutorial,
// pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. O porque de cada parte esta em docs/guias/padrao-dos-jogos.md.
import './jogo.css';
import { carregar, type Material } from './arquivos.ts';
import { criarBarra } from './barra.ts';
import { criarCamera } from './camera.ts';
import { criarCena } from './cena.ts';
import { criarComandos } from './comandos.ts';
import { BURACOS, lugar, NOMES, Partida, PUTTER, TACOS, type Aviso, type Capivara, type Feito, type Resultado } from './partida.ts';
import { criarSom } from './som.ts';
import { adiantar } from '../../comum/adiantar.ts';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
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

/** O mesmo da pasta, do endereco e do que fica guardado. O tipo so conhece os jogos prontos; por isso a volta por string. */
const ID = 'golfe-das-capivaras' as string as Exclude<Jogo, 'defenda-o-fogo'>;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo, sorteada = () => crypto.getRandomValues(new Uint32Array(1))[0]!;
const tacadas = (n: number) => `${n} ${n === 1 ? 'tacada' : 'tacadas'}`, metros = (d: number) => d < 10 ? `${d.toFixed(1).replace('.', ',')} m` : `${Math.round(d)} m`;

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), tela = $<HTMLCanvasElement>('cena'), som = criarSom(comecaMudo(), volumeGeral()), manual = TESTE && HASH.has('manual'), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  const cena = criarCena(tela, leve), camera = criarCamera(cena.camera), barra = criarBarra();
  type Fase = 'abertura' | 'jogo' | 'fim'; type Momento = 'passeio' | 'mira' | 'voo' | 'fim-da-tacada' | 'buraco' | 'troca';
  let fase: Fase = 'abertura', momento: Momento = 'mira', pausado = false, esgotou = false, vale = false, t = 0, noMomento = 0, abrindo = false;
  /** O que ja veio: a proxima partida livre usa a semente que ja esta baixada. */
  let proxima = { semente: DIA || sorteada(), material: null as Material | null };
  let partida!: Partida, material!: Material, sementeDe = proxima.semente, recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0), passeia = ler(`${ID}.passeio`) !== 'nao' && !calmo, larg = 1, alt = 1;
  /** O que a tela mostra durante a tacada: a partida ja sabe o fim, mas a pessoa ainda nao viu. */
  let voo: { r: Resultado; avisos: Aviso[]; t: number; i: number; toque: number; putt: boolean; bichos: Capivara[]; parte: number } | null = null, bola = { x: 0, y: 0, z: 0 }, mostrados = 0, deCima = false, jaCamera = true, erroDaLinha: number | null = null;
  const jogando = () => fase === 'jogo' && !pausado, relogio = () => manual ? t * 1000 : performance.now(), ir = (m: Momento) => { momento = m; noMomento = 0; };
  const cmd = criarComandos(() => jogando() && !tutorial.aberto, tela, { tacar: h => tacar(manual ? relogio() : h), taco: trocar, ver, arrastar(dx) { if (momento === 'mira' && barra.fase === 'parada') virar(-dx * (partida.ePutt ? .8 : 1.1)); }, correndo: () => barra.fase !== 'parada' }), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga e lembra o que o aparelho aguentou.
  const DEGRAUS = [{ pontos: 3.7e6, teto: 2 }, { pontos: 2.3e6, teto: 1.75 }, { pontos: 1.4e6, teto: 1.5 }, { pontos: 8e5, teto: 1.15 }, { pontos: 4.5e5, teto: 1 }];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, inicio: leve ? 1 : 0, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() {
    larg = Math.max(1, document.documentElement.clientWidth); alt = Math.max(1, document.documentElement.clientHeight); const d = DEGRAUS[nitidez.nivel]!;
    cena.medir(larg, alt, Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(d.pontos / (larg * alt))), nitidez.nivel);
  }
  addEventListener('resize', () => { medir(); if (fase === 'jogo') acharFundo(); if (pausado) desenhar(); }); medir();
  // O aparelho pode tirar a placa de video do jogo: pausa, e o campo volta com ela.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); if (jogando()) pausar(true); });
  tela.addEventListener('webglcontextrestored', () => { cena.renderer.shadowMap.needsUpdate = true; medir(); desenhar(); });

  // --- recados
  let recadoAte = 0, falaEm = 0, aula = '';
  function recado(texto: string, seg = 1.8, menor = '', tom = '') {
    const r = $('recado'); r.textContent = texto; if (menor) { const m = document.createElement('small'); m.textContent = menor; r.append(m); } r.className = 'vivo ' + tom; recadoAte = t + seg;
  }
  /** Escreve so quando muda: o painel e refeito a cada quadro. */
  const escritos = new Map<string, string>(), escrever = (id: string, x: string) => { if (escritos.get(id) !== x) { escritos.set(id, x); $(id).textContent = x; } }, estilo = (id: string, qual: string, x: string) => { if (escritos.get(id + qual) !== x) { escritos.set(id + qual, x); $(id).style.setProperty(qual, x); } };
  function painel() {
    if (!recadoAte && momento === 'mira') { const m = missoes.ver(mostrados, feitos); if (m) { recado(m, 2.2); $('falado').textContent = m; } }
    const c = partida.campo, f = c.bandeira, emVoo = momento === 'voo' || momento === 'fim-da-tacada', d = Math.hypot(f.x - bola.x, f.z - bola.z), mira = momento === 'mira', putt = partida.ePutt;
    escrever('pontos', String(mostrados)); escrever('rotulo', `Buraco ${partida.buraco + 1} de ${BURACOS} · par ${c.par}`); escrever('tacadas', momento === 'passeio' || momento === 'troca' ? `${c.comprimento} m até o green` : `${emVoo || momento === 'buraco' ? '' : `${partida.tacadas + 1}ª tacada · `}${metros(d)}`);
    const [vx, , vz] = partida.vento, v = Math.hypot(vx, vz) * 3.6, giro = Math.round((partida.mira - Math.atan2(vx, vz)) * 180 / Math.PI), desnivel = c.terreno(f.x, f.z) - c.terreno(partida.bola.x, partida.bola.z);
    $('vento').hidden = !!recadoAte || momento === 'buraco' || momento === 'troca' || (putt && !mira && !emVoo) || putt; if (!$('vento').hidden) { estilo('seta', 'rotate', `${deCima ? Math.round((Math.atan2(f.x - bola.x, f.z - bola.z) - Math.atan2(vx, vz)) * 180 / Math.PI) : giro}deg`); escrever('forca-do-vento', v < 1 ? 'Sem vento' : `Vento ${Math.round(v)} km/h`); }
    // Embaixo: o taco, a barra e o botao. Somem enquanto a bola anda.
    $('baixo').hidden = !mira; $('ver').hidden = !mira; if (mira) {
      const taco = TACOS[partida.taco]!, chao = lugar(partida.chao), alcance = putt ? partida.escala : partida.alcance(); escrever('taco', taco.nome); escrever('alcance', putt ? `até ${metros(alcance)}` : `${Math.round(alcance)} m`);
      escrever('onde', [chao.nome, Math.abs(desnivel) >= (putt ? .03 : 1) ? `${putt ? 'buraco' : 'bandeira'} ${putt ? `${Math.round(Math.abs(desnivel) * 100)} cm` : metros(Math.abs(desnivel))} ${desnivel > 0 ? 'acima' : 'abaixo'}` : ''].filter(Boolean).join(' · '));
      const agora = relogio(), onde = barra.lugar(agora), pct = (x: number) => `${((Math.max(-.12, Math.min(1, x)) + .12) / 1.12 * 100).toFixed(1)}%`, anda = barra.fase !== 'parada'; estilo('ponteiro', 'left', pct(anda ? onde : 0)); estilo('cheio', 'width', `${((barra.fase === 'forca' ? Math.max(0, onde) : barra.fase === 'linha' ? barra.forca : 0) / 1.12 * 100).toFixed(1)}%`);
      const m = sugestao().parte; $('marca').hidden = m > 1; estilo('marca', 'left', pct(m)); $('mosca').hidden = putt; const fx = barra.fase === 'linha' ? barra.faixa : .035; estilo('mosca', 'left', pct(-fx)); estilo('mosca', 'width', `${(fx * 2 / 1.12 * 100).toFixed(1)}%`);
      escrever('tacar-texto', barra.fase === 'parada' ? 'Tacada' : barra.fase === 'forca' ? 'Força!' : 'Linha!'); $('barra').dataset.fase = barra.fase; $('ver').setAttribute('aria-pressed', String(deCima));
    }
    const novato = partida.buraco === 0 || putt && partida.buraco < 2, toque = cmd.toque ? 'Toque' : cmd.temControle ? 'Aperte A' : 'Clique ou aperte Espaço';
    const nova = !mira || !novato ? '' : barra.fase === 'forca' ? (sugestao().parte > 1 ? `${toque} na força máxima` : `${toque} na marca da bandeira`) : barra.fase === 'linha' ? `${toque} de novo na faixa amarela` : putt ? 'Vire até a linha passar pelo buraco' : `${cmd.temControle && !cmd.toque ? 'Mire com o analógico' : cmd.toque ? 'Arraste para mirar' : 'Mire com ← →'}. ${toque} para começar`;
    if (nova !== aula) { aula = nova; $('aula').textContent = nova; }
    const p = cena.projetar(f.x, cena.topo, f.z), longe = d > 25 && p.frente && !deCima && momento !== 'buraco' && momento !== 'troca'; $('alvo').hidden = !longe || p.x < .02 || p.x > .98 || p.y < .02; if (!$('alvo').hidden) { $('alvo').style.transform = `translate(${(p.x * larg).toFixed(1)}px,${(p.y * alt).toFixed(1)}px) translate(-50%,-100%)`; escrever('ate', metros(d)); }
    // O que so esta desenhado tambem e dito, com pausa entre as frases, para quem usa leitor de tela.
    if (mira && t > falaEm) { falaEm = t + 12; $('falado').textContent = `${valor(mostrados)}. Buraco ${partida.buraco + 1}, par ${c.par}, ${partida.tacadas + 1}ª tacada, ${metros(d)} até a bandeira, ${lugar(partida.chao).nome}, ${TACOS[partida.taco]!.nome}.`; }
  }

  // --- a mira: a forca sugerida e, no putt, o caminho da bola. A conta do putt e cara: so quando a mira muda, e no maximo dez vezes por segundo.
  let feita = '', feitaEm = -1, conta: { parte: number; pontos: { x: number; z: number }[] } = { parte: 1, pontos: [] };
  function sugestao() {
    const chave = [partida.buraco, partida.tacadas, partida.taco, partida.mira.toFixed(4)].join(); if (chave === feita || (partida.ePutt && t - feitaEm < .1 && feita.startsWith([partida.buraco, partida.tacadas, partida.taco].join() + ','))) return conta; feita = chave; feitaEm = t;
    if (partida.ePutt) { const { parte, pontos } = partida.marcaDoPutt(); let soma = 9; const passo = Math.max(.14, partida.distancia / 40); conta = { parte, pontos: pontos.filter((p, i) => { if (i) soma += Math.hypot(p.x - pontos[i - 1]!.x, p.z - pontos[i - 1]!.z); if (soma < passo) return false; soma = 0; return true; }) }; }
    else { const parte = partida.marca, vai = Math.min(partida.distancia, partida.alcance() * 1.05), n = 26; conta = { parte, pontos: Array.from({ length: n }, (_, i) => { const d = 3 + (vai - 6) * i / n; return { x: partida.bola.x + Math.sin(partida.mira) * d, z: partida.bola.z + Math.cos(partida.mira) * d }; }) }; } return conta;
  }
  function virar(a: number) { partida.mira += a; }
  function trocar(passo: number) { if (!jogando() || momento !== 'mira' || barra.fase !== 'parada') return; const antes = partida.taco; partida.trocar(passo); if (partida.taco !== antes) { som.toque(passo < 0); $('falado').textContent = TACOS[partida.taco]!.nome; } }
  function ver() { if (!jogando() || momento !== 'mira' || barra.fase !== 'parada') return; deCima = !deCima; jaCamera = true; som.toque(deCima); }
  /** O botao unico: pula o passeio e o cartao, ou anda a barra. */
  function tacar(hora: number) {
    if (!jogando()) return; som.abrir(); if (momento === 'passeio') { if (noMomento > .25) mirar(); return; } if (momento === 'buraco') { if (noMomento > .6) noMomento = 99; return; } if (momento !== 'mira') return;
    if (deCima) { deCima = false; jaCamera = true; if (barra.fase === 'parada') return; } if (barra.fase === 'parada') { barra.comecar(hora, partida.ePutt); som.toque(true); return; }
    const sai = barra.tocar(hora); if (sai) soltar(sai); else if (barra.fase === 'linha') { som.trava(); vibrar(.2, 10); }
  }
  /** Onde comecam os botoes, em partes da altura da tela, ja com o lugar da dica: a camera poe a bola acima daqui. */
  let fundo = .8; const acharFundo = () => { const b = $('baixo'), antes = b.hidden; b.hidden = false; const y = $('escolha').getBoundingClientRect().top; b.hidden = antes; if (y > 0) fundo = (y - (alt <= 480 ? 6 : 58)) / alt; };
  function mirar() { acharFundo(); ir('mira'); jaCamera = true; deCima = false; barra.parar(); bola = noChao(); feita = ''; cena.hasteDentro(!partida.ePutt || partida.distancia > 2.5); som.vento(Math.hypot(...partida.vento)); }
  const noChao = () => { const { x, z } = partida.bola; return { x, y: partida.campo.altura(x, z) + .0214, z }; };
  function soltar({ parte, erro }: { parte: number; erro: number }) {
    const putt = partida.ePutt, bichos = partida.capivaras.map(k => ({ ...k })), avisos = partida.bater(parte, erro), [a] = avisos; if (a?.tipo !== 'tacada') return; barra.parar(); cena.golfista.bater(); if (!calmo && !putt) camera.impacto(.45 + parte * .55); erroDaLinha = putt ? null : erro;
    voo = { r: a.r, avisos: avisos.slice(1), t: 0, i: 0, toque: 0, putt, bichos, parte }; ir('voo'); som.tacada(putt ? parte : parte * Math.min(1, TACOS.indexOf(a.taco) < PUTTER - 2 ? 1 : .7), putt); vibrar(putt ? .2 : .35 + parte * .4, putt ? 12 : 28);
    if (!putt) { const chao = partida.campo.chao(bola.x, bola.z); if (chao === 'sand') cena.respingar(bola.x, bola.y, bola.z, '#ead9ae', 4, 26); else cena.respingar(bola.x, bola.y, bola.z, '#5c8a3a', chao === 'tee' ? 1.8 : 2.6, chao === 'tee' ? 8 : 14, .45); if (!erro) { som.mosca(); recado('Na mosca!', 1.1, '', 'bom'); } else if (Math.abs(erro) > .45) recado(erro < 0 ? 'Cedo demais: foi para a esquerda' : 'Tarde demais: foi para a direita', 1.6); }
  }

  /** A bola anda pelo caminho ja calculado; os toques soltam som e respingo na hora certa. */
  function voar(dt: number) {
    const w = voo!, { pontos: l, toques } = w.r; w.t += dt * (cmd.acelera && w.t > .35 ? 3 : 1); while (w.i < l.length - 2 && l[w.i + 1]!.t < w.t) w.i++;
    const a = l[w.i]!, b = l[Math.min(l.length - 1, w.i + 1)]!, k = Math.max(0, Math.min(1, (w.t - a.t) / Math.max(1e-6, b.t - a.t))), v = { x: (b.x - a.x) / Math.max(.004, b.t - a.t), y: 0, z: (b.z - a.z) / Math.max(.004, b.t - a.t) }; bola = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    for (; w.toque < toques.length && toques[w.toque]!.t <= w.t; w.toque++) {
      const q = toques[w.toque]!; som.chao(q.oque, q.forca); if (q.oque === 'water') { cena.respingar(q.x, partida.campo.altura(q.x, q.z), q.z, '#dff2fb', 5, 34); vibrar(.5, 60); } else if (q.oque === 'sand') cena.respingar(q.x, q.y, q.z, '#ead9ae', Math.min(4, q.forca * .25), 16); else if (q.oque === 'folhas') cena.respingar(q.x, q.y, q.z, '#4c7a35', 1.6, 10); else if (q.oque === 'capivara') { cena.pular(q.x, q.z); recado('Quase acordou a capivara!', 1.8); vibrar(.4, 40); } else if (q.oque === 'haste') vibrar(.4, 25);
    }
    if (w.putt && Math.hypot(bola.x - partida.campo.bandeira.x, bola.z - partida.campo.bandeira.z) < 2) cena.hasteDentro(false, false);
    camera.seguir(partida.campo, bola, v, w.putt, dt, calmo); if (w.t >= l.at(-1)!.t) { bola = { ...l.at(-1)! }; ir('fim-da-tacada'); chegou(w.avisos, w.r); }
  }
  let feito: Feito | null = null;
  function chegou(avisos: Aviso[], r: Resultado) {
    feito = null; for (const a of avisos) {
      if (a.tipo === 'agua') recado('Na água!', 2.2, 'Mais uma tacada na conta'); else if (a.tipo === 'fora') recado('Fora do campo!', 2.2, 'Mais uma tacada na conta, do mesmo lugar'); else if (a.tipo === 'parou' && r.noGreen && !voo!.putt) recado('No green!', 1.4, `${metros(Math.hypot(r.fim.x - partida.campo.bandeira.x, r.fim.z - partida.campo.bandeira.z))} até o buraco`, 'bom'); else if (a.tipo === 'parou' && r.raspou) recado('Raspou na borda!', 1.4);
      else if (a.tipo === 'buraco') { feito = a.feito; const s = feito.tacadas - feito.par, antes = mostrados; mostrados = partida.pontos; som.buraco(feito.desistiu ? 3 : s); if (!feito.desistiu) { cena.golfista.festejar(); if (!calmo) { const f = partida.campo.bandeira; cena.festa(f.x, partida.campo.altura(f.x, f.z) + .1, f.z, s < 0 ? 90 : s === 0 ? 60 : 24); } } if (r.naCova) vibrar(.7, 80);
        const nome = feito.desistiu ? 'Próximo buraco' : feito.tacadas === 1 ? 'Buraco em uma!' : `${NOMES[s] ?? tacadas(feito.tacadas)}${s <= 0 ? '!' : ''}`; recado(`${nome}${feito.pontos ? ` +${feito.pontos}` : ''}`, 60, [feito.desistiu ? 'Limite de tacadas neste buraco' : tacadas(feito.tacadas), ...a.premios].join(' · '), s <= 0 && !feito.desistiu ? 'bom' : ''); $('falado').textContent = $('recado').textContent;
        if (ALVO && mostrados >= ALVO && antes < ALVO) som.nota(1047, .5, .12, .9); }
    }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function montar() { cena.grama(material.grama); cena.montar(partida.campo, material.arvores, partida.buraco + 1); bola = noChao(); cena.virarPano(partida.vento[0], partida.vento[2] || .01); }
  async function iniciar() {
    if (naTela() || abrindo) return; som.abrir(); const p = proxima;
    if (!p.material) {
      abrindo = true; const b = $<HTMLButtonElement>('jogar'), texto = b.textContent; b.textContent = 'Preparando o campo…'; b.setAttribute('aria-busy', 'true'); pausado = false; if (fase === 'jogo') { fase = 'fim'; mostrarTelas(); }
      try { p.material = await carregar(p.semente, DIA); } catch (e) { console.warn(e); $('texto').textContent = 'O campo não chegou. Confira a internet e tente de novo.'; return; } finally { abrindo = false; b.textContent = texto; b.removeAttribute('aria-busy'); } if (document.hidden) return;
    }
    material = p.material; sementeDe = p.semente; partida = new Partida(p.semente, material.campos, DIA); proxima = { semente: DIA || sorteada(), material: DIA ? material : null }; vale = DIA === diaDeHoje();
    fase = 'jogo'; pausado = false; mostrados = 0; falaEm = t + 6; recadoAte = 0; aula = ''; voo = null; $('recado').className = ''; $('aula').textContent = ''; cmd.soltar(); montar(); som.pausar(false); mostrarTelas(); passear();
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (ALVO) recado(`${FACA} ${valor(ALVO)}!`, 3); painel(); (document.activeElement as HTMLElement | null)?.blur();
  }
  /** Cada buraco comeca com um voo curto ate a bandeira. */
  function passear() { cena.hasteDentro(true); if (passeia) ir('passeio'); else mirar(); }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(() => void iniciar(), META, DIA); else void iniciar(); }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  /** O que as conquistas e as missoes medem. */
  const feitos = () => { const f = partida.feitos; return { pares: f.pares, birdies: f.birdies, umaSo: f.umaSo, putt: f.putt, longe: f.longe, perto: f.perto, green: f.green, secos: f.secos, capivaras: f.capivaras, areia: f.areia, mosca: f.mosca, buracos: f.buracos }; };
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = partida.pontos, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    const premio = registrar(ID, n, vale ? DIA : null, { ...feitos() }); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida.pontos) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; cmd.soltar(); recadoAte = 0; $('recado').className = ''; guardarTempo(); const { n, novo, premio } = guardarPontos(); ganhas = []; const { cartao, saldo } = partida, soma = cartao.reduce((s, c) => s + c.tacadas, 0);
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `${material.arvores ? partida.roteiro.nome + ': ' : ''}${tacadas(soma)}, ${saldo === 0 ? 'no par' : saldo < 0 ? `${-saldo} abaixo do par` : `${saldo} acima do par`}. ${cartao.map(c => `${c.tacadas}`).join(', ')} nos ${BURACOS} buracos.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); mostrarTelas(); adiantarProxima();
  }
  /** Enquanto a pessoa le o resultado, o proximo campo ja vem. Se falhar, ele e pedido de novo no botao. */
  function adiantarProxima() { const p = proxima; if (!p.material) carregar(p.semente, DIA).then(m => { p.material = m; }, () => { /* tenta de novo no botao */ }); }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela(); $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; som.baixar(menu);
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(mostrados), REGRAS[ID].unidade[mostrados === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('passeio').setAttribute('aria-pressed', String(passeia)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; if (x && barra.fase !== 'parada') barra.parar(); cmd.soltar(); guardarTempo(); som.pausar(x); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  // Quem recomeca na partida livre joga de novo o mesmo campo, que ja esta pronto.
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; if (!DIA && !proxima.material) proxima = { semente: sementeDe, material }; void iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.mudo; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.abrir(); } });
  $('passeio').addEventListener('click', () => { passeia = !passeia; gravar(`${ID}.passeio`, passeia ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.abrir(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null, b = cmd.botoes(dt, !el);
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) { if (b.pausa) pausar(true); return; }
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  function mover(dt: number) {
    noMomento += dt; camera.passar(dt); if (fase !== 'jogo') { camera.sobrevoar(partida.campo, calmo ? .3 : .5 - Math.cos(t * .07 + 1.1) * .34, .7); return; }
    som.ambiente(dt);
    if (momento === 'passeio') { camera.sobrevoar(partida.campo, Math.min(1, noMomento / 4.4)); if (noMomento > 4.7) mirar(); }
    else if (momento === 'mira') {
      const lado = barra.fase === 'parada' ? cmd.mirar(dt) : 0; if (lado) virar(-lado * dt * (partida.ePutt ? .5 : .75));
      const sai = barra.passar(relogio()); if (sai === 'cancelou') recado('Tacada cancelada', 1); else if (sai) soltar(sai);
      if (momento === 'mira') { if (deCima) camera.deCima(partida.campo, bola); else camera.mirar(partida.campo, bola, partida.mira, partida.ePutt, dt, jaCamera || calmo, fundo); jaCamera = false; }
    } else if (momento === 'voo') voar(dt);
    else if (momento === 'fim-da-tacada') { camera.seguir(partida.campo, bola, { x: 0, y: 0, z: 0 }, voo!.putt, dt, calmo); if (noMomento > (feito ? .5 : voo!.avisos.some(a => a.tipo !== 'parou') ? 1.7 : .9)) { if (feito) ir('buraco'); else mirar(); } }
    else if (momento === 'buraco') { if (noMomento > 3.4) { recadoAte = t; partida.proximo(); if (partida.acabou) { terminar(); return; } ir('troca'); $('veu').className = 'fechado'; } }
    else if (momento === 'troca' && noMomento > .28) { montar(); $('veu').className = ''; passear(); mover(1e-4); }
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } cenario(dt); if (fase === 'jogo') painel();
  }
  /** So as fotos do site trocam a camera. */
  let pose: { olho: [number, number, number]; alvo: [number, number, number]; golfista?: [number, number] } | null = null;
  function cenario(dt: number) {
    const mira = fase === 'jogo' && momento === 'mira', andando = fase === 'jogo' && (momento === 'voo' || momento === 'fim-da-tacada' || momento === 'buraco');
    if (TESTE && pose) { cena.camera.up.set(0, 1, 0); cena.camera.position.set(...pose.olho); cena.camera.lookAt(...pose.alvo); } cena.camera.updateMatrixWorld(); cena.longe(mira && deCima);
    cena.bola(bola.x, bola.y, bola.z, !(andando && voo!.r.naCova && momento !== 'voo')); const g = cena.golfista; if (mira && !deCima) { const putt = partida.ePutt; g.por(bola, partida.mira, putt ? 'putter' : partida.taco < 2 ? 'madeira' : 'ferro'); g.preparar(barra.fase === 'parada' ? 0 : Math.max(0, barra.lugar(relogio())), putt, calmo ? 0 : t * 2); g.passar(dt, putt, null); if (TESTE && pose?.golfista) { g.preparar(pose.golfista[0], putt, 0); for (let i = 0; i < 40; i++) g.passar(.05, putt, pose.golfista[1]); } } else if (andando && voo) g.passar(dt, voo.putt, 1.15); else g.esconder();
    cena.capivaras(andando ? voo!.bichos : partida.capivaras, calmo ? 0 : t, dt, bola);
    if (andando && voo) { const l = voo.r.pontos, n = Math.min(80, voo.i + 1), q = Array.from({ length: n }, (_, k) => l[Math.floor(k * voo!.i / Math.max(1, n - 1))]!); q.push(bola as (typeof l)[number]); cena.rastro(q); } else cena.rastro([]);
    if (mira && barra.fase !== 'linha' && !pose) { const s = sugestao(), d = Math.min(partida.distancia, partida.alcance() * 1.05), b = partida.bola; cena.mira(s.pontos, partida.ePutt ? null : { x: b.x + Math.sin(partida.mira) * d, z: b.z + Math.cos(partida.mira) * d, r: Math.max(1.2, d * .03) }); } else cena.mira([], null);
  }
  let dtDaImagem = 0; const desenhar = () => { cena.desenhar(calmo ? 0 : t, dtDaImagem); dtDaImagem = 0; };
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora; dtDaImagem = dt;
    avancar(dt, real / 1000); if (pausado) return; desenhar(); nitidez.quadro(fase === 'jogo' && momento !== 'troca' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  sementeDe = proxima.semente; try { material = proxima.material = await carregar(proxima.semente, DIA); } catch (e) { console.error(e); semJogo('O campo não chegou. Confira a internet e abra de novo.'); return; }
  partida = new Partida(proxima.semente, material.campos, DIA); montar(); mover(1 / 60); cenario(1 / 60); await adiantar(cena.renderer as never, () => cena.desenhar(0, 0, true)); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Joga sozinho. seg: segundos de jogo, sem pintar. erro: de 0, que joga certo, a 1, que e quem comeca. */
    robo(seg: number, erro = 0) { let s = 7; const sorte = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; if (momento === 'passeio') mirar(); if (momento === 'mira') soltar(partida.piloto(erro, sorte)); mover(1 / 30); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } } if (fase === 'jogo') { cenario(1 / 30); painel(); } },
    /** Para as fotos: outro campo, ja no buraco e na tacada pedidos. */
    async cena(semente: number, dia: number, buraco = 0, n = 0) { material = await carregar(semente, dia); partida = new Partida(semente, material.campos, dia); for (let g = 0; g < 60 && partida.buraco < buraco; g++) { const { parte, erro } = partida.piloto(); partida.bater(parte, erro); partida.proximo(); } for (let i = 0; i < n; i++) { const { parte, erro } = partida.piloto(); partida.bater(parte, erro); } fase = 'jogo'; mostrarTelas(); montar(); mirar(); avancar(1 / 60); desenhar(); },
    tacar: soltar, piloto: (mao = 0) => partida.piloto(mao, Math.random), posar(x: typeof pose) { pose = x; cenario(0); desenhar(); }, partida: () => partida, mirar, renderer: cena.renderer,
    estado: () => ({ fase, momento, pausado, pontos: partida.pontos, mostrados, buraco: partida.buraco, tacadas: partida.tacadas, distancia: partida.distancia, taco: partida.taco, mira: partida.mira, barra: barra.fase, lugar: barra.lugar(relogio()), forca: barra.forca, erro: erroDaLinha, marca: sugestao().parte, deCima, bola, feitos: { ...feitos() }, paisagem: partida.roteiro.paisagem, toque: cmd.toque, passeia, nivel: nitidez.nivel }),
  } });
  if (!manual) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => { comecar().catch((e: unknown) => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }); }, 30));
