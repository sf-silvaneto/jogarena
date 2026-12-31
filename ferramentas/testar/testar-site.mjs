// Abre as paginas do site em tamanho de celular e de computador e falha se algo quebrar.
//   npm run testar:site     (precisa do Chrome)
import { spawn } from 'node:child_process';
import { comTutorialVisto } from './tutorial-visto.mjs';
import { existsSync, readdirSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prontos, montarAlbum, muitosJogos, semProcura, sugestoes, tiposPara } from '../../site/src/jogos.ts';
import { cartaDoDia, diaDeHoje } from '../../jogos/comum/album.ts';
import { REGRAS, FICHAS, IDS } from '../../jogos/cadastro.ts';
import { tempoMinimo } from '../../servidor/ranking.ts';
/** Troca o jogo em destaque pela miniatura dele. */
const trocarPara = async (p, nome) => { await p.locator('.miniaturas-do-palco').getByRole('button', { name: nome, exact: true }).click(); await p.locator(`.palco h2:text-is("${nome}")`).waitFor({ timeout: 5000 }).catch(() => { throw new Error(`a miniatura nao levou o palco a ${nome}`); }); };
/** O jogo marcado na fila do palco: qual e, e quantos ha. */
const marcado = p => p.evaluate(() => { const l = [...document.querySelectorAll('.miniaturas-do-palco button')]; return `${l.findIndex(b => b.getAttribute('aria-pressed') === 'true') + 1} de ${l.length}`; });

const FOGO = REGRAS['defenda-o-fogo'].nome, SERRA = REGRAS['drift-na-serra'].nome, LAGO = REGRAS['drift-no-lago'].nome, TEMPORAL = REGRAS['resgate-no-temporal'].nome, DESENHE = REGRAS['desenhe-e-corra'].nome, SAMURAI = REGRAS['samurai-saltador'].nome, VOO = REGRAS['voo-na-costa'].nome, AXOLOTE = REGRAS['axolote-na-tinta'].nome, BIKE = REGRAS['bike-na-ladeira'].nome, RASANTE = REGRAS['rasante-na-montanha'].nome, NEVE = REGRAS['manobras-na-neve'].nome, KART = REGRAS['kart-dos-bichos'].nome, RALI = REGRAS['rali-na-chuva'].nome, ROBOS = REGRAS['robos-no-subsolo'].nome, FAROL = REGRAS['do-lago-ao-farol'].nome, CANION = REGRAS['saltos-no-canion'].nome, DUELO = REGRAS['duelo-de-dragoes'].nome, ILHA = REGRAS['vida-na-ilha'].nome, PESCA = REGRAS['pesca-em-alto-mar'].nome, MOTO = REGRAS['moto-a-mil'].nome, MONSTRO = REGRAS['monstro-guloso'].nome, SINUCA = REGRAS['sinuca-do-caramelo'].nome, BASQUETE = REGRAS['basquete-no-terraco'].nome, GOLFE = REGRAS['golfe-das-capivaras'].nome, TRINCA = REGRAS['trinca-do-toto'].nome, PULA = REGRAS['pula-pula-nas-nuvens'].nome, SKATE = REGRAS['skate-no-expediente'].nome, PEDRA = REGRAS['pedra-no-rio'].nome, PINGUE = REGRAS['pingue-pongue-relampago'].nome, SAPO = REGRAS['sapo-estagiario'].nome, CATA = REGRAS['cata-certo'].nome, XADREZ = REGRAS['xadrez-de-caderno'].nome, REI = REGRAS['rei-cansado'].nome;

let chromium;
try { ({ chromium } = await import('playwright-core')); }
catch { console.error('Falta o playwright-core. Rode: npm install'); process.exit(1); }

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const fotos = join(raiz, 'ferramentas', 'fotos');
mkdirSync(fotos, { recursive: true });
const porta = 5199, base = `http://localhost:${porta}`;
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const abrir = (p, extra) => spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(raiz, 'ferramentas', 'servidor.mjs')], { env: { ...process.env, PORT: String(p), ...extra }, stdio: ['ignore', 'pipe', 'inherit'] });
// O segundo imita o site sem banco: o ranking precisa sumir sem erro.
const servidor = abrir(porta), semBanco = abrir(porta + 1, { RANKING: 'desligado' });
let nav;

// Busca e filtros ficam escondidos com poucos jogos, mas a regra continua conferida aqui.
function album() {
  const ver = (procura, favoritos = []) => montarAlbum(prontos, favoritos, { ...semProcura, ...procura }).map(jogo => jogo.nome).join();
  exigir(ver({}) === `${FOGO},${SERRA},${LAGO},${TEMPORAL},${DESENHE},${SAMURAI},${VOO},${AXOLOTE},${BIKE},${RASANTE},${NEVE},${KART},${RALI},${ROBOS},${FAROL},${CANION},${DUELO},${ILHA},${PESCA},${MOTO},${MONSTRO},${SINUCA},${BASQUETE},${GOLFE},${TRINCA},${PULA},${SKATE},${PEDRA},${PINGUE},${SAPO},${CATA},${XADREZ},${REI}`, 'album: sem procura faltou jogo');
  exigir(ver({ tipo: 'faceis' }) === `${TEMPORAL},${DESENHE},${AXOLOTE},${BIKE},${KART},${ILHA},${MONSTRO},${TRINCA},${PEDRA},${CATA}`, 'album: filtro de faceis errado');
  exigir(ver({ tipo: 'rapidos' }) === `${DESENHE},${VOO},${BIKE},${NEVE},${CANION},${MOTO},${MONSTRO},${BASQUETE},${PULA},${SKATE},${PEDRA},${CATA}`, 'album: filtro de rapidos errado');
  { const d = Date.parse('2026-12-30') / 86_400_000, novos = dia => montarAlbum(prontos, [], { ...semProcura, tipo: 'novos' }, false, dia).map(j => j.nome).join(); exigir(novos(d) === `${PESCA},${MOTO},${MONSTRO},${SINUCA},${BASQUETE},${GOLFE},${TRINCA},${PULA},${SKATE},${PEDRA},${PINGUE},${SAPO},${CATA},${XADREZ},${REI}` && novos(d + 60) === '' && tiposPara(prontos, d).includes('novos') && !tiposPara(prontos, d + 60).includes('novos'), 'album: filtro de novos errado'); }
  exigir(tiposPara(prontos, null).includes('Estratégia') && ver({ tipo: 'Estratégia' }) === `${FOGO},${TRINCA},${XADREZ},${REI}`, 'album: filtro de categoria errado');
  exigir(ver({ tipo: 'leves' }) === `${FOGO},${SERRA},${TEMPORAL},${DESENHE},${SAMURAI},${AXOLOTE},${BIKE},${RASANTE},${NEVE},${KART},${RALI},${CANION},${ILHA},${MONSTRO},${SINUCA},${BASQUETE},${GOLFE},${TRINCA},${PULA},${PEDRA},${PINGUE},${SAPO},${CATA},${XADREZ},${REI}`, 'album: filtro de jogos leves errado');
  exigir(ver({ tipo: 'Corrida' }) === `${SERRA},${LAGO},${DESENHE},${AXOLOTE},${BIKE},${KART},${RALI},${FAROL},${CANION},${MOTO},${PULA}`, 'album: categoria errada'); exigir(tiposPara(prontos, null).includes('Esporte') && ver({ tipo: 'Esporte' }) === `${SINUCA},${BASQUETE},${GOLFE},${PINGUE}`, 'album: a categoria Esporte nao aparece');
  exigir(ver({ busca: ' ESTRATEGIA ' }) === `${FOGO},${TRINCA},${XADREZ},${REI}` && ver({ busca: 'defesa' }) === FOGO, 'album: a busca nao ignora acentos ou nao olha o tipo do jogo');
  // Palavras do dia a dia, no plural, fora de ordem, com o nivel e com uma letra errada.
  { const carros = `${SERRA},${LAGO},${DESENHE},${KART},${RALI},${FAROL}`; for (const b of ['carro', 'carros', 'Jogos de carro', 'carrinhos']) exigir(ver({ busca: b }) === carros, `album: "${b}" achou ${ver({ busca: b })}`); }
  exigir(ver({ busca: 'corrida moto' }) === MOTO && ver({ busca: 'moto de corrida' }) === MOTO && ver({ busca: 'luta' }) === `${ROBOS},${DUELO}` && ver({ busca: 'dragao' }) === DUELO, 'album: a busca depende da ordem ou nao conhece a palavra');
  exigir(ver({ busca: 'fácil' }) === ver({ tipo: 'faceis' }) && ver({ tipo: 'Corrida' }).split(',').every(n => ver({ busca: 'corida' }).includes(n)), 'album: a busca nao olha o nivel ou nao perdoa uma letra');
  exigir(sugestoes(prontos).length === 3, 'album: sem sugestao para quem nao achou nada');
  exigir(ver({ busca: 'gamao' }) === '' && ver({ tipo: 'favoritos' }) === '', 'album: achou o que nao existe');
  exigir(ver({ tipo: 'favoritos' }, ['drift-na-serra']) === SERRA && ver({}, ['drift-na-serra']).startsWith(`${SERRA},${FOGO}`), 'album: favoritos errados');
  exigir(ver({}, ['drift-na-serra', 'voo-na-costa']).startsWith(`${VOO},${SERRA},${FOGO}`), 'album: o favorito mais novo nao vem primeiro');
}

// Efeito de passar o mouse fica preso depois do toque no celular: so pode existir em aparelho com mouse.
function semToquePreso() {
  for (const p of ['site/src/site.css', 'jogos/comum/ranking.css', 'jogos/comum/telas.css', 'jogos/drift-na-serra/src/jogo.css', 'jogos/resgate-no-temporal/src/jogo.css', 'jogos/desenhe-e-corra/src/jogo.css', 'jogos/samurai-saltador/src/jogo.css', 'jogos/voo-na-costa/src/jogo.css', 'jogos/axolote-na-tinta/src/jogo.css', 'jogos/bike-na-ladeira/src/jogo.css', 'jogos/rasante-na-montanha/src/jogo.css', 'jogos/manobras-na-neve/src/jogo.css', 'jogos/kart-dos-bichos/src/jogo.css', 'jogos/rali-na-chuva/src/jogo.css', 'jogos/robos-no-subsolo/src/jogo.css', 'jogos/do-lago-ao-farol/src/jogo.css', 'jogos/saltos-no-canion/src/jogo.css', 'jogos/duelo-de-dragoes/src/jogo.css', 'jogos/vida-na-ilha/src/jogo.css', 'jogos/pesca-em-alto-mar/src/jogo.css', 'jogos/moto-a-mil/src/jogo.css', 'jogos/monstro-guloso/src/jogo.css', 'jogos/sinuca-do-caramelo/src/jogo.css', 'jogos/basquete-no-terraco/src/jogo.css', 'jogos/golfe-das-capivaras/src/jogo.css', 'jogos/trinca-do-toto/src/jogo.css', 'jogos/pula-pula-nas-nuvens/src/jogo.css', 'jogos/skate-no-expediente/src/jogo.css', 'jogos/pedra-no-rio/src/jogo.css', 'jogos/pingue-pongue-relampago/src/jogo.css', 'jogos/sapo-estagiario/src/jogo.css', 'jogos/cata-certo/src/jogo.css', 'jogos/xadrez-de-caderno/src/jogo.css', 'jogos/rei-cansado/src/jogo.css', 'jogos/defenda-o-fogo/src/shell.html']) {
    let css = readFileSync(join(raiz, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (p.endsWith('.html')) css = css.match(/<style>([\s\S]*?)<\/style>/)[1];
    const pilha = [];
    for (const [, antes, sinal] of css.matchAll(/([^{}]*)([{}])/g)) {
      if (sinal === '}') { pilha.pop(); continue; }
      const regra = antes.split(';').pop().trim(); pilha.push(regra);
      if (regra.includes(':hover') && !regra.startsWith('@')) exigir(pilha.some(r => /hover:hover|reduced-motion/.test(r)), `${p}: "${regra}" fica preso no toque; ponha em @media(hover:hover)`);
    }
  }
}

// Cor da marca so pelo nome: o codigo dela aparece uma vez, onde o nome e criado.
function coresComNome() {
  const css = ['site/src/site.css', 'site/src/painel/painel.css'].map(p => readFileSync(join(raiz, p), 'utf8')).join('\n'), nomes = [...css.match(/:root\{(--jabuticaba:[^}]*)\}/)[1].matchAll(/--([\w-]+):(#[0-9a-f]{6})/g)];
  exigir(nomes.length === 6, 'site.css: faltam cores da marca');
  for (const [, nome, cor] of nomes) exigir(css.match(new RegExp(`${cor}(?![0-9a-f])`, 'gi')).length === 1, `site.css: use var(--${nome}) no lugar de ${cor}`);
}

// O navegador guarda /img/ por um dia: foto de jogo sem a marca no endereco, ou com a marca de outro jogo, aparece antiga para quem ja visitou.
function marcasDasFotos() {
  const marcas = new Map(); let fotos = 0;
  for (const p of ['', 'progresso', '404.html', ...prontos.map(j => j.detalhes)]) {
    const html = readFileSync(join(raiz, 'public', p, p.endsWith('.html') ? '' : 'index.html'), 'utf8');
    for (const [, nome, marca] of html.matchAll(/\/img\/([\w-]+)\.webp(?:\?v=(\w+))?/g)) {
      fotos++; exigir(/^[0-9a-f]{8}$/.test(marca ?? ''), `/${p}: a foto ${nome} esta sem a marca no endereco (use foto, de site/src/jogos.ts)`);
      exigir(existsSync(join(raiz, 'public/img', `${nome}.webp`)), `/${p}: a foto ${nome} nao existe`);
      const dono = prontos.find(j => nome.startsWith(`${j.id}-`))?.id ?? 'outras'; exigir((marcas.get(dono) ?? marca) === marca, `${dono}: duas marcas diferentes`); marcas.set(dono, marca);
    }
  }
  exigir(prontos.every(j => marcas.has(j.id)) && new Set(marcas.values()).size === marcas.size, 'cada jogo precisa da propria marca nas fotos'); console.log(`ok  fotos: marca no endereco de ${fotos}`);
}

// O que o Google le (schema.org): so nas paginas certas, e igual ao que a pagina mostra.
function dadosDoGoogle() {
  const ler = p => [...readFileSync(join(raiz, 'public', p, 'index.html'), 'utf8').matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const inicio = ler(''); exigir(inicio.length === 1 && inicio[0]['@graph'][0]['@type'] === 'WebSite', 'inicio: dados do site errados');
  for (const j of prontos) {
    const d = ler(j.detalhes); exigir(d.length === 1, `${j.id}: faltam os dados do jogo`);
    const [jogo, trilha] = d[0]['@graph'];
    exigir(jogo.name === j.nome && jogo.url.endsWith(j.detalhes) && jogo.offers.price === 0 && !('aggregateRating' in jogo), `${j.id}: dados do jogo errados`);
    exigir(jogo.gamePlatform.includes('Celular') === Boolean(j.onde.celular), `${j.id}: aparelhos errados nos dados`);
    exigir(existsSync(join(raiz, 'public', new URL(jogo.image).pathname)), `${j.id}: a imagem dos dados nao existe`);
    exigir(trilha.itemListElement.length === 2, `${j.id}: caminho da pagina errado`);
  }
  exigir(ler('termos').length === 0, 'termos: dados de jogo na pagina errada');
}

// Contraste de cada texto sobre cor lisa, nos dois temas (4,5 no texto comum e 3 no grande). Sobre foto, vale a cor de base do cartao.
const contrasteRuim = (dentro = 'body') => {
  const cor = s => { const m = s.match(/[\d.]+/g).map(Number); return { rgb: m.slice(0, 3), a: m[3] ?? 1 }; };
  const luz = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const ruins = [];
  for (const d of document.querySelectorAll('details')) d.open = true;
  for (const el of document.querySelectorAll(`${dentro} *`)) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !el.checkVisibility()) continue;
    let pai = el, fundo = null;
    while (pai && !fundo) { if (pai.matches('.sobre-arte')) pai = document.querySelector('.palco'); const c = cor(getComputedStyle(pai).backgroundColor); if (c.a === 1) fundo = c.rgb; pai = pai.parentElement; }
    if (!fundo) continue;
    const e = getComputedStyle(el), a = luz(cor(e.color).rgb), b = luz(fundo), razao = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const t = parseFloat(e.fontSize), grande = t >= 24 || (t >= 18.66 && +e.fontWeight >= 700);
    if (razao < (grande ? 3 : 4.5)) ruins.push(`${el.textContent.trim().slice(0, 30)} (${razao.toFixed(2)})`);
  }
  return ruins;
};

async function pagina(caminho, nome, viewport) {
  const celular = viewport.width < 600;
  const p = await nav.newPage({ viewport, hasTouch: celular, isMobile: celular }), erros = [], links = new Set();
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) erros.push(m.text()); });
  if (nome === 'inicio') await p.addInitScript(() => { localStorage.setItem('defenda-o-fogo.recorde', '7'); localStorage.setItem('drift-na-serra.recorde', '12345'); });
  p.on('response', r => { if (r.status() >= 400 && !(nome === 'erro' && r.url().endsWith(caminho))) erros.push(`${r.status()} ${r.url()}`); });
  const resp = await p.goto(base + caminho), onde = `${caminho} em ${viewport.width}px`;
  exigir(resp.status() === (nome === 'erro' ? 404 : 200), `${onde}: resposta ${resp.status()}`);
  // Carrega as imagens que so abrem ao rolar a pagina.
  await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode(); } });
  if (nome === 'inicio') {
    // So aparece se o React assumiu a pagina.
    await p.getByText('Seu recorde: onda 7').first().waitFor({ timeout: 20000 });
    // O palco mostra um jogo por vez; a miniatura troca o jogo, a arte e o endereco do desafio de hoje.
    const hoje = diaDeHoje(), escolher = n => trocarPara(p, n), abre = () => p.locator('.painel .jogar').getAttribute('href');
    exigir(await p.locator('.palco h2').textContent() === FOGO && await abre() === `/jogar/defenda-o-fogo/#semente=${hoje}&direto=1`, `${onde}: o palco nao comeca no desafio de ${FOGO}`);
    exigir(await p.locator('.outras a', { hasText: 'Jogar sem desafio' }).getAttribute('href') === '/jogar/defenda-o-fogo/#direto=1' && await p.locator('.painel .jogar').textContent() === `Jogar ${FOGO}`, `${onde}: partida livre ou nome do botao errado`);
    const filas = new Set(), alturas = new Set();
    for (const [n, id, capa] of [[SERRA, 'drift-na-serra', 'drift-na-serra-arte'], [TEMPORAL, 'resgate-no-temporal', 'resgate-no-temporal-arte'], [DESENHE, 'desenhe-e-corra', 'desenhe-e-corra-arte'], [SAMURAI, 'samurai-saltador', 'samurai-saltador-arte'], [VOO, 'voo-na-costa', 'voo-na-costa-arte'], [AXOLOTE, 'axolote-na-tinta', 'axolote-na-tinta-arte'], [BIKE, 'bike-na-ladeira', 'bike-na-ladeira-arte'], [RASANTE, 'rasante-na-montanha', 'rasante-na-montanha-arte'], [NEVE, 'manobras-na-neve', 'manobras-na-neve-arte'], [KART, 'kart-dos-bichos', 'kart-dos-bichos-arte'], [RALI, 'rali-na-chuva', 'rali-na-chuva-arte'], [ROBOS, 'robos-no-subsolo', 'robos-no-subsolo-arte'], [FAROL, 'do-lago-ao-farol', 'do-lago-ao-farol-arte'], [CANION, 'saltos-no-canion', 'saltos-no-canion-arte'], [DUELO, 'duelo-de-dragoes', 'duelo-de-dragoes-arte'], [ILHA, 'vida-na-ilha', 'vida-na-ilha-arte'], [PESCA, 'pesca-em-alto-mar', 'pesca-em-alto-mar-arte'], [MOTO, 'moto-a-mil', 'moto-a-mil-arte'], [MONSTRO, 'monstro-guloso', 'monstro-guloso-arte'], [SINUCA, 'sinuca-do-caramelo', 'sinuca-do-caramelo-arte'], [BASQUETE, 'basquete-no-terraco', 'basquete-no-terraco-arte'], [GOLFE, 'golfe-das-capivaras', 'golfe-das-capivaras-arte'], [TRINCA, 'trinca-do-toto', 'trinca-do-toto-arte'], [PULA, 'pula-pula-nas-nuvens', 'pula-pula-nas-nuvens-arte'], [SKATE, 'skate-no-expediente', 'skate-no-expediente-arte'], [PEDRA, 'pedra-no-rio', 'pedra-no-rio-arte'], [PINGUE, 'pingue-pongue-relampago', 'pingue-pongue-relampago-arte'], [SAPO, 'sapo-estagiario', 'sapo-estagiario-arte'], [CATA, 'cata-certo', 'cata-certo-arte'], [XADREZ, 'xadrez-de-caderno', 'xadrez-de-caderno-arte'], [REI, 'rei-cansado', 'rei-cansado-arte'], [LAGO, 'drift-no-lago', 'drift-no-lago-arte']]) {
      await escolher(n); exigir(await p.locator('.palco h2').textContent() === n && await abre() === `/jogar/${id}/#dia=${hoje}&direto=1`, `${onde}: a miniatura nao levou o palco a ${n}`);
      { const ruins = await p.evaluate(contrasteRuim, '.palco'); exigir(!ruins.length, `${onde}: pouco contraste no palco de ${n}: ${ruins.join(', ')}`); filas.add(await p.evaluate(() => Math.round(document.querySelector('.fila-de-jogos').getBoundingClientRect().top + scrollY))); alturas.add(await p.evaluate(() => document.querySelector('.palco').offsetHeight)); }
      await p.waitForFunction(c => { const i = document.querySelector('.palco picture img'); return i.currentSrc.includes(c) && i.complete && i.naturalWidth > 0; }, capa, { timeout: 25000, polling: 100 }).catch(async () => { throw new Error(`${onde}: a arte de ${n} nao apareceu: ${await p.evaluate(() => { const i = document.querySelector('.palco picture img'); return `${i.currentSrc} ${i.complete} ${i.naturalWidth}`; })}`); });
      if (id === 'drift-na-serra') await p.getByText('Seu recorde: 12.345 pontos').first().waitFor({ timeout: 20000 });
      if (id === 'drift-no-lago') exigir(await p.locator('.painel .botao', { hasText: `Jogar ${SERRA}` }).isVisible() === celular && await p.getByRole('button', { name: 'Copiar link para o computador' }).isVisible() === celular, `${onde}: ${LAGO} sem saida no celular`);
      if (id === 'drift-no-lago') exigir(await p.locator('.painel .jogar').isVisible() === !celular && await p.locator('.aviso-computador').isVisible() === celular && await p.locator('.painel .ficha-curta').isVisible() === !celular, `${onde}: ${LAGO} oferecido no aparelho errado`);
      // Embaixo do Jogar: os aparelhos que o jogo aceita, com o nome, e a ficha curta.
      { const certos = ['celular', 'computador', 'controle'].filter(a => REGRAS[id].onde[a]).join(), lidos = (await p.locator('.painel .selo-do-aparelho:visible').allTextContents()).join().toLowerCase(); exigir(lidos === certos && /Nível.+Partida.+Baixa.+MB/.test(await p.locator('.painel .ficha-curta').textContent()), `${onde}: aparelhos ou ficha de ${n} errados no palco: ${lidos}`); }
    }
    exigir(filas.size === 1 && alturas.size === 1, `${onde}: a fila ou a altura do palco mudam de um jogo para outro: ${[...filas]} | ${[...alturas]}`);
    await escolher(FOGO);
    // A figurinha do album abre a pagina do jogo; so o botao abre a partida.
    { const alvos = await p.evaluate(() => [...document.querySelectorAll('.figurinha')].map(f => { const em = (e, y = .5) => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y)?.closest('a')?.getAttribute('href') ?? ''; }, b = f.querySelector('.botao'); return [em(f.querySelector('.arte')), em(f.querySelector('h3')), b.checkVisibility() ? em(b) : '/jogar/']; }));
      exigir(alvos.length === 33 && alvos.every(([foto, nome, botao]) => foto.startsWith('/jogos/') && nome === foto && botao.startsWith('/jogar/')), `${onde}: a figurinha do album nao abre a pagina do jogo: ${JSON.stringify(alvos)}`); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); }
  }
  if (nome === 'inicio') exigir(await p.locator('.mais-jogados').count() === (muitosJogos ? 1 : 0), `${onde}: mais jogados aparece na hora errada`);
  if (nome === 'erro') { // quem errou o endereco ja escolhe um jogo; no celular, so os que funcionam nele
    const l = p.locator('.atalhos a:visible'); exigir(await p.locator('.atalhos a').count() === 6 && (await l.count()) === 6 && (await l.first().getAttribute('href')) === '/jogos/defenda-o-fogo/', `${onde}: atalhos de jogos errados`);
  }
  if (nome === 'erro') { // endereco quase certo sugere o jogo, e o que nao parece com nada nao sugere
    exigir(await p.getByText('Você procurava').count() === 0, `${onde}: sugeriu jogo sem motivo`);
    const q = await p.context().newPage(); await q.goto(base + '/jogos/drift-serra/').catch(() => {}); await q.locator('[role=status] a[href="/jogos/drift-na-serra/"]').waitFor({ timeout: 20000 }); await q.close();
  }
  if (nome === 'inicio') {
    // Cada cartao mostra a meta de hoje. O menu some ao descer, volta preso no alto ao subir um pouco e solta no comeco da pagina.
    exigir(await p.locator('.album .meta-curta').count() === 33 && (await p.locator('.album .meta-curta').allTextContents()).every(x => x.startsWith('Hoje:') || x === 'Desafio vencido'), `${onde}: cartao sem a meta de hoje`);
    const rolar = y => p.evaluate(async d => { scrollBy({ top: d, behavior: 'instant' }); for (let i = 0; i < 3; i++) await new Promise(f => requestAnimationFrame(f)); }, y), menu = (preso, quando) => p.waitForFunction(q => { const t = document.querySelector('.topo'); return t.classList.contains('preso') === q && (!q || Math.abs(t.getBoundingClientRect().top) < 1); }, preso, { timeout: 20000, polling: 100 }).catch(() => { throw new Error(`${onde}: o menu do topo ${quando}`); });
    await rolar(-99999); await rolar(900); await menu(false, 'nao sai ao descer'); await rolar(-150); await menu(true, 'nao volta ao subir'); await rolar(200); await menu(false, 'nao some ao descer de novo'); await rolar(-5000); await menu(false, 'fica preso no comeco da pagina');
  }
  if (nome === 'inicio') exigir(await p.locator('.combinado a[href="/tempo/"]').isVisible() && await p.locator('.topo a[href="/tempo/"]').isVisible() === viewport.width > 640, `${onde}: Tempo de jogo dificil de achar`);
  if (nome === 'inicio') {
    exigir(await p.locator('.procurar').count() === (muitosJogos ? 1 : 0), `${onde}: a busca aparece na hora errada`);
    exigir(!/em breve/i.test(await p.textContent('main')), `${onde}: a inicial promete jogo que nao existe`);
    // O favorito fica parado ao toque, para nao fugir da tela, e passa para a frente na proxima visita.
    const nomes = async () => (await p.locator('.figurinha h3').allTextContents()).join(), serra = (ligado, onde = '.painel') => p.locator(onde).getByRole('button', { name: ligado ? `Tirar ${SERRA} dos favoritos` : `Pôr ${SERRA} nos favoritos` });
    await trocarPara(p, SERRA); await serra(false).click(); exigir(await p.locator('.aviso-favorito', { hasText: `${SERRA} é seu favorito` }).count() === 1, `${onde}: o coracao nao explica o que faz`); exigir(await nomes() === (celular ? `${SERRA},${FOGO},${TEMPORAL},${DESENHE},${SAMURAI},${VOO},${AXOLOTE},${BIKE},${RASANTE},${NEVE},${KART},${RALI},${ROBOS},${FAROL},${CANION},${DUELO},${ILHA},${MOTO},${MONSTRO},${SINUCA},${BASQUETE},${GOLFE},${TRINCA},${PULA},${SKATE},${PEDRA},${PINGUE},${SAPO},${CATA},${XADREZ},${REI},${LAGO},${PESCA}` : `${SERRA},${FOGO},${LAGO},${TEMPORAL},${DESENHE},${SAMURAI},${VOO},${AXOLOTE},${BIKE},${RASANTE},${NEVE},${KART},${RALI},${ROBOS},${FAROL},${CANION},${DUELO},${ILHA},${PESCA},${MOTO},${MONSTRO},${SINUCA},${BASQUETE},${GOLFE},${TRINCA},${PULA},${SKATE},${PEDRA},${PINGUE},${SAPO},${CATA},${XADREZ},${REI}`) && await serra(true).count() === 1 && new URL(p.url()).pathname === '/', `${onde}: o favorito saiu do lugar ou nao foi marcado`);
    await p.reload(); await p.waitForFunction(nome => document.querySelector('.figurinha h3').textContent === nome, SERRA, { timeout: 25000, polling: 100 }).catch(() => { throw new Error(`${onde}: o favorito nao veio para a frente depois de recarregar`); }); exigir(await p.locator('.palco h2').textContent() === SERRA, `${onde}: o favorito nao abriu no palco`); await trocarPara(p, FOGO); await trocarPara(p, SERRA); await serra(true).click(); exigir(await serra(false).count() === 1 && await p.evaluate(() => localStorage.getItem('jogarena.favoritos')) === '', `${onde}: o favorito nao saiu`);
    // O coracao do cartao guarda o jogo sem trocar o palco, e conta o que fez.
    { const antes = await p.locator('.palco h2').textContent(), outro = nome => p.locator('.album').getByRole('button', { name: nome }); await outro(`Pôr ${TEMPORAL} nos favoritos`).click(); exigir(await outro(`Tirar ${TEMPORAL} dos favoritos`).count() === 1 && await p.locator('.palco h2').textContent() === antes && (await nomes()).startsWith(TEMPORAL) && (await p.locator('.aviso-favorito p').textContent()).startsWith(TEMPORAL), `${onde}: a miniatura nao favorita direto`); await outro(`Tirar ${TEMPORAL} dos favoritos`).click(); exigir(await p.evaluate(() => localStorage.getItem('jogarena.favoritos')) === '', `${onde}: a miniatura nao desfaz o favorito`); }
    // No album: o coracao fica vermelho, o jogo sobe na hora, e o aviso desfaz.
    { const cartao = p.locator('.figurinha', { hasText: SAMURAI }), primeiro = () => p.locator('.figurinha h3').first().textContent(), cor = () => cartao.locator('.favorito').evaluate(e => getComputedStyle(e).backgroundColor); await cartao.locator('.favorito').click();
      exigir(await cor() === 'rgb(212, 31, 76)' && await primeiro() === SAMURAI, `${onde}: o favorito do album nao ficou vermelho ou nao subiu`); const r = await p.locator('.aviso-favorito').evaluate(async e => { await Promise.all(e.getAnimations().map(a => a.finished)); const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }); exigir(r, `${onde}: o aviso do favorito saiu da tela`);
      await p.locator('.aviso-favorito button').focus(); /* com o foco, o aviso espera: sozinho, some em 6 s, menos do que uma foto demora em computador ocupado */ await p.screenshot({ path: join(fotos, `site-favorito-${await p.evaluate(() => innerWidth)}.png`) }); await p.locator('.aviso-favorito').getByRole('button', { name: 'Desfazer' }).click(); exigir(await cor() === 'rgb(255, 255, 255)' && await primeiro() !== SAMURAI && await p.locator('.aviso-favorito p').textContent() === '', `${onde}: Desfazer nao desfez o favorito`); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); }
    // Favoritar um jogo do fim da lista nao leva a tela junto com ele, nem muda a contagem do palco. Ctrl+Z desfaz.
    { const longe = p.locator('.figurinha', { hasText: DUELO }).locator('.favorito'), y = () => p.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(f => requestAnimationFrame(f)); return Math.round(scrollY); }), conta = () => marcado(p), n = await conta(); await longe.scrollIntoViewIfNeeded(); const antes = await y(); await longe.click(); exigir(Math.abs(await y() - antes) < 60 && await conta() === n, `${onde}: favoritar levou a tela de ${antes} para ${await y()}, ou mudou a contagem`); await p.keyboard.press('Control+z'); await p.waitForFunction(() => localStorage.getItem('jogarena.favoritos') === '', null, { timeout: 5000 }).catch(() => { throw new Error(`${onde}: Ctrl+Z nao desfaz o favorito`); }); exigir(Math.abs(await y() - antes) < 60, `${onde}: desfazer o favorito mexeu na tela`); }
    // A procura fica guardada nesta aba, para quem abre um jogo e volta. Sem resultado, a lista sugere tres.
    { const filtro = n => p.locator('.procurar').getByRole('button', { name: n, exact: true }), quantos = n => p.locator('.quantos', { hasText: new RegExp(`^${n} jogos?$`) }).waitFor({ timeout: 5000 }).catch(() => { throw new Error(`${onde}: a lista nao mostra ${n}`); });
      await filtro('Fáceis').click(); await quantos(10); await p.goto(base + '/sobre/'); await p.goBack(); await quantos(10); exigir(await filtro('Fáceis').getAttribute('aria-pressed') === 'true' && await p.locator('.surpresa').count() === 0, `${onde}: voltar perdeu o filtro`);
      await p.locator('.procurar input').fill('xadrez'); await quantos(0); exigir(await p.locator('.figurinha').count() === 3 && await p.locator('.nada').getByText('Nenhum jogo combina com “xadrez” no filtro Fáceis. Que tal um destes?').isVisible(), `${onde}: sem resultado, a lista nao sugere jogos`); await p.getByRole('button', { name: 'Ver todos os jogos' }).click(); await quantos(33); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); }
    // O jogo escolhido fica no endereco: recarregar volta nele, e o endereco limpo volta ao do dia.
    exigir(p.url().endsWith('/#jogo=drift-na-serra'), `${onde}: a escolha nao foi para o endereco`); await p.reload(); await p.locator('.palco h2', { hasText: SERRA }).waitFor({ timeout: 20000 });
    await p.goto(base + '/'); await p.getByText('Seu recorde: onda 7').first().waitFor({ timeout: 20000 });
    // Uma lista so, com foto grande; no celular, com o que nao abre nele por ultimo. A fila do palco alcanca todos, e o link leva a lista.
    const lista = await p.evaluate(() => { const f = [...document.querySelectorAll('.figurinha')], so = f.map(e => e.classList.contains('so-no-computador')); return { jogos: f.length, ultimo: so.lastIndexOf(false) < so.indexOf(true), foto: document.querySelector('.figurinha .arte').offsetWidth, fileira: document.querySelectorAll('.elenco').length }; });
    exigir(lista.jogos === 33 && lista.ultimo === celular && lista.foto >= (viewport.width >= 1280 ? 236 : 110) && !lista.fileira, `${onde}: a lista de jogos saiu do lugar: ${JSON.stringify(lista)}`);
    { const nome = () => p.locator('.palco h2').textContent(), antes = await nome(), fila = p.locator('.miniaturas-do-palco'); exigir(await marcado(p) === '1 de 33', `${onde}: a fila do palco esta errada: ${await marcado(p)}`);
      // A escolhida fica inteira a vista, mesmo a ultima, e a fila corre so de lado.
      await fila.locator('button').last().click(); exigir(await marcado(p) === '33 de 33' && await nome() !== antes, `${onde}: a ultima miniatura nao troca o palco`); await p.waitForFunction(() => { const f = document.querySelector('.miniaturas-do-palco').getBoundingClientRect(), b = document.querySelector('.miniaturas-do-palco [aria-pressed=true]').getBoundingClientRect(); return b.left >= f.left - 1 && b.right <= f.right + 1; }, null, { timeout: 5000 }).catch(() => { throw new Error(`${onde}: a miniatura escolhida ficou fora da vista`); }); await fila.locator('button').first().click(); exigir(await nome() === antes, `${onde}: a primeira miniatura nao volta ao comeco`);
      await p.getByRole('link', { name: 'Ver os 33 jogos' }).click(); await p.waitForFunction(() => { const r = document.querySelector('#escolha-o-jogo').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; }, null, { timeout: 5000 }).catch(() => { throw new Error(`${onde}: o link nao leva a lista de jogos`); }); await p.goto(base + '/'); await p.getByText('Seu recorde: onda 7').first().waitFor({ timeout: 20000 }); }
    // Arrastar a arte grande passa os jogos, com o dedo ou o mouse. Soltar nao escolhe nem abre nada.
    { const nome = () => p.locator('.palco h2').textContent(), ordem = () => p.locator('.figurinha h3').allTextContents(), meio = async s => { await p.locator(s).scrollIntoViewIfNeeded(); const b = await p.locator(s).boundingBox(); return [b.x + b.width * .5, b.y + Math.min(b.height * .5, 120)]; };
      const dedo = celular && await p.context().newCDPSession(p), puxar = async ([x, y], dx, dy = 0) => { if (dedo) { const t = (type, n) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: n === null ? [] : [{ x: x + dx * n, y: y + dy * n }] }); await t('touchStart', 0); for (let n = .1; n <= 1; n += .1) await t('touchMove', n); await t('touchEnd', null); } else { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 8 }); await p.mouse.up(); } };
      const l = await ordem(), i = l.indexOf(await nome()), depois = l[(i + 1) % l.length]; await puxar(await meio('.palco h2'), -160); await p.locator('.palco h2', { hasText: depois }).waitFor({ timeout: 5000 }).catch(() => { throw new Error(`${onde}: arrastar a arte nao passa ao proximo jogo`); });
      await puxar(await meio('.palco .jogar'), 160); await p.locator('.palco h2', { hasText: l[i] }).waitFor({ timeout: 5000 }).catch(() => { throw new Error(`${onde}: arrastar a arte nao volta ao jogo anterior`); }); exigir(new URL(p.url()).pathname === '/', `${onde}: arrastar em cima do botao abriu o jogo`);
      await puxar(await meio('.palco h2'), 10, -120); exigir(await nome() === l[i], `${onde}: rolar a pagina trocou de jogo`);
      // A fila de miniaturas corre com o mouse, e soltar em cima de uma nao escolhe.
      if (!celular) { const f = p.locator('.miniaturas-do-palco'), rolou = () => f.evaluate(e => e.scrollLeft); await f.evaluate(e => e.scrollTo({ left: 0, behavior: 'instant' })); const antes = await nome(); await puxar(await meio('.miniaturas-do-palco'), -300); exigir(await rolou() >= 280 && await nome() === antes, `${onde}: arrastar as miniaturas nao corre a fila, ou escolhe um jogo`); } await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); }
    exigir(await p.locator('.premio-do-dia img').count() === 0 && await p.locator('.premio-do-dia .carta-virada').count() === 1 && await p.locator('.proximos').count() === 0 && !(await p.locator('.carta-do-dia').textContent()).includes(cartaDoDia(diaDeHoje()).nome) && (await p.locator('.painel .meta').textContent()).endsWith('. Vale uma carta surpresa'), `${onde}: o bicho de hoje ou os proximos bichos aparecem antes de ganhar`);
    const topo = await p.evaluate(() => { const c = [...document.querySelectorAll('.topo > *')].filter(e => e.checkVisibility() && !e.matches('.pular')).map(e => e.getBoundingClientRect()); return { linhas: Math.max(...c.map(r => r.top)) < Math.min(...c.map(r => r.bottom)), cartas: document.querySelector('.topo a[href="/cartas/"]').checkVisibility() && document.querySelector('.topo a[href="/ranking/"]').checkVisibility(), tema: [...document.querySelectorAll('.tema')].filter(e => e.checkVisibility()).length }; });
    exigir(topo.linhas && topo.cartas && topo.tema === 1, `${onde}: o topo quebrou em duas linhas, ou faltam as cartas, o ranking ou o botao do tema`);
  }
  if (nome in REGRAS) { // na pagina do jogo, o botao cheio e o que vale a carta; e o que so abre no computador oferece outro no celular
    const abre = REGRAS[nome].onde.celular || !celular, cheio = p.locator('.chamada .botao.ipe:visible'), dia = diaDeHoje();
    exigir(await cheio.count() === 1 && (await cheio.getAttribute('href')).endsWith(`=${dia}&direto=1`) && (await cheio.getAttribute('href')).startsWith(`/jogar/${abre ? nome : IDS.find(j => REGRAS[j].onde.celular && FICHAS[j].categoria === FICHAS[nome].categoria)}/`), `${onde}: o botao principal nao abre o desafio`);
    exigir(await p.locator('.chamada .botao', { hasText: 'Jogar sem desafio' }).isVisible() === !!abre && await p.locator('.final .botao').isVisible() === !!abre, `${onde}: partida livre ou botao do fim no aparelho errado`);
    exigir(await cheio.evaluate(e => { scrollTo(0, 0); return e.getBoundingClientRect().bottom <= innerHeight; }), `${onde}: o botao do desafio nao cabe na primeira tela`);
    // Celular, computador e controle com o desenho e o nome, so os que o jogo aceita. A miniatura troca a foto.
    const aparelhos = ['celular', 'computador', 'controle'].filter(a => REGRAS[nome].onde[a]);
    exigir((await p.locator('.painel-do-jogo .selo-do-aparelho:visible').allTextContents()).join().toLowerCase() === aparelhos.join() && await p.locator('.painel-do-jogo .selo-do-aparelho svg:visible').count() === aparelhos.length, `${onde}: os aparelhos do jogo estao errados`);
    const minis = p.locator('.miniaturas button'), grande = p.locator('.foto-grande'); await minis.last().click(); await p.waitForFunction(() => { const f = document.querySelector('.foto-grande'); return f.complete && f.naturalWidth === 960; }); exigir(await minis.count() >= 4 && await minis.last().getAttribute('aria-pressed') === 'true' && !!(await grande.getAttribute('alt')), `${onde}: a miniatura nao troca a foto`); await minis.first().click();
    // Uma parte por vez, e as setas andam entre as abas. Todas passam pelas mesmas contas de largura, corte e contraste.
    const abas = p.locator('.fila-de-abas [role=tab]'), y = await p.evaluate(() => scrollY); exigir(await abas.count() === 5 && await p.locator('[role=tabpanel]:visible').count() === 1, `${onde}: as abas estao erradas`);
    for (let n = 0; n < 5; n++) {
      await abas.nth(n).click(); const id = await abas.nth(n).getAttribute('aria-controls'), parte = p.locator(`#${id}`); await parte.waitFor(); if (id === 'ranking') await parte.locator('.convite, .placar, .vazio').first().waitFor();
      const r = await parte.evaluate(e => ({ letras: e.innerText.length, so: [...document.querySelectorAll('[role=tabpanel]')].filter(x => x.checkVisibility()).length, sobra: document.documentElement.scrollWidth - innerWidth, cortados: [...e.querySelectorAll('h2, h3, p:not(.so-leitor), dt, dd, .botao, summary')].filter(x => x.checkVisibility() && x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), baixos: [...e.querySelectorAll('button, .botao')].filter(x => x.checkVisibility() && x.getBoundingClientRect().height < 44).map(x => x.textContent) }));
      exigir(r.letras > 60 && r.so === 1 && r.sobra <= 0 && !r.cortados.length && !r.baixos.length && p.url().endsWith('#' + id), `${onde}, aba ${id}: ${JSON.stringify(r)}`);
      for (const tema of ['claro', 'escuro']) { await p.evaluate(t => { document.documentElement.dataset.tema = t; }, tema); const ruins = await p.evaluate(contrasteRuim, `#${id}`); exigir(!ruins.length, `${onde}, aba ${id}, tema ${tema}: pouco contraste em ${ruins.join(', ')}`); }
    }
    await abas.nth(4).press('ArrowRight'); exigir(await abas.first().getAttribute('aria-selected') === 'true' && await p.evaluate(() => document.activeElement.id) === 'aba-como-jogar' && await p.evaluate(() => scrollY) >= y, `${onde}: as setas nao andam entre as abas`); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  }
  const d = await p.evaluate(largura => ({
    sobra: document.documentElement.scrollWidth - largura,
    h1: document.querySelectorAll('h1').length,
    baixos: [...document.querySelectorAll('header a:not(.pular), header button, footer a, .botao, .outras a, .miniaturas-do-palco button, .ver-todos, .simples, .paginas-do-site a, .limites button, .escolha-de-lista select, .dia-do-mes button, .filtros button, .surpresa button, .favorito, .procurar input')].filter(a => a.checkVisibility()).filter(a => a.getBoundingClientRect().height < 44 || (a.matches('button') && a.getBoundingClientRect().width < 44)).map(a => a.textContent),
    cortados: [...document.querySelectorAll('h1:not(.so-leitor), h2, h3:not(.so-leitor), p:not(.selo, .so-leitor), .selo, .botao, summary, dt, dd, figcaption, nav a, .marca')].filter(e => getComputedStyle(e).display !== 'inline' && (e.scrollWidth > e.clientWidth + 1 || (e.matches('.vaga') && e.scrollHeight > e.clientHeight + 1))).map(e => e.textContent),
    links: [...document.querySelectorAll('a:not([href="#conteudo"])')].map(a => a.href),
  }), viewport.width);
  exigir(d.sobra <= 0, `${onde}: passa ${d.sobra}px da largura da tela`);
  exigir(!d.cortados.length, `${onde}: texto cortado em ${d.cortados.join(', ')}`);
  const fora = await p.evaluate(() => [...document.querySelectorAll('.painel, .fila-de-jogos, .carta-do-dia, .figurinha, .quadro, .bicho-de-hoje, .sua-posicao')].flatMap(c => { const k = c.getBoundingClientRect(); return [...c.querySelectorAll('h2, h3, p, a')].filter(e => e.checkVisibility() && !e.matches('.so-leitor')).filter(e => { const r = e.getBoundingClientRect(); return r.left < k.left - 1 || r.right > k.right + 1 || r.top < k.top - 1 || r.bottom > k.bottom + 1; }).map(e => e.textContent); }));
  exigir(!fora.length, `${onde}: texto fora do cartao em ${fora.join(', ')}`);
  exigir(d.h1 === 1, `${onde}: deveria ter um titulo principal`);
  exigir(!d.baixos.length, `${onde}: toque menor que 44px em ${d.baixos.join(', ')}`);
  exigir(!erros.length, `${onde}: ${erros.join(' | ')}`);
  if (nome === 'inicio') {
    exigir(await p.evaluate(() => { scrollTo(0, 0); return document.querySelector('.painel .botao').getBoundingClientRect().bottom <= innerHeight; }), `${onde}: o botao do desafio nao cabe na primeira tela`);
    // Letra em dobro, como em aparelho com texto ampliado: nada pode sumir nem ficar por cima do vizinho.
    const g = await p.evaluate(largura => {
      const antes = [...document.querySelectorAll('body *')].map(e => [e, e.style.fontSize, parseFloat(getComputedStyle(e).fontSize)]);
      for (const [e, , t] of antes) e.style.fontSize = t * 2 + 'px';
      const caixas = [...document.querySelectorAll('.marca, .topo nav a, .tema')].map(e => e.getBoundingClientRect());
      const sobrepostos = caixas.some((a, i) => caixas.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      const cortados = [...document.querySelectorAll('h1:not(.so-leitor), h2, h3:not(.so-leitor), main p:not(.so-leitor), .botao')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent);
      const sobra = document.documentElement.scrollWidth - largura;
      for (const [e, t] of antes) e.style.fontSize = t;
      return { sobrepostos, cortados, sobra };
    }, viewport.width);
    exigir(!g.sobrepostos && !g.cortados.length && g.sobra <= 0, `${onde}, letra em dobro: topo sobreposto ${g.sobrepostos}, cortados ${g.cortados.join(', ')}, sobra ${g.sobra}px`);
  }
  for (const l of d.links) if (l.startsWith(base)) links.add(l);
  for (const tema of ['claro', 'escuro']) {
    // Nasce escuro, como os menus dos jogos, e so muda se a pessoa escolher.
    await p.emulateMedia({ colorScheme: tema === 'claro' ? 'dark' : 'light', reducedMotion: 'reduce' });
    await p.evaluate(t => { if (t === 'claro') localStorage.setItem('jogarena.tema', t); else localStorage.removeItem('jogarena.tema'); dispatchEvent(new StorageEvent('storage', { key: 'jogarena.tema' })); }, tema);
    await p.waitForFunction(t => document.documentElement.dataset.tema === t, tema, { timeout: 10000 });
    const ruins = await p.evaluate(contrasteRuim, 'body');
    exigir(!ruins.length, `${onde}, tema ${tema}: pouco contraste em ${ruins.join(', ')}`);
    await p.screenshot({ path: join(fotos, `site-${nome}-${viewport.width}-${tema}.png`), fullPage: true });
  }
  await p.close();
  return links;
}

try {
  // O site nao tem link para as licencas, mas a MIT dos originais exige o aviso no ar e apontado no HTML de cada jogo.
  { const { readFileSync } = await import('node:fs'), ler = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8'), avisos = ler('public/licencas.txt');
    for (const dono of ['kevintngo', 'Heldeneye', 'Diffusion Studio Inc.', 'three.js authors', 'Meta Platforms']) exigir(avisos.includes(dono), `o aviso de ${dono} saiu de licencas.txt`);
    for (const j of ['defenda-o-fogo', 'drift-na-serra', 'drift-no-lago', 'resgate-no-temporal', 'desenhe-e-corra', 'samurai-saltador', 'voo-na-costa', 'axolote-na-tinta', 'bike-na-ladeira', 'rasante-na-montanha', 'manobras-na-neve', 'kart-dos-bichos', 'rali-na-chuva', 'robos-no-subsolo', 'do-lago-ao-farol', 'saltos-no-canion', 'duelo-de-dragoes', 'vida-na-ilha', 'pesca-em-alto-mar', 'moto-a-mil', 'monstro-guloso', 'sinuca-do-caramelo', 'basquete-no-terraco', 'golfe-das-capivaras', 'trinca-do-toto', 'pula-pula-nas-nuvens', 'skate-no-expediente', 'pedra-no-rio', 'pingue-pongue-relampago', 'sapo-estagiario', 'cata-certo', 'xadrez-de-caderno', 'rei-cansado']) exigir(/<!--[^>]*Copyright[^>]*licencas\.txt/.test(ler(`public/jogar/${j}/index.html`)), `${j}: o HTML perdeu o aviso do original`);
    for (const p of ['index.html', 'sobre/index.html', 'termos/index.html']) { const h = ler('public/' + p); exigir(!h.includes('href="/licencas.txt"') && h.includes('Todos os direitos reservados') && h.includes('href="https://github.com/sf-silvaneto" target="_blank"') && !h.includes('Feito no Brasil'), `${p}: rodape sem direitos ou com o link antigo`); } }
  album(); semToquePreso(); coresComNome(); marcasDasFotos(); dadosDoGoogle();
  await Promise.race([
    Promise.all([servidor, semBanco].map(s => new Promise(ok => s.stdout.once('data', ok)))),
    new Promise((_, no) => servidor.once('exit', () => no(new Error(`o servidor nao abriu; a porta ${porta} esta em uso?`)))),
  ]);
  // Sem placa de video, as paginas do site usam um Chrome sem graficos, e os jogos, outro que imita a placa.
  // Em um so, a imitacao cai depois de muitas paginas: as fotos param de sair e os jogos nao abrem mais.
  const abrirChrome = async (...opcoes) => comTutorialVisto(await chromium.launch({ channel: 'chrome', args: process.env.SEM_GPU ? ['--no-sandbox', ...opcoes] : opcoes.filter(o => o.startsWith('--blink')) }));
  nav = await abrirChrome('--disable-gpu');
  const paginas = [['/', 'inicio'], ['/jogos/defenda-o-fogo/', 'defenda-o-fogo'], ['/jogos/drift-na-serra/', 'drift-na-serra'], ['/jogos/drift-no-lago/', 'drift-no-lago'], ['/jogos/resgate-no-temporal/', 'resgate-no-temporal'], ['/jogos/desenhe-e-corra/', 'desenhe-e-corra'], ['/jogos/samurai-saltador/', 'samurai-saltador'], ['/jogos/voo-na-costa/', 'voo-na-costa'], ['/jogos/axolote-na-tinta/', 'axolote-na-tinta'], ['/jogos/bike-na-ladeira/', 'bike-na-ladeira'], ['/jogos/rasante-na-montanha/', 'rasante-na-montanha'], ['/jogos/manobras-na-neve/', 'manobras-na-neve'], ['/jogos/kart-dos-bichos/', 'kart-dos-bichos'], ['/jogos/rali-na-chuva/', 'rali-na-chuva'], ['/jogos/robos-no-subsolo/', 'robos-no-subsolo'], ['/jogos/do-lago-ao-farol/', 'do-lago-ao-farol'], ['/jogos/saltos-no-canion/', 'saltos-no-canion'], ['/jogos/duelo-de-dragoes/', 'duelo-de-dragoes'], ['/jogos/vida-na-ilha/', 'vida-na-ilha'], ['/jogos/pesca-em-alto-mar/', 'pesca-em-alto-mar'], ['/jogos/moto-a-mil/', 'moto-a-mil'], ['/jogos/monstro-guloso/', 'monstro-guloso'], ['/jogos/sinuca-do-caramelo/', 'sinuca-do-caramelo'], ['/jogos/basquete-no-terraco/', 'basquete-no-terraco'], ['/jogos/golfe-das-capivaras/', 'golfe-das-capivaras'], ['/jogos/trinca-do-toto/', 'trinca-do-toto'], ['/jogos/pula-pula-nas-nuvens/', 'pula-pula-nas-nuvens'], ['/jogos/skate-no-expediente/', 'skate-no-expediente'], ['/jogos/pedra-no-rio/', 'pedra-no-rio'], ['/jogos/pingue-pongue-relampago/', 'pingue-pongue-relampago'], ['/jogos/sapo-estagiario/', 'sapo-estagiario'], ['/jogos/cata-certo/', 'cata-certo'], ['/jogos/xadrez-de-caderno/', 'xadrez-de-caderno'], ['/jogos/rei-cansado/', 'rei-cansado'], ['/sobre/', 'sobre'], ['/contato/', 'contato'], ['/denuncias/', 'denuncias'], ['/termos/', 'termos'], ['/cartas/', 'cartas'], ['/progresso/', 'progresso'], ['/privacidade/', 'privacidade'], ['/ranking/', 'ranking'], ['/tempo/', 'tempo'], ['/endereco-errado', 'erro']], links = new Set();
  const telas = [{ width: 320, height: 640 }, { width: 360, height: 740 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 844, height: 390 }, { width: 1280, height: 720 }];
  // Pelo total: o de hoje zera se o teste passar pela meia-noite de Brasilia.
  const jogadas = async () => Object.fromEntries((await (await fetch(base + '/api/jogadas')).json()).periodos.tudo.map(l => [l.jogo, l.vezes]));
  for (const jogo of ['drift-na-serra', 'drift-na-serra', 'drift-na-serra', 'defenda-o-fogo']) await fetch(base + '/api/jogadas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jogo }) });
  // Poucas paginas abertas ao mesmo tempo. Com 30, o Chrome do GitHub, sem placa de video, deixa de entregar as fotos.
  const fila = telas.flatMap(t => paginas.map(([c, n]) => () => pagina(c, n, t)));
  await Promise.all(Array.from({ length: process.env.SEM_GPU ? 5 : 16 }, async () => { while (fila.length) for (const l of await fila.shift()()) links.add(l); }));
  await nav.close(); nav = await abrirChrome('--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist');
  for (const l of links) {
    if (l.endsWith('#')) continue; // so volta ao topo da mesma pagina
    const r = await fetch(l), corpo = await r.text(), ancora = new URL(l).hash.slice(1);
    exigir(r.ok, `link quebrado: ${l}`);
    exigir(!ancora || ancora.includes('=') || corpo.includes(`id="${ancora}"`), `ancora nao encontrada: ${l}`);
  }
  // O credito do projeto original fica so na pagina do proprio jogo.
  const original = { 'defenda-o-fogo': ['Cinderwatch'], 'drift-na-serra': ['Fuji Drift'], 'drift-no-lago': ['Fuji Drift'], 'resgate-no-temporal': ['Storm Passage'], 'desenhe-e-corra': ['Paper Prix'], 'samurai-saltador': ['Bamboozled'], 'voo-na-costa': ['Flyby'], 'axolote-na-tinta': ['Pip & Pigment'], 'bike-na-ladeira': ['Cota Cero', 'OpenStreetMap', 'ODbL'], 'rasante-na-montanha': ['Lowtrace'], 'manobras-na-neve': ['Rimefall'], 'kart-dos-bichos': ['Turbo Kart Rally'], 'rali-na-chuva': ['Rainline'], 'robos-no-subsolo': ['Hollowcore'], 'do-lago-ao-farol': ['Strada'], 'saltos-no-canion': ['Dustwake'], 'duelo-de-dragoes': ['Dragon Aces'], 'vida-na-ilha': ['Puddlewick'], 'pesca-em-alto-mar': ['Tidewater'], 'moto-a-mil': ['Blind Crest'], 'monstro-guloso': ['Eat Everything'], 'sinuca-do-caramelo': ['8-Ball Pool'], 'basquete-no-terraco': ['Sunset Hoops'], 'golfe-das-capivaras': ['Fairway Golf Simulator'], 'trinca-do-toto': ['Rufus Crush'], 'pula-pula-nas-nuvens': ['Bounce Buds'], 'skate-no-expediente': ['Big Butt Skateboarding'], 'pedra-no-rio': ['Skip It'], 'pingue-pongue-relampago': ['Hyper Ping Pong'], 'sapo-estagiario': ['Gary vs'], 'cata-certo': ['Recycling Sorter'], 'xadrez-de-caderno': ['Paper Generals'], 'rei-cansado': ['King Betrayer'] };
  for (const [c, nome] of paginas) { const h = await (await fetch(base + c)).text(); for (const o of ['Cinderwatch', 'Fuji Drift', 'Storm Passage']) exigir(h.includes(o) === !!original[nome]?.includes(o), `${c}: ${original[nome]?.includes(o) ? 'falta o credito de' : 'cita'} ${o}`); }
  // O jogo publicado precisa abrir com a politica de seguranca ligada.
  const p = await nav.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(base + '/jogar/defenda-o-fogo/');
  await p.locator('#jogar').click({ timeout: 40000 });
  await p.locator('#tela').waitFor({ state: 'hidden' });
  exigir(!erros.length, `jogo publicado: ${erros.join(' | ')}`);
  exigir((await jogadas())['defenda-o-fogo'] === 2, `a partida do ${FOGO} nao foi contada`);
  // O Drift na Serra publicado abre com as regras de seguranca do site, comeca direto e traz o som.
  await p.goto(base + '/jogar/drift-na-serra/#direto=1'); await p.locator('#hud').waitFor({ timeout: 40000 }); await p.locator('body').press('ArrowUp');
  await p.locator('body[data-som=pronto]').waitFor({ timeout: 15000 });
  exigir((await jogadas())['drift-na-serra'] === 4, `a partida do ${SERRA} nao foi contada`);
  exigir(!(await p.evaluate(() => '__serra' in window)), 'drift-na-serra publicado com atalhos de teste');
  exigir(!erros.length, `drift-na-serra publicado: ${erros.join(' | ')}`);
  // O Resgate no Temporal publicado: abre direto, conta a partida e vira o ultimo jogo.
  await p.goto(base + '/jogar/resgate-no-temporal/#direto=1'); await p.locator('#hud').waitFor({ timeout: 60000 });
  exigir((await jogadas())['resgate-no-temporal'] === 1 && await p.evaluate(() => localStorage.getItem('jogarena.ultimo') === 'resgate-no-temporal' && !('__mar' in window)), 'resgate-no-temporal publicado: partida nao contada ou com atalhos de teste'); exigir(!erros.length, `resgate-no-temporal publicado: ${erros.join(' | ')}`);
  // Os outros jogos publicados abrem em testar-publicados.mjs.
  // O Drift no Lago publicado: todos os arquivos existem e, com placa de video, a pista abre com as regras do site.
  const listaDoLago = readdirSync(join(raiz, 'public/jogar/drift-no-lago/assets')); exigir(listaDoLago.length > 150, 'faltam arquivos do drift-no-lago');
  if (!process.env.SEM_GPU) {
    await p.goto(base + '/jogar/drift-no-lago/#direto=1'); await p.locator('body.driving').waitFor({ timeout: 90000 }); await p.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
    await p.locator('body').press('ArrowUp'); await p.locator('body[data-som=pronto]').waitFor({ timeout: 15000 });
    exigir((await jogadas())['drift-no-lago'] === 1, `a partida do ${LAGO} nao foi contada`);
    exigir(!(await p.evaluate(() => '__lago' in window)), 'drift-no-lago publicado com atalhos de teste'); exigir(!erros.length, `drift-no-lago publicado: ${erros.join(' | ')}`);
  }
  await p.goto('about:blank'); // a partida aberta ocuparia o computador durante os outros testes
  // Ranking, do fim da partida ate apagar. Usa a montagem de teste para a partida correr depressa.
  const dia = Math.floor((Date.now() - 3 * 3600000) / 86400000), dev = readFileSync(join(raiz, 'jogos/defenda-o-fogo/dev.html'), 'utf8');
  const perder = async pg => {
    await pg.route('**/jogar/defenda-o-fogo/', r => r.fulfill({ contentType: 'text/html', body: dev }));
    const comecou = pg.waitForResponse(r => r.url().endsWith('/api/partidas'));
    await pg.goto(pg.casa + `/jogar/defenda-o-fogo/#semente=${dia}&direto=1&manual=1&noscale=1`);
    await comecou; const largada = Date.now(); await pg.waitForFunction(() => window.__cw, null, { timeout: 60000 });
    await pg.evaluate(() => { let n = 0; while (!__cw.G.ultima && n++ < 40000) __cw.step(1 / 30); for (let i = 0; i < 160; i++) __cw.step(1 / 30); });
    await pg.locator('#jogar').waitFor({ timeout: 20000 });
    // A partida corre em um instante, e em alguns dias passa da onda 3: ai o servidor segura os pontos se nao tiver passado o tempo minimo.
    const onda = await pg.evaluate(() => __cw.G.ultima.onda); await pg.waitForTimeout(Math.max(0, tempoMinimo(onda) * 1000 + 1500 - (Date.now() - largada))); return onda;
  };
  const k = await nav.newPage({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }), errosRanking = []; k.casa = base;
  k.on('pageerror', e => errosRanking.push(e.message)); k.on('console', m => { if (m.type() === 'error') errosRanking.push(m.text()); });
  const onda = await perder(k), nome1 = await k.locator('#rk-nome').inputValue();
  exigir(await k.evaluate(() => localStorage.getItem('jogarena.jogador')) === null, 'o codigo nasceu antes de a pessoa entrar no ranking');
  await k.locator('#rk-trocar').tap(); exigir(nome1 && await k.locator('#rk-nome').inputValue() !== nome1, 'o nome nao trocou');
  // Escrever o proprio nome: o filtro explica a recusa, e as teclas nao mexem no jogo.
  const nome = 'Mapa do Drift 7'; await k.locator('#rk-nome').fill('p0rra'); await k.locator('#rk-entrar').tap(); await k.getByText('Este apelido não pode ser usado').waitFor({ timeout: 20000 }); errosRanking.splice(0, 9, ...errosRanking.filter(e => !e.includes('422')));
  await k.locator('#rk-nome').fill(''); await k.locator('#rk-nome').pressSequentially(nome); exigir(await k.locator('#rk-nome').inputValue() === nome, 'o campo do nome perdeu letras');
  await k.screenshot({ path: join(fotos, 'site-jogo-ranking.png') });
  await k.locator('#rk-entrar').tap(); await k.getByText('Você está em 1º lugar').waitFor({ timeout: 20000 });
  { const c = decodeURIComponent(await k.getAttribute('#rk-chamar', 'href')); exigir(c.includes(`Estou em 1º lugar hoje no ranking do jogo ${FOGO}, com a onda ${onda}.`) && c.includes('/jogar/defenda-o-fogo/#semente=') && c.endsWith(`&meta=${onda}`) && await k.isVisible('#rk-chamar') && await k.isHidden('#desafiar'), 'convite do ranking errado: ' + c); }
  await k.locator('#jogar').scrollIntoViewIfNeeded(); await k.screenshot({ path: join(fotos, 'site-jogo-ranking-2.png') });
  await k.goto(base + '/'); await k.locator('.ranking:not(.mais-jogados) .eu', { hasText: nome }).waitFor({ timeout: 20000 }); exigir(/\d+ pontosem 1 jogo/.test(await k.locator('.ranking:not(.mais-jogados) .eu').textContent()), 'a lista geral esta errada'); exigir(!(await k.locator('.ranking:not(.mais-jogados)').first().textContent()).includes('onda '), 'a lista de um jogo apareceu na pagina inicial'); await k.screenshot({ path: join(fotos, 'site-inicio-ranking.png'), fullPage: true });
  await k.goto(base + '/jogos/defenda-o-fogo/#ranking'); await k.locator('.ranking:not(.mais-jogados) .eu', { hasText: nome }).waitFor({ timeout: 20000 }); await k.waitForFunction(() => { const y = document.getElementById('ranking').getBoundingClientRect().top; return y > -10 && y < 300; }, null, { timeout: 20000 }).catch(() => { throw new Error('o link do jogo nao levou ate a lista'); }); await k.screenshot({ path: join(fotos, 'site-ranking-jogo.png') });
  exigir((await k.locator('.ranking:not(.mais-jogados) .eu').textContent()).includes(`onda ${onda}`), 'a onda do ranking esta errada');
  await k.goto(base + '/jogos/drift-na-serra/#ranking'); await k.getByText('O 1º lugar de hoje está vago').waitFor({ timeout: 20000 }); await k.screenshot({ path: join(fotos, 'site-ranking-vazio.png') });
  { const b = k.locator('.convite .botao'), caixa = await b.boundingBox(); exigir(/^\/jogar\/drift-na-serra\/#dia=\d+&direto=1$/.test(await b.getAttribute('href')) && caixa.height >= 44, 'o convite do ranking vazio nao abre o desafio do jogo'); await k.getByRole('button', { name: 'Semana' }).tap(); await k.getByText('O 1º lugar desta semana está vago').waitFor({ timeout: 20000 });
    await k.goto(base + '/jogos/drift-no-lago/#ranking'); await k.locator('.convite').waitFor({ timeout: 20000 }); exigir(await k.locator('.convite .botao').isHidden() && await k.getByText('Este jogo só funciona no computador.').isVisible(), 'o convite ofereceu no celular um jogo de computador'); }
  await k.goto(base + '/ranking/'); await k.locator('.placar .eu').waitFor({ timeout: 20000 }); for (const n of ['Semana', 'Mês', 'Desde o começo']) { await k.getByRole('button', { name: n }).tap(); await k.locator(`[aria-pressed=true]:text-is('${n}')`).waitFor(); await k.locator('.placar .eu').waitFor({ timeout: 20000 }); } exigir(await k.locator('.placar .eu').evaluate(e => e.clientWidth > 200 && e.clientHeight < 110 && !!e.querySelector('.avatar')), 'a linha de quem joga saiu espremida no ranking'); await k.screenshot({ path: join(fotos, 'site-ranking-cheio.png'), fullPage: true });
  // Com gente na frente, a linha de quem joga aparece depois dos primeiros, com quanto falta. O codigo vai no cabecalho, nunca no endereco.
  { const cod = await k.evaluate(() => localStorage.getItem('jogarena.jogador')), gente = ['Capivara Veloz', 'Onça Ligeira', 'Tatu Valente', 'Boto Feliz', 'Arara Audaz'].map((apelido, i) => ({ apelido, pontos: 600 - i * 50, avatar: 'onca.mar.coroa.ouro', jogos: 4, posicao: i + 1 })); let pedido;
    const falso = (eu, l = gente) => k.route('**/api/ranking?*', r => { pedido = r.request(); return r.fulfill({ json: { ligado: true, mais: true, lista: l, eu: { apelido: nome, avatar: 'caramelo.uva.nada.papel', jogos: 1, ...eu } } }); });
    const conferir = async (texto, foto) => { await k.locator('.falta').waitFor({ timeout: 20000 }); const t = await k.locator('.falta').textContent(), l = await k.locator('.placar .fora').textContent(); exigir(t === texto && l.startsWith('12º') && l.includes('você'), `minha posicao: ${l} | ${t}`); exigir(await k.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a minha posicao saiu da tela'); exigir(pedido.url().includes('primeiros=10'), 'a lista nao pede os dez primeiros'); exigir(pedido.headers()['x-jogador'] === cod && !pedido.url().includes(cod), 'o codigo foi pelo lugar errado'); await k.locator('.falta').scrollIntoViewIfNeeded(); await k.screenshot({ path: join(fotos, foto) }); };
    await falso({ posicao: 12, pontos: 160, faltam: 41 }); await k.goto(base + '/'); await conferir('Faltam 41 pontos para você passar o 11º lugar.', 'site-posicao-inicio.png');
    await k.goto(base + '/ranking/'); await conferir('Faltam 41 pontos para você passar o 11º lugar.', 'site-posicao-geral.png'); await k.unroute('**/api/ranking?*');
    await falso({ posicao: 12, pontos: 4, faltam: 1 }, gente.map(g => ({ ...g, pontos: 9 }))); await k.goto(base + '/jogos/defenda-o-fogo/#ranking'); await conferir('Falta 1 onda para você passar o 11º lugar.', 'site-posicao-jogo.png'); await k.unroute('**/api/ranking?*'); await k.goto(base + '/ranking/'); await k.locator('.placar .eu').waitFor({ timeout: 20000 }); exigir(await k.locator('.falta').count() === 0, 'mostrou quanto falta para quem ja esta na lista'); await k.getByRole('button', { name: 'Desde o começo' }).tap(); await k.locator('.placar .eu').waitFor({ timeout: 20000 }); }
  await k.getByRole('button', { name: 'Apagar meu nome' }).tap(); await k.getByRole('button', { name: 'Sim, apagar' }).tap(); await k.getByText('saíram do ranking').waitFor({ timeout: 20000 });
  await k.getByText('Ninguém entrou nesta lista ainda').waitFor({ timeout: 20000 }); exigir(await k.locator('.convite .botao').count() === 1 && await k.locator('a[href="/#desafio"].botao').count() === 0 && /^\/jogar\/.*&direto=1$/.test(await k.locator('.convite .botao').getAttribute('href')), 'o ranking vazio nao abre um desafio');
  exigir(await k.evaluate(() => !localStorage.getItem('jogarena.jogador') && !localStorage.getItem('jogarena.apelido')), 'o codigo ficou no aparelho');
  // Vazio, o ranking cabe em uma linha na pagina inicial, com um link que ja abre o desafio.
  await k.goto(base + '/'); await k.getByText('O 1º lugar de hoje está vago').waitFor({ timeout: 20000 }); exigir(await k.locator('.ranking:not(.mais-jogados)').count() === 0 && /^\/jogar\//.test(await k.locator('.ranking-vago a').first().getAttribute('href')), 'o ranking vazio ocupou a pagina inicial'); await k.locator('.ranking-vago').scrollIntoViewIfNeeded(); await k.screenshot({ path: join(fotos, 'site-convite-inicio.png') });
  await k.getByRole('link', { name: 'Ver o ranking' }).tap(); await k.waitForURL('**/ranking/'); await k.locator('.convite .botao').waitFor({ timeout: 20000 });
  // Dia vazio mostra a semana; e, se o servidor falha, a pagina avisa e o link continua.
  { const um = [{ posicao: 1, apelido: 'Tatu Bom', avatar: 'caramelo.uva.nada.papel', pontos: 100, jogos: 1 }];
    await k.route('**/api/ranking?*', r => r.fulfill({ json: { ligado: true, mais: false, lista: r.request().url().includes('semana') ? um : [] } })); await k.goto(base + '/'); await k.locator('.ranking:not(.mais-jogados) .placar', { hasText: 'Tatu Bom' }).waitFor({ timeout: 20000 });
    exigir(await k.locator('.ranking:not(.mais-jogados) [aria-pressed=true]').textContent() === 'Semana' && await k.getByText('O 1º lugar de hoje está vago').isVisible(), 'o dia vazio escondeu a semana'); await k.unroute('**/api/ranking?*');
    await k.route('**/api/ranking?*', r => r.fulfill({ status: 503, body: '' })); await k.goto(base + '/'); await k.getByText('O ranking não carregou agora').waitFor({ timeout: 20000 }); exigir(await k.locator('.ranking-vago a[href="/ranking/"]').isVisible(), 'o ranking sumiu quando o servidor falhou'); await k.unroute('**/api/ranking?*');
    // Tentar de novo e abrir a lista pelo teclado nao podem devolver o foco ao comeco da pagina.
    await k.route('**/api/ranking?*', r => r.fulfill({ json: { ligado: true, mais: false, lista: um } })); await k.evaluate(() => scrollTo(0, document.querySelector('.ranking-vago').getBoundingClientRect().top + scrollY - 300)); await k.getByRole('button', { name: 'Tentar de novo' }).press('Enter'); await k.getByRole('button', { name: 'Ver os primeiros' }).waitFor({ timeout: 20000 });
    await k.waitForFunction(() => document.activeElement !== document.body, null, { timeout: 3000 }); await k.getByRole('button', { name: 'Ver os primeiros' }).press('Enter'); await k.waitForFunction(() => document.activeElement.id === 'ranking', null, { timeout: 3000 }); await k.unroute('**/api/ranking?*'); errosRanking.splice(0, 9, ...errosRanking.filter(e => !e.includes('503'))); }
  k.casa = `http://localhost:${porta + 1}`; await k.goto(k.casa + '/'); await k.waitForLoadState('networkidle');
  exigir(await k.locator('.ranking, .ranking-vago').count() === 0, 'sem banco, a pagina inicial mostrou o ranking');
  await perder(k); exigir(await k.locator('#ranking').isHidden(), 'sem banco, o jogo ofereceu o ranking');
  exigir(!errosRanking.length, `ranking: ${errosRanking.join(' | ')}`); await k.close();
  // Trailer: o mouse parado no cartao mostra a partida; sair tira o video. Com as animacoes do aparelho desligadas ele ainda toca, so que demora mais; com "Menos movimento" no site, fica a foto.
  for (const [calmo, aparelho] of [[false, false], [false, true], [true, false]]) {
    const c = await nav.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: aparelho ? 'reduce' : 'no-preference' }), v = await c.newPage(), baixou = []; if (calmo) await c.addInitScript(() => localStorage.setItem('jogarena.calmo', '1')); v.on('request', q => { if (q.url().includes('.mp4')) baixou.push(q.url()); });
    await v.goto(base + '/', { waitUntil: 'networkidle' }); exigir(!baixou.length, 'o trailer baixou sem ninguem pedir'); const minis = v.locator('.figurinha');
    for (let i = 0; i < 33; i++) { await minis.nth(i).hover(); if (calmo) { await v.waitForTimeout(900); exigir(await v.locator('.trailer').count() === 0, 'trailer com menos movimento'); break; } await v.locator('.trailer.rodando').waitFor({ timeout: 20000 }); exigir(await v.locator('.trailer').count() === 1 && await v.locator('.trailer').evaluate(e => e.muted && e.loop && !e.paused && e.videoWidth === 640), 'o trailer nao anda mudo'); if (aparelho) break; }
    if (!calmo && !aparelho) { exigir(new Set(baixou).size === 33, 'faltou trailer de algum jogo'); await v.screenshot({ path: join(fotos, 'site-trailer.png') }); await v.mouse.move(5, 5); await v.locator('.trailer').waitFor({ state: 'detached', timeout: 5000 });
      const f = v.locator('.figurinha.so-no-computador').first(); exigir(await v.locator('.figurinha .numero').count() === 0 && !/Computador|Controle/.test(await f.locator('.selos').evaluate(e => { const c = e.cloneNode(true); c.querySelectorAll('.so-leitor').forEach(s => s.remove()); return c.textContent; })), 'a figurinha voltou a ter numero ou o nome dos aparelhos');
      exigir(await v.evaluate(() => { const l = [...document.querySelectorAll('.album .figurinha')].map(f => ({ y: Math.round(f.getBoundingClientRect().top), b: Math.round(f.querySelector('.acoes .botao').getBoundingClientRect().top) })); return l.length > 3 && l.every(a => l.every(c => a.y !== c.y || Math.abs(a.b - c.b) <= 1)); }), 'botoes do album desalinhados na mesma fileira');
      exigir(await v.evaluate(() => document.querySelectorAll('.figurinha .arte .selos').length === 33 && !document.querySelector('.so-icones [title]')), 'faltam os icones dos aparelhos na lista de jogos, ou voltou a descricao'); }
    await c.close();
  }
  // Limite de tempo: escolhido no site, para a partida; cinco minutos a mais so uma vez.
  // O teste avanca os quadros, para nao depender da velocidade do computador.
  const t = await nav.newPage({ viewport: { width: 390, height: 640 }, isMobile: true, hasTouch: true }), errosTempo = [];
  t.on('pageerror', e => errosTempo.push(e.message));
  await t.route('**/jogar/defenda-o-fogo/', r => r.fulfill({ contentType: 'text/html', body: dev }));
  const tempo = s => t.evaluate(v => localStorage.setItem('jogarena.tempo', v), `${dia}:${s}`), guardado = () => t.evaluate(() => localStorage.getItem('jogarena.tempo'));
  const jogar = async () => { await t.goto('about:blank'); await t.goto(base + '/jogar/defenda-o-fogo/#direto=1&manual=1&noscale=1'); await t.waitForFunction(() => window.__cw, null, { timeout: 60000 }); };
  const segundos = n => t.evaluate(n => { for (let i = 0; i < n * 30; i++) __cw.avancar(1 / 30, 1 / 30); }, n);
  const limite = (g, nome) => g.locator('.limites').getByRole('button', { name: nome, exact: true });
  await t.goto(base + '/tempo/'); await limite(t, '15 min').click(); await t.getByText('limite de 15 minutos').waitFor({ timeout: 20000 });
  await tempo(890); await t.reload(); await t.locator('.anel', { hasText: '14 minutos hoje' }).waitFor({ timeout: 20000 });
  exigir(await limite(t, '15 min').getAttribute('aria-pressed') === 'true' && await t.locator('.limites [aria-pressed=true]').count() === 1, 'o limite nao ficou salvo');
  const falta = async (s, frase) => { await tempo(s); await t.reload(); await t.getByText(frase, { exact: true }).waitFor({ timeout: 20000 }).catch(async () => { throw new Error(`falta de ${s}: ${await t.locator('#falta').textContent()}`); }); };
  await falta('890:0', 'Falta 1 minuto para o limite de hoje.'); await falta('60:0', 'Faltam 14 minutos para o limite de hoje.'); await falta('950:0', 'O limite de hoje já acabou. Dentro do jogo, ainda dá para pedir mais cinco minutos.'); await falta('900:5', 'Faltam 5 minutos para o limite de hoje. Os cinco minutos a mais de hoje já foram pedidos.');
  await limite(t, '5 min').click(); await t.getByText('O limite de hoje já acabou. Os cinco').waitFor({ timeout: 20000 }); await t.screenshot({ path: join(fotos, 'site-tempo-falta.png') }); await limite(t, '15 min').click(); await tempo('890:0');
  await jogar(); await segundos(6); exigir(await t.locator('#pausa').isHidden(), 'parou antes do limite');
  exigir(await guardado() === `${dia}:895:0`, `tempo guardado errado: ${await guardado()}`);
  await segundos(5); exigir(await t.locator('#esgotou').isVisible(), 'o limite nao parou a partida'); exigir(await t.locator('#aviso-tempo').isHidden(), 'o recado cobre a pausa do limite');
  await t.screenshot({ path: join(fotos, 'site-jogo-limite.png') });
  await t.keyboard.press('p'); await segundos(1); exigir(await t.locator('#esgotou').isVisible() && await t.locator('#continuar').isHidden(), 'a tecla P furou o limite');
  await t.locator('#mais-tempo').tap(); await segundos(20); exigir(await t.locator('#pausa').isHidden(), 'os cinco minutos a mais nao valeram');
  exigir((await guardado()).endsWith(':5'), 'os cinco minutos nao foram guardados');
  await t.goto(base + '/tempo/'); await tempo('1198:5'); await jogar(); await segundos(5);
  exigir(await t.locator('#esgotou').isVisible() && await t.locator('#mais-tempo').isHidden(), 'ofereceu mais tempo pela segunda vez');
  await t.locator('#encerrar').tap(); await segundos(8);
  exigir((await t.locator('#tela-tempo').textContent()).includes('O limite de hoje acabou') && await t.locator('#tela-tempo').isVisible(), 'o fim por limite nao avisou');
  exigir(await t.locator('#jogar').isHidden() && (await t.locator('#tela-titulo').textContent()).startsWith('Onda'), 'o fim por limite nao mostrou o resultado, ou deixou jogar de novo');
  await t.screenshot({ path: join(fotos, 'site-jogo-limite-fim.png') });
  await jogar(); exigir(await t.locator('#tela').isVisible() && await t.locator('#jogar').isHidden(), 'abriu partida nova depois do limite');
  exigir(!errosTempo.length, `tempo: ${errosTempo.join(' | ')}`); await t.close();
  // Progresso: o codigo leva tudo a outro aparelho, e o login (com um Google de mentira) mantem dois iguais.
  { // Luzes, movimento e som: duas chaves para todos os jogos, e a pagina do jogo avisa antes
    const c = await nav.newContext({ viewport: { width: 390, height: 844 } }), g = await c.newPage(); await g.addInitScript(() => { if (!localStorage.getItem('jogarena.calmo')) { localStorage.setItem('resgate-no-temporal.raios', 'sim'); localStorage.setItem('defenda-o-fogo.claroes', 'fortes'); } });
    for (const id of ['defenda-o-fogo', 'drift-na-serra', 'drift-no-lago', 'resgate-no-temporal', 'desenhe-e-corra', 'samurai-saltador', 'voo-na-costa', 'axolote-na-tinta', 'bike-na-ladeira', 'rasante-na-montanha', 'manobras-na-neve', 'kart-dos-bichos', 'rali-na-chuva', 'robos-no-subsolo', 'do-lago-ao-farol', 'saltos-no-canion', 'duelo-de-dragoes', 'vida-na-ilha', 'pesca-em-alto-mar', 'moto-a-mil', 'monstro-guloso', 'sinuca-do-caramelo', 'basquete-no-terraco', 'golfe-das-capivaras', 'trinca-do-toto', 'pula-pula-nas-nuvens', 'skate-no-expediente', 'pedra-no-rio', 'pingue-pongue-relampago', 'sapo-estagiario', 'cata-certo', 'xadrez-de-caderno', 'rei-cansado']) { await g.goto(base + `/jogos/${id}/`); await g.locator('.chamada .meta-de-hoje', { hasText: 'Desafio de hoje:' }).waitFor({ timeout: 20000 }); exigir(/^Tem .* e som\. Ajustar movimento e som$/.test(await g.locator('.chamada .aviso-de-conforto').textContent()), `${id}: a pagina nao avisa de luz, movimento e som`); }
    await g.locator('.chamada .aviso-de-conforto').click(); await g.waitForURL('**/progresso/#conforto'); const calmo = g.getByRole('button', { name: /^Menos movimento/ }), mudo = g.getByRole('button', { name: /^Começar sem som/ });
    await calmo.click(); await mudo.click(); exigir(await calmo.getAttribute('aria-pressed') === 'true' && await mudo.getAttribute('aria-pressed') === 'true' && await g.evaluate(() => localStorage.getItem('jogarena.calmo') === '1' && localStorage.getItem('jogarena.mudo') === '1' && !localStorage.getItem('resgate-no-temporal.raios') && !localStorage.getItem('defenda-o-fogo.claroes')), 'as chaves de conforto nao guardam, ou a escolha antiga do jogo fica por cima');
    await g.goto(base + '/'); exigir(await g.evaluate(() => document.documentElement.hasAttribute('data-calmo')), 'o site nao segue menos movimento'); await c.close();
  }
  const errosProgresso = [], aparelho = async (inicio, tamanho = { width: 390, height: 844 }) => { const x = await nav.newContext({ viewport: tamanho }), g = await x.newPage(); g.on('pageerror', e => errosProgresso.push(e.message)); g.on('console', m => { if (m.type() === 'error') errosProgresso.push(m.text()); }); await g.goto(base + '/progresso/'); await g.evaluate(v => Object.entries(v).forEach(([c, n]) => localStorage.setItem(c, n)), inicio); await g.reload(); return g; };
  const a1 = await aparelho({ 'defenda-o-fogo.recorde': '12', 'jogarena.favoritos': 'drift-na-serra' }), a2 = await aparelho({ 'defenda-o-fogo.recorde': '7', 'drift-na-serra.recorde': '5000' }, { width: 1280, height: 720 });
  await a1.getByText('onda 12').waitFor({ timeout: 20000 }); await a1.getByRole('button', { name: 'Criar código' }).click(); await a1.locator('.codigo-curto').waitFor({ timeout: 20000 }); await a1.screenshot({ path: join(fotos, 'site-codigo-curto.png'), fullPage: true });
  const linkCodigo = await a1.evaluate(async () => { let t = ''; navigator.clipboard.writeText = async x => { t = x; }; [...document.querySelectorAll('button')].find(b => b.textContent === 'Copiar link').click(); await new Promise(r => setTimeout(r, 100)); return t; });
  await a2.goto('about:blank'); await a2.goto(linkCodigo); await a2.getByText(`Este código traz: ${FOGO}, onda 12`).waitFor({ timeout: 20000 }); exigir(!a2.url().includes('codigo='), 'o codigo ficou no endereco');
  await a2.screenshot({ path: join(fotos, 'site-progresso-codigo.png'), fullPage: true });
  await a2.getByRole('button', { name: 'Juntar com o meu' }).click(); await a2.getByText('Pronto! O progresso').waitFor(); exigir(await a2.evaluate(() => localStorage.getItem('defenda-o-fogo.recorde') === '12' && localStorage.getItem('drift-na-serra.recorde') === '5000'), 'o codigo nao juntou o melhor');
  await a2.goto('about:blank'); await a2.goto(linkCodigo); await a2.getByText('só funciona uma vez').waitFor({ timeout: 20000 });
  await a2.getByLabel('Digite o código').fill('abc'); await a2.getByText('O código tem 6 letras').waitFor();
  await a2.getByLabel('Digite o código').fill('zzz zzz'); await a2.getByText('Código não encontrado').waitFor({ timeout: 20000 }); errosProgresso.splice(0, 9, ...errosProgresso.filter(e => !e.includes('404')));
  // O texto comprido, que tinha botao ate a #316, continua abrindo para quem guardou um.
  { const { limpar, paraCodigo } = await import('../../jogos/comum/progresso.ts'), antigo = paraCodigo(limpar({ recordes: { 'defenda-o-fogo': 12 } })); exigir(await a1.getByRole('button', { name: /reserva/ }).count() === 0, 'o botao da reserva voltou'); await a2.getByLabel('Digite o código').fill(antigo); await a2.getByText(`Este código traz: ${FOGO}, onda 12`).waitFor({ timeout: 20000 }); }
  { // O codigo leva a ilha do perfil. Sem ilha aqui, entra direto; com outra no lugar, pergunta antes.
    const K = 'vida-na-ilha.ilha', por = (g, seed, name, island) => g.evaluate(([k, o]) => { localStorage.setItem(k, JSON.stringify(o)); dispatchEvent(new Event('jogarena:guardado')); }, [K, { v: 1, seed, inv: [], vill: [], name, island, coins: 1500 }]), qual = g => g.evaluate(k => JSON.parse(localStorage.getItem(k) ?? '{}').island, K);
    const levar = async () => { await a1.getByRole('button', { name: 'Criar código' }).click({ timeout: 90000 }); const c = await a1.locator('.codigo-curto').textContent({ timeout: 20000 }); await a2.getByLabel('Digite o código').fill(c); await a2.getByText('a ilha Lagoinha, de Ana').first().waitFor({ timeout: 20000 }); await a2.getByRole('button', { name: 'Juntar com o meu' }).click(); };
    exigir(await a1.getByText('Cada perfil tem o seu código').count() === 0 && await a2.getByText('O que vier entra').count() === 0 && await a1.locator('.perfis').count() === 0 && !/perfi[ls]/i.test(await a1.locator('main').innerText()) && await a1.locator('#mundos').count() === 0, 'a pagina fala em perfis ou mostra a escolha sem precisar');
    await por(a1, 7, 'Ana', 'Lagoinha'); await levar(); await a2.waitForFunction(k => JSON.parse(localStorage.getItem(k) ?? '{}').island === 'Lagoinha', K);
    await por(a2, 8, 'Bia', 'Areia'); await a1.evaluate(k => { localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), coins: 1600 })); dispatchEvent(new Event('jogarena:guardado')); }, K); await levar();
    await a2.getByRole('button', { name: 'Ficar com a do código' }).waitFor(); exigir(await qual(a2) === 'Areia', 'o codigo trocou a ilha sem perguntar'); await a2.getByRole('button', { name: 'Ficar com a deste aparelho' }).click(); await a2.getByText('Pronto! Ficou a ilha Areia').waitFor(); exigir(await qual(a2) === 'Areia', 'a escolha nao valeu');
    await a2.setViewportSize({ width: 320, height: 568 }); exigir(await a2.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a parte do codigo passa da tela em 320'); await a2.setViewportSize({ width: 1280, height: 720 });
  }
  for (const g of [a1, a2]) { await g.getByRole('link', { name: 'Continuar com Google' }).click(); await g.getByText('Tudo salvo na sua conta').waitFor({ timeout: 20000 }); }
  { // A ilha na conta: a1 tem a Lagoinha, a2 tem a Areia. Ninguem e trocado sem resposta; depois, o que muda em um chega ao outro.
    const K = 'vida-na-ilha.ilha', da = async g => JSON.parse(await g.evaluate(k => localStorage.getItem(k), K)), muda = (g, moedas) => g.evaluate(([k, n]) => { localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), coins: n })); dispatchEvent(new Event('jogarena:guardado')); }, [K, moedas]), mandou = g => g.waitForResponse(r => r.request().method() === 'PUT' && r.url().endsWith('/api/conta/mundos') && r.ok(), { timeout: 20000 });
    await a2.getByText('Há duas em').first().waitFor({ timeout: 20000 }); exigir((await da(a1)).island === 'Lagoinha' && (await da(a2)).island === 'Areia', 'trocou a ilha sem perguntar'); await a2.locator('section:has(#mundos)').screenshot({ path: join(fotos, 'site-duas-ilhas.png') });
    await a2.getByRole('button', { name: 'Ficar com a da conta' }).click(); await a2.getByText('Pronto! Ficou a ilha Lagoinha').waitFor({ timeout: 20000 }); exigir((await da(a2)).island === 'Lagoinha', 'a escolha nao valeu');
    let foi = mandou(a2); await muda(a2, 7777); await foi; await a1.reload(); await a1.waitForFunction(k => JSON.parse(localStorage.getItem(k)).coins === 7777, K, { timeout: 20000 });
    // Com o jogo aberto em outra aba, espera; fechado, traz.
    await a1.evaluate(() => { void navigator.locks.request('jogarena.vida-na-ilha', { mode: 'shared' }, () => new Promise(f => { window.__soltar = f; })); }); foi = mandou(a2); await muda(a2, 8888); await foi; await a1.evaluate(() => dispatchEvent(new Event('jogarena:guardado'))); await a1.waitForTimeout(2500); exigir((await da(a1)).coins === 7777, 'trocou a ilha com o jogo aberto'); await a1.reload(); await a1.waitForFunction(k => JSON.parse(localStorage.getItem(k)).coins === 8888, K, { timeout: 20000 });
    await a2.reload(); await a2.getByText('Tudo salvo na sua conta').waitFor({ timeout: 20000 });
  }
  await a1.reload(); await a1.getByText('5.000 pontos').waitFor({ timeout: 20000 }); await a1.screenshot({ path: join(fotos, 'site-progresso-conta.png'), fullPage: true });
  // Um favorito mudado na pagina inicial chega ao outro aparelho.
  const salvou = a1.waitForResponse(r => r.request().method() === 'PUT' && r.url().endsWith('/api/conta') && (r.request().postData() ?? '').includes('drift-no-lago"]'), { timeout: 20000 });
  await a1.goto(base + '/'); exigir(await a1.locator('.eu.entrou').count() === 1, 'o topo nao mostra que a pessoa entrou'); await trocarPara(a1, LAGO); await a1.locator('.painel').getByRole('button', { name: `Pôr ${LAGO} nos favoritos` }).click(); await salvou;
  await a2.reload(); await a2.waitForFunction(() => localStorage.getItem('jogarena.favoritos') === 'drift-na-serra,drift-no-lago', null, { timeout: 20000 });
  await a2.getByRole('button', { name: 'Sair' }).click(); await a2.getByRole('button', { name: 'É de outro' }).click(); await a2.getByText('este aparelho ficou limpo').waitFor({ timeout: 20000 }); exigir(await a2.evaluate(() => !localStorage.getItem('vida-na-ilha.ilha') && !localStorage.getItem('defenda-o-fogo.recorde') && !localStorage.getItem('jogarena.conta')), 'o aparelho nao ficou limpo');
  await a1.goto(base + '/progresso/'); await a1.getByRole('button', { name: 'Apagar minha conta' }).click(); await a1.getByRole('button', { name: 'Apagar minha conta' }).click(); await a1.getByText('Conta apagada').waitFor({ timeout: 20000 }); exigir(await a1.evaluate(() => localStorage.getItem('defenda-o-fogo.recorde')) === '12', 'apagar a conta tirou o progresso do aparelho');
  // Apagar tudo com a conta aberta leva a conta junto. Aparelho emprestado muda o endereco da entrada.
  { await a1.getByLabel('Este aparelho é da escola').check(); exigir((await a1.locator('.google').getAttribute('href')).endsWith('emprestado=1'), 'o aviso de aparelho emprestado nao chega ao servidor'); await a1.getByRole('link', { name: 'Continuar com Google' }).click(); await a1.getByText('Tudo salvo na sua conta').waitFor({ timeout: 20000 });
    await a1.getByRole('button', { name: 'Apagar o que é meu' }).click(); await a1.getByRole('button', { name: 'Sim, apagar tudo, com a conta' }).click(); await a1.getByText('Este aparelho ficou limpo').waitFor({ timeout: 20000 }); await a1.getByRole('link', { name: 'Continuar com Google' }).waitFor({ timeout: 20000 }); exigir(await a1.evaluate(async () => !localStorage.getItem('defenda-o-fogo.recorde') && !localStorage.getItem('jogarena.conta') && !(await (await fetch('/api/conta')).json()).entrou), 'a conta ou o perfil nao foram apagados'); }
  // Espaco: mostra quanto os jogos guardam e libera sem mexer nos recordes.
  { await a1.evaluate(async () => { localStorage.setItem('defenda-o-fogo.recorde', '12'); await (await caches.open('jogarena-lago-v1')).put('/teste', new Response(new Uint8Array(3 * 1048576))); }); await a1.reload(); await a1.getByText('cerca de 3 MB').waitFor({ timeout: 20000 }); await a1.getByRole('button', { name: 'Liberar espaço' }).click(); await a1.getByText('espaço liberado').waitFor(); await a1.screenshot({ path: join(fotos, 'site-progresso-espaco.png'), fullPage: true }); exigir(await a1.evaluate(async () => !(await caches.keys()).length && localStorage.getItem('defenda-o-fogo.recorde') === '12'), 'liberar espaco falhou ou tirou o recorde'); }
  await a1.goto(`http://localhost:${porta + 1}/progresso/`); await a1.waitForLoadState('networkidle'); exigir(await a1.locator('.google').count() === 0, 'com o login fechado, o botao apareceu');
  // Perfis no mesmo navegador: cada um com o seu, inclusive tempo e limite; o novo comeca com o limite de quem criou; quem esta no ranking so sai com os pontos retirados.
  { const p = await aparelho({ 'defenda-o-fogo.recorde': '12', 'jogarena.nome': 'Ana', 'jogarena.jogador': 'a'.repeat(32), 'jogarena.limite': '30' }), v = c => p.evaluate(k => localStorage.getItem(k), c), campo = p.getByLabel('Apelido do novo perfil'), criar = p.getByRole('button', { name: 'Criar e trocar' }), diz = t => p.locator('#perfis-recado', { hasText: t }).waitFor({ timeout: 20000 });
    exigir(await campo.count() === 0, 'os perfis aparecem para quem joga sozinho'); await p.locator('.mais-alguem').screenshot({ path: join(fotos, 'site-mais-alguem.png') }); await p.getByRole('button', { name: 'Mais alguém joga neste aparelho?' }).click();
    await campo.fill('ana'); await criar.click(); await diz('Já há um perfil'); await campo.fill('puta'); await criar.click(); exigir((await p.locator('#perfis-recado').textContent()).length > 5 && await v('jogarena.perfis') === null, 'perfil com apelido ruim');
    const novo = async n => { await campo.fill(n); await Promise.all([p.waitForEvent('load'), criar.click()]); await p.locator('.perfis li strong', { hasText: n }).first().waitFor(); };
    await novo('Beto'); exigir(await v('defenda-o-fogo.recorde') === null && await v('jogarena.jogador') === null && await v('jogarena.nome') === 'Beto' && await v('jogarena.limite') === '30', 'o perfil novo herdou dados');
    await p.evaluate(() => { localStorage.setItem('drift-na-serra.recorde', '777'); dispatchEvent(new Event('jogarena:guardado')); }); await p.getByText('Cada perfil tem o seu código').waitFor(); exigir(await p.getByText('O que vier entra').count() === 1 && await p.getByRole('link', { name: 'Troque de perfil' }).count() === 1, 'com dois perfis, a pagina nao diz de quem e o codigo'); await p.locator('.perfis').screenshot({ path: join(fotos, 'site-perfis.png') });
    await Promise.all([p.waitForEvent('load'), p.getByRole('button', { name: 'Trocar para Ana' }).click()]); exigir(await v('defenda-o-fogo.recorde') === '12' && await v('drift-na-serra.recorde') === null && await v('jogarena.nome') === 'Ana' && JSON.parse(await v('jogarena.perfis')).length === 1, 'a troca misturou os perfis');
    // Cada um tem o seu tempo e o seu limite. A senha do responsavel protege o limite e a criacao de perfil, e continua ao trocar.
    await p.evaluate(d => { localStorage.setItem('jogarena.tempo', `${d}:600:0`); }, diaDeHoje()); await p.goto(base + '/tempo/'); await p.getByText('Pôr uma senha').click(); const senha = p.locator('#senha'), confirma = async s => { await senha.fill(s); await p.locator('.senha .botao').click(); };
    await confirma('12'); await p.getByText('A senha tem de 4 a 8 números.').waitFor(); await confirma('2468'); await p.getByText('mudar o limite ou criar um perfil pede a senha').waitFor(); exigir(!(await v('jogarena.senha')).includes('2468'), 'a senha ficou a vista');
    await limite(p, '1 hora').click(); await confirma('1111'); await p.getByText('Senha errada').waitFor(); await p.locator('.relogio').screenshot({ path: join(fotos, 'site-senha.png') }); exigir(await v('jogarena.limite') === '30', 'mudou o limite sem a senha'); await confirma('2468'); await p.getByText('limite de 1 hora por dia para Ana').waitFor(); exigir(await v('jogarena.limite') === '60', 'a senha certa nao mudou o limite');
    await p.goto(base + '/progresso/'); await Promise.all([p.waitForEvent('load'), p.getByRole('button', { name: 'Trocar para Beto' }).click()]); exigir(await v('jogarena.limite') === '30' && await v('jogarena.tempo') !== `${diaDeHoje()}:600:0` && !!(await v('jogarena.senha')), 'tempo, limite ou senha misturados entre os perfis'); await Promise.all([p.waitForEvent('load'), p.getByRole('button', { name: 'Trocar para Ana' }).click()]); exigir(await v('jogarena.tempo') === `${diaDeHoje()}:600:0`, 'o tempo do perfil se perdeu');
    await campo.fill('Caio'); await criar.click(); await senha.waitFor(); exigir(JSON.parse(await v('jogarena.perfis')).length === 1, 'criou perfil sem a senha'); await p.locator('.senha').getByRole('button', { name: 'Cancelar' }).click();
    await p.goto(base + '/tempo/'); await p.getByText('Tirar a senha').click(); for (let i = 0; i < 5; i++) { await confirma('0000'); await p.waitForFunction(n => localStorage.getItem('jogarena.senha').split(':')[2] === n, String(i + 1)); } await confirma('2468'); await p.getByText('Muitas tentativas').waitFor(); await p.evaluate(() => localStorage.setItem('jogarena.senha', localStorage.getItem('jogarena.senha').replace(/:\d+$/, ':1'))); await confirma('2468'); await p.getByText('o limite não pede mais senha').waitFor(); exigir(await v('jogarena.senha') === null, 'a senha nao saiu'); await p.goto(base + '/progresso/');
    await novo('Caio'); await novo('Duda'); await p.getByText('Cabem 4 perfis').waitFor(); exigir(await campo.count() === 0, 'passou do maximo de perfis');
    await p.getByRole('button', { name: 'Apagar o que é deste perfil' }).click(); await p.getByRole('button', { name: 'Sim, apagar tudo' }).click(); await p.getByText('ficou limpo').waitFor(); exigir(JSON.parse(await v('jogarena.perfis')).length === 3, 'apagar um perfil levou os outros');
    let ligado = false; await p.route('**/api/jogador', r => r.fulfill({ json: { ligado } })); const tirar = async () => { await p.getByRole('button', { name: 'Remover Ana' }).click(); await p.getByRole('button', { name: 'Sim, remover' }).click(); };
    await tirar(); await diz('Não deu para tirar'); exigir(JSON.parse(await v('jogarena.perfis')).length === 3, 'removeu quem ainda esta no ranking'); ligado = true; await p.getByRole('button', { name: 'Sim, remover' }).click(); await diz('Perfil removido'); exigir(!(await v('jogarena.perfis')).includes('Ana'), 'o perfil nao saiu');
    await p.context().close(); }
  // Apagar tudo: pergunta antes, limpa o que e da Jogarena e mantem o limite de tempo.
  await a2.evaluate(() => { localStorage.setItem('defenda-o-fogo.recorde', '12'); localStorage.setItem('jogarena.limite', '30'); localStorage.setItem('drift-na-serra.ajuda', 'nao'); localStorage.setItem('jogarena.mudo', '1'); localStorage.setItem('outro.site', 'x'); localStorage.setItem('jogarena.jogador', 'x'); }); await a2.goto(base + '/progresso/'); await a2.route('**/api/jogador', r => r.fulfill({ json: { ligado: false } }));
  const tudo = () => a2.evaluate(() => Object.keys(localStorage).filter(c => c !== 'jogarena.tempo').sort().join());
  await a2.getByRole('button', { name: 'Apagar o que é meu' }).click(); await a2.locator('#apagar').screenshot({ path: join(fotos, 'site-apagar.png') }); await a2.getByRole('button', { name: 'Cancelar' }).click(); exigir((await tudo()).includes('defenda-o-fogo.recorde'), 'cancelar apagou');
  await a2.getByRole('button', { name: 'Apagar o que é meu' }).click(); await a2.getByRole('button', { name: 'Sim, apagar tudo' }).click(); await a2.getByText('seus pontos do ranking não saíram').waitFor(); exigir(await tudo() === 'jogarena.jogador,jogarena.limite,outro.site', 'apagar sem ranking: ' + await tudo());
  await a2.unroute('**/api/jogador'); await a2.route('**/api/jogador', r => r.fulfill({ json: { ligado: true } })); await a2.getByRole('button', { name: 'Apagar o que é meu' }).click(); await a2.getByRole('button', { name: 'Sim, apagar tudo' }).click(); await a2.getByText('Este aparelho ficou limpo.').waitFor(); exigir(await tudo() === 'jogarena.limite,outro.site', 'apagar deixou: ' + await tudo());
  exigir(!errosProgresso.length, `progresso: ${errosProgresso.join(' | ')}`); await a1.context().close(); await a2.context().close();
  // Teclado: o primeiro Tab mostra o atalho e ele leva ao conteudo.
  await p.goto(base + '/'); await p.keyboard.press('Tab');
  exigir(await p.locator('.pular').evaluate(a => a === document.activeElement && a.getBoundingClientRect().height >= 44), 'o atalho para o conteudo nao apareceu');
  await p.keyboard.press('Enter');
  exigir(await p.evaluate(() => document.activeElement?.id) === 'conteudo', 'o atalho nao levou ao conteudo');
  // Comeca escuro em qualquer aparelho; a escolha da pessoa continua depois de recarregar.
  await p.emulateMedia({ colorScheme: 'light' }); await p.reload();
  await p.getByRole('button', { name: 'Tema escuro', pressed: true }).click();
  await p.reload();
  await p.getByRole('button', { name: 'Tema escuro', pressed: false }).waitFor({ timeout: 20000 });
  exigir(await p.evaluate(() => document.documentElement.dataset.tema) === 'claro', 'o tema escolhido nao ficou salvo');
  // O portal e o jogo calculam o mesmo desafio do dia.
  await p.locator('.painel .jogar').click(); await p.waitForURL('**/jogar/defenda-o-fogo/#semente=*');
  // Do portal, a partida comeca sem pedir outro "Jogar"; a pausa oferece a saida.
  await p.locator('#load').waitFor({ state: 'detached', timeout: 40000 });
  exigir(await p.locator('#tela').isHidden(), 'o jogo pediu para tocar em Jogar de novo');
  await p.keyboard.press('p'); await p.locator('#pausa').waitFor({ timeout: 20000 });
  exigir(await p.locator('#pausa a').getAttribute('href') === '/', 'a pausa nao leva de volta ao site');
  await p.screenshot({ path: join(fotos, 'site-jogo-pausa.png') });
  await p.locator('#continuar').click(); await p.locator('#pausa').waitFor({ state: 'hidden', timeout: 20000 });
  // No celular, o toque no desafio (fora da tela, precisa rolar) tambem abre o jogo.
  const c = await nav.newPage({ viewport: { width: 390, height: 640 }, isMobile: true, hasTouch: true });
  await c.goto(base + '/'); await c.locator('.painel .jogar').tap({ timeout: 20000 });
  await c.waitForURL('**/jogar/defenda-o-fogo/#semente=*', { timeout: 30000 }); await c.close();
  // Portal e jogo fazem a mesma conta em volta da meia-noite de Brasilia, e as terras seguem a ordem do jogo.
  const fonte = readFileSync(join(raiz, 'jogos/defenda-o-fogo/src/63-partida.js'), 'utf8').match(/function sementeDoDia\(\) \{(.*)\}/)[1];
  const nomes = [...readFileSync(join(raiz, 'jogos/defenda-o-fogo/src/29-biome.js'), 'utf8').matchAll(/key: '\w+', name: '([^']+)'/g)].map(m => m[1]);
  for (const hora of ['2027-01-10T02:59:00Z', '2027-01-10T03:01:00Z']) {
    const q = await nav.newPage(), noJogo = new Function('Date', fonte)({ now: () => Date.parse(hora) });
    await q.clock.setFixedTime(new Date(hora));
    await q.addInitScript(d => localStorage.setItem('defenda-o-fogo.desafio', `${d}:9`), noJogo);
    await q.goto(base + '/');
    await q.getByText('Você venceu: chegou à onda 9').waitFor({ timeout: 20000 });
    const convite = decodeURIComponent(await q.getByRole('link', { name: `Desafiar no WhatsApp em ${FOGO}` }).getAttribute('href'));
    exigir(convite === `https://wa.me/?text=Cheguei à onda 9 no jogo ${FOGO}. Duvido você passar! https://jogarena.pages.dev/jogar/defenda-o-fogo/#semente=${noJogo}&meta=9`, 'convite errado: ' + convite);
    exigir((await q.locator('.painel .meta strong').textContent()).endsWith(nomes[noJogo % nomes.length]), `a terra do desafio em ${hora} nao e a do jogo`);
    await q.close();
  }
  // No celular, quem venceu os quatro que abrem nele venceu tudo: ninguem pede o Drift no Lago, que so roda no computador.
  const t3 = await nav.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await t3.addInitScript(d => { localStorage['jogarena.album'] = JSON.stringify({ cartas: {}, dias: [d], vencidos: 4, hoje: { dia: d, jogos: ['defenda-o-fogo', 'drift-na-serra', 'resgate-no-temporal', 'desenhe-e-corra', 'samurai-saltador', 'voo-na-costa', 'axolote-na-tinta', 'bike-na-ladeira', 'rasante-na-montanha', 'manobras-na-neve', 'kart-dos-bichos', 'rali-na-chuva', 'robos-no-subsolo', 'do-lago-ao-farol', 'saltos-no-canion', 'duelo-de-dragoes', 'vida-na-ilha', 'pesca-em-alto-mar', 'moto-a-mil', 'monstro-guloso', 'sinuca-do-caramelo', 'basquete-no-terraco', 'golfe-das-capivaras', 'trinca-do-toto', 'pula-pula-nas-nuvens', 'skate-no-expediente', 'pedra-no-rio', 'pingue-pongue-relampago', 'sapo-estagiario', 'cata-certo', 'xadrez-de-caderno', 'rei-cansado'], cartas: ['anta', 'sabia', 'x'] }, meses: {} }); }, dia);
  await t3.goto(base + '/'); await t3.getByRole('heading', { name: 'Você venceu todos!' }).waitFor({ timeout: 20000 });
  exigir(await t3.locator('.final a').getAttribute('href') === '#desafio' && await t3.locator('.final').getByText('Ver os desafios de hoje').isVisible() && await t3.locator('.chapeu').count() === 1, 'o fim da pagina pede desafio a quem venceu todos');
  // Com o resultado neste aparelho, o fim da pagina manda a vitoria que mais passou da meta.
  await t3.evaluate(d => { localStorage['defenda-o-fogo.desafio'] = `${d}:9`; localStorage['drift-na-serra.desafio'] = `${d}:99999`; }, dia); await t3.reload(); await t3.locator('.final .desafiar').waitFor({ timeout: 20000 }); exigir(decodeURIComponent(await t3.locator('.final a').getAttribute('href')).startsWith('https://wa.me/?text=Fiz 99.999 pontos') && await t3.getByText('Sua melhor marca de hoje').isVisible(), 'o fim da pagina nao manda a melhor vitoria');
  exigir(await t3.getByText('Você ganhou 2 cartas hoje').isVisible() && await t3.locator('.premio-do-dia img').count() === 2 && await t3.locator('.outras a', { hasText: 'Jogar sem desafio' }).getAttribute('href') === '/jogar/defenda-o-fogo/#direto=1', 'faltam cartas de hoje, ou quem ja venceu nao tem partida livre'); exigir(await t3.evaluate(() => document.documentElement.scrollWidth) === 360, 'o jogo vencido fora da vista alargou a pagina'); await t3.close();
  // Tocar antes de o React chegar tambem abre o desafio de hoje (public/tema.js).
  { const r = await nav.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await r.route('**/assets/*.js', x => x.abort()); await r.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await r.locator('.painel .jogar').click(); await r.waitForURL(`**/jogar/defenda-o-fogo/#semente=${dia}&direto=1`, { timeout: 20000 }); await r.unroute('**/assets/*.js');
    await r.goto(base + '/ranking/'); exigir(await r.evaluate(() => { const t = () => parseFloat(getComputedStyle(document.body).fontSize), antes = t(); document.documentElement.style.fontSize = '32px'; return antes === 17 && t() === 34 && document.documentElement.scrollWidth <= innerWidth; }), 'a letra nao acompanha o tamanho escolhido no navegador'); await r.close(); }
  // Letra em dobro nas opcoes do navegador, na tela mais estreita. So assim os cortes em em tambem mudam.
  { const g = await abrirChrome('--disable-gpu', '--blink-settings=defaultFontSize=32'); try { for (const c of ['/', '/ranking/', ...Object.keys(REGRAS).map(j => `/jogos/${j}/`)]) { const q = await g.newPage({ viewport: { width: 320, height: 640 } }); await q.route('**/api/ranking?*', r => r.fulfill({ json: { ligado: true, mais: false, lista: [{ posicao: 1, apelido: 'Capivara Veloz', avatar: 'caramelo.uva.nada.papel', pontos: 24800, jogos: 4 }] } })); await q.goto(base + c + (c.startsWith('/jogos/') ? '#ranking' : '')); await q.locator('.ranking-vago button, .placar').first().waitFor({ timeout: 20000 }); if (await q.locator('.ranking-vago button').count()) await q.locator('.ranking-vago button').click({ timeout: 3000 }).catch(() => {}); /* a lista pode abrir sozinha antes do clique */ await q.locator('.ranking:not(.mais-jogados) .placar .onda, .lista-do-ranking .placar .onda').waitFor({ timeout: 20000 }); const [letra, largura] = await q.evaluate(() => [getComputedStyle(document.documentElement).fontSize, document.documentElement.scrollWidth]); exigir(letra === '32px' && largura <= 320, `${c}: com letra em dobro (${letra}), a pagina tem ${largura}px`); await q.close(); } } finally { await g.close(); } }
  // Quem ja jogou: comeca no proximo desafio, ve o vencido, os dias seguidos e as cartas, inclusive as de recordes antigos.
  const v = await nav.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await v.addInitScript(d => { const l = localStorage; l['jogarena.ultimo'] = 'drift-na-serra'; l['defenda-o-fogo.recorde'] = '21'; l['drift-na-serra.desafio'] = `${d}:8123`; l['jogarena.album'] ??= JSON.stringify({ cartas: { onca: d, 'defenda-o-fogo-10': d - 9 /* aposentada: nao aparece na lista, e a peca Chama continua liberada */ }, dias: [d - 1, d], vencidos: 2, hoje: { dia: d, jogos: ['drift-na-serra'] }, meses: { [new Date(d * 86400000).toISOString().slice(0, 7).replace('-', '')]: 1 << new Date(d * 86400000).getUTCDate() - 1 } }); }, dia);
  await v.goto(base + '/'); await v.locator('.album .adesivo').waitFor({ timeout: 20000 }); exigir(await v.locator('.palco h2').textContent() === FOGO && await v.locator('.album .adesivo').count() === 1, 'o palco nao comeca no proximo desafio, ou falta o adesivo do vencido');
  await trocarPara(v, SERRA); await v.getByText('Você venceu: fez 8.123 pontos').waitFor({ timeout: 20000 });
  { const b = v.locator('.painel .desafiar'), caixa = await b.boundingBox(), texto = decodeURIComponent(await b.getAttribute('href')); exigir(await b.count() === 1 && caixa.height >= 48 && caixa.width > 250 && texto.startsWith('https://wa.me/?text=Fiz 8.123 pontos') && texto.endsWith(`#meta=8123&dia=${dia}`), `o convite de quem venceu esta errado: ${texto}`);
    for (const width of [1280, 1100, 1001, 800, 360]) { // os dois botoes de quem venceu nunca se cobrem
      await v.setViewportSize({ width, height: 740 }); const cobre = await v.evaluate(() => { const [a, c] = [...document.querySelectorAll('.painel .botao')].map(e => e.getBoundingClientRect()); return a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; });
      exigir(!cobre, `em ${width}px, um botao de quem venceu cobre o outro`); } }
  await v.getByText('Vença outro desafio e ganhe também a carta').waitFor(); exigir(await v.locator('.painel .jogar').getAttribute('href') === `/jogar/drift-na-serra/#dia=${dia}&direto=1` && await v.locator('.outras a', { hasText: 'Jogar sem desafio' }).getAttribute('href') === '/jogar/drift-na-serra/#direto=1', `o desafio ou a partida livre do ${SERRA} abre o endereco errado`);
  // O fim da pagina oferece outro jogo, facil e de outro tipo, e nao o do alto.
  exigir(await v.locator('.final a').getAttribute('href') === `/jogar/resgate-no-temporal/#dia=${dia}&direto=1` && await v.locator('.final a').textContent() === `Jogar ${TEMPORAL}`, 'o fim da pagina repete o jogo do alto ou nao abre um desafio');
  // O aviso as criancas acompanha o convite: para quem venceu e para quem so tentou. Sem carta para ganhar, o palco nao promete.
  { const palco = () => v.locator('.palco').textContent(), aviso = 'Peça a um responsável'; exigir((await palco()).includes(aviso), 'o convite de quem venceu perdeu o aviso as criancas');
    const antes = await v.evaluate(() => localStorage['jogarena.album']); await v.evaluate(d => { localStorage['defenda-o-fogo.desafio'] = `${d}:2`; dispatchEvent(new Event('jogarena:guardado')); }, dia); await trocarPara(v, FOGO); await v.locator('.outras a', { hasText: 'Desafiar no WhatsApp' }).waitFor({ timeout: 20000 }); exigir((await palco()).includes(aviso) && (await palco()).includes('Vale uma carta surpresa'), 'quem so tentou ve o convite sem o aviso as criancas');
    await v.evaluate(d => { const a = JSON.parse(localStorage['jogarena.album']); a.hoje = { dia: d, jogos: ['drift-na-serra', 'voo-na-costa'] }; localStorage['jogarena.album'] = JSON.stringify(a); dispatchEvent(new Event('jogarena:guardado')); }, dia); await v.waitForFunction(() => !document.querySelector('.palco').textContent.includes('carta surpresa'), null, { timeout: 5000 }).catch(() => { throw new Error('o palco promete carta a quem ja ganhou as duas do dia'); });
    await v.evaluate(a => { localStorage['jogarena.album'] = a; localStorage.removeItem('defenda-o-fogo.desafio'); dispatchEvent(new Event('jogarena:guardado')); }, antes); await trocarPara(v, SERRA); }
  exigir(await v.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a pagina de quem ja jogou passa da largura');
  const doMes = new Date(dia * 86400000).getUTCDate() === 2 ? 1 : 2, tamanho = new Date(Date.UTC(new Date(dia * 86400000).getUTCFullYear(), new Date(dia * 86400000).getUTCMonth() + 1, 0)).getUTCDate();
  await v.getByRole('link', { name: `Minhas cartas (${doMes} de ${tamanho})` }).tap(); await v.locator('.conquistas .carta.ganha', { hasText: 'Fogo que não apaga' }).waitFor({ timeout: 20000 });
  exigir(await v.locator('.dia-do-mes').count() === tamanho && await v.locator('.dia-do-mes.ganha').count() === doMes && await v.locator('.conquistas .carta.ganha').count() === 1 && await v.locator('.conquistas .carta').count() === 8 && await v.locator('.perto li').count() === 3 && !(await v.locator('.perto').textContent()).includes(LAGO) && await v.locator('.dia-do-mes.hoje.ganha').count() === 1, 'cartas erradas');
  // Cada dia fica embaixo do seu dia da semana, e o bicho ganho conta a curiosidade dele.
  { const certo = await v.evaluate(d => { const colunas = [...document.querySelectorAll('.calendario .semana span')].map(e => e.getBoundingClientRect().left), hoje = document.querySelector('.dia-do-mes.hoje').getBoundingClientRect().left; return Math.abs(colunas[(d + 4) % 7] - hoje) < 2; }, dia); exigir(certo, 'o dia de hoje caiu no dia da semana errado'); await v.locator('.dia-do-mes.hoje button').tap(); await v.locator('.sobre-o-bicho strong').waitFor(); }
  exigir(await v.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'o album do mes passa da largura'); await v.screenshot({ path: join(fotos, 'site-album-do-mes.png') });
  { const [n, total] = (await v.locator('.total strong').textContent()).split(' de ').map(Number); let ganhas = 0, todas = 0; const grupos = v.locator('#conquistas-de'); exigir((await grupos.boundingBox()).height >= 44, 'lista de conquistas pequena'); for (const g of await grupos.locator('option').evaluateAll(l => l.map(o => o.value))) { await grupos.selectOption(g); ganhas += await v.locator('.conquistas .carta.ganha').count(); todas += await v.locator('.conquistas .carta').count(); exigir(await v.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'as conquistas passam da largura'); } exigir(ganhas === n && todas === total && n === 2, `a conta das conquistas nao bate: ${ganhas}/${todas} e ${n}/${total}`); }
  // Em alto contraste, o filtro escolhido continua diferente dos outros.
  await v.goto(base + '/tempo/'); await v.emulateMedia({ forcedColors: 'active' }); exigir(await v.evaluate(() => { const cor = e => getComputedStyle(e).backgroundColor, g = document.querySelector('.limites'); return cor(g.querySelector('[aria-pressed=true]')) !== cor(g.querySelector('[aria-pressed=false]')); }), 'alto contraste: nao da para ver o filtro escolhido'); await v.emulateMedia({ forcedColors: null });
  // Avatar: peca liberada entra, peca presa explica como ganhar, e o topo mostra o resultado.
  await v.goto(base + '/progresso/'); exigir(await v.locator('.pecas').count() === 0, 'o editor do avatar ja vem aberto'); await v.getByRole('button', { name: 'Mudar avatar e apelido' }).tap(); await v.locator('.pecas button', { hasText: 'Onça-pintada' }).tap(); await v.locator('.partes button', { hasText: 'Enfeite' }).tap(); await v.locator('.pecas button:has(span:text-is("Coroa"))').tap(); await v.getByText('Para ganhar: junte 20 bichos').waitFor({ timeout: 20000 });
  exigir(await v.evaluate(() => { const r = document.querySelector('.provando').getBoundingClientRect(); return localStorage['jogarena.avatar'] === 'onca.uva.nada.papel' && r.bottom <= innerHeight && r.top >= 0; }), 'provar uma peca presa trocou o avatar ou abriu fora da tela'); await v.locator('.provando').screenshot({ path: join(fotos, 'site-provando.png') });
  await v.locator('.pecas button', { hasText: 'Chama' }).tap(); exigir(await v.locator('.provando').count() === 0, 'a prova continuou aberta');
    const salvar = v.locator('.apelido button[type=submit]'), nomeSalvo = () => v.evaluate(() => localStorage['jogarena.nome'] ?? '');
    await v.getByLabel('Seu apelido').fill('Kar4lho Feliz'); await salvar.tap(); exigir(!(await nomeSalvo()) && await v.getByText('Este apelido não pode ser usado').count() === 1, 'o perfil guardou um apelido ofensivo');
    { const cor = await v.locator('#apelido-recado').evaluate(e => getComputedStyle(e).color.match(/\d+/g).map(Number)); exigir(cor[0] > cor[1] + 60 && cor[0] > cor[2] + 60 && await v.getByLabel('Seu apelido').getAttribute('aria-invalid') === 'true' && await v.locator('#apelido-recado svg').count() === 1, `o aviso do apelido nao esta em vermelho: ${cor}`); }
    await v.getByRole('button', { name: 'Sortear', exact: true }).tap(); { const s = await v.getByLabel('Seu apelido').inputValue(); exigir(/ \d\d$/.test(s) && !(await nomeSalvo()), 'sortear salvou sozinho'); await salvar.tap(); exigir(await nomeSalvo() === s, 'o apelido sorteado nao foi salvo'); }
    // Trocar de novo na hora espera um minuto, mesmo depois de recarregar; passado o tempo, salva.
    const sorteado = await nomeSalvo(); await v.getByLabel('Seu apelido').fill('Tatu Bom'); await salvar.tap({ force: true }); exigir(await nomeSalvo() === sorteado && /^Salvar em \d+ s$/.test(await salvar.textContent()) && await v.getByText('Você acabou de trocar de apelido').count() === 1, 'a segunda troca seguida nao esperou');
    await v.goto(base + '/progresso/#avatar'); await v.reload(); await v.getByLabel('Seu apelido').fill('Tatu Bom'); await v.locator('.apelido button', { hasText: 'Salvar em' }).waitFor({ timeout: 20000 }); await v.evaluate(() => localStorage.removeItem('jogarena.espera')); await v.reload();
    await v.getByLabel('Seu apelido').fill('Tatu Bom'); await salvar.tap(); exigir(await v.evaluate(() => localStorage['jogarena.avatar'] === 'onca.uva.chama.papel' && localStorage['jogarena.nome'] === 'Tatu Bom') && await v.locator('.eu .avatar').count() === 1, 'o avatar nao ficou nomeSalvo');
  exigir(await v.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.partes button,.pecas button')].every(b => b.getBoundingClientRect().height >= 44)), 'o editor do avatar passa da largura ou tem botao pequeno'); await v.locator('.perfil').screenshot({ path: join(fotos, 'site-avatar.png') }); await v.close();
  // Arquivo do site que nao chega: a faixa avisa e tenta de novo. Com tudo certo, ela nao aparece.
  for (const tipo of ['script', 'stylesheet']) {
    const f = await nav.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
    await f.route('**/assets/**', r => (r.request().resourceType() === tipo ? r.abort() : r.continue())); await f.goto(base + '/');
    await f.locator('#faltou').waitFor({ timeout: 20000 }); await f.waitForTimeout(300); await f.screenshot({ path: join(fotos, `site-faltou-${tipo}.png`) });
    exigir(await f.evaluate(() => { const c = document.querySelector('#faltou button').getBoundingClientRect(); return c.height >= 44 && c.right <= innerWidth && c.bottom <= innerHeight; }), 'o botao da faixa nao cabe na tela');
    await f.unroute('**/assets/**'); await f.tap('#faltou button'); await f.getByText('chegue à onda').first().waitFor({ timeout: 20000 });
    exigir(await f.locator('#faltou').count() === 0, 'a faixa continuou depois de recarregar'); await f.close();
  }
  console.log('ok  site avisa quando um arquivo nao chega');
  // Convite: mostra a onda a bater. Valor estranho no endereco e ignorado.
  for (const [resto, texto] of [[`semente=${dia}&meta=12`, 'ganha uma carta surpresa'], ['semente=77&meta=12', 'Passe da onda 12'], ['semente=77&meta=%3Cb%3E', 'Construa torres'], ['meta=12', 'Construa torres']]) {
    await p.goto('about:blank'); await p.goto(`${base}/jogar/defenda-o-fogo/#${resto}`);
    await p.locator('#tela-texto', { hasText: texto }).waitFor({ timeout: 40000 });
  }
  exigir(!erros.length, `erros: ${erros.join(' | ')}`);
  console.log(`ok  site: ${paginas.length} paginas e ${links.size} links`);
} catch (e) { console.error('FALHOU:', e.message); process.exitCode = 1; }
finally { await nav?.close(); servidor.kill(); semBanco.kill(); }
