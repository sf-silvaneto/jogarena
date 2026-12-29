// O molde de jogo novo (npm run novo-jogo) continua bom: cria um jogo em uma copia do projeto, confere os tipos, monta, joga e apaga.
// Assim, quem muda uma peca comum descobre aqui se o proximo jogo ja nasceria quebrado.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), copia = mkdtempSync(join(tmpdir(), 'jogarena-molde-')), ID = 'jogo-novo-2', NOME = 'Jogo Novo: 2!';
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const rodar = (args, env = {}) => new Promise(ok => { let t = ''; const p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', ...args], { cwd: copia, env: { ...process.env, ...env } }); for (const s of [p.stdout, p.stderr]) s.on('data', d => { t += d; }); p.on('exit', c => ok({ certo: c === 0, t })); });
const precisa = async (onde, args, env) => { const r = await rodar(args, env); exigir(r.certo, `${onde}:\n${r.t.trim()}`); return r.t; };
const TSC = 'node_modules/typescript/bin/tsc', JOGO = join(copia, 'public/jogar', ID, 'index.html'), ler = f => readFileSync(join(copia, f), 'utf8');
try {
  const fora = /[\\/](teste|assets|fotos|codigo|so-neste-computador|node_modules)([\\/]|$)/;
  for (const f of ['ferramentas', 'jogos', 'site', 'servidor', 'docs/guias', 'docs/jogos', 'docs/contexto.md', 'README.md', 'package.json', 'public/_redirects', 'public/img/logo.svg']) cpSync(join(raiz, f), join(copia, f), { recursive: true, filter: o => !fora.test(o.slice(raiz.length)) });
  symlinkSync(join(raiz, 'node_modules'), join(copia, 'node_modules'), 'junction');

  for (const [args, quer] of [[[], 'Use:'], [['Jogo Novo', 'x'], 'nao serve de id'], [['comum', 'Comum'], 'outro uso'], [['poeira', 'Poeira'], 'outro uso'], [['drift-na-serra', 'Outro'], 'ja existe'], [['jogo-x', "Nome'${1}"], 'O nome pode ter'], [['falta', 'nada'], 'Nao achei']]) {
    const r = await rodar(['ferramentas/novo-jogo.mjs', ...args]); exigir(!r.certo && r.t.includes(quer), `aceitou ${JSON.stringify(args)}: ${r.t}`);
  }
  exigir(!existsSync(join(copia, 'jogos/jogo-x')), 'criou pasta mesmo recusando');
  await precisa('criar', ['ferramentas/novo-jogo.mjs', ID, NOME]);
  const repetiu = await rodar(['ferramentas/novo-jogo.mjs', ID, NOME]); exigir(!repetiu.certo && repetiu.t.includes('ja existe'), 'passou por cima de um jogo que ja existia');
  exigir(ler(`docs/jogos/${ID}.md`).startsWith(`# ${NOME}`) && !/<id>|Copie este/.test(ler(`docs/jogos/${ID}.md`)), 'a ficha nasceu errada');
  for (const f of [`jogos/${ID}/src/jogo.ts`, `jogos/${ID}/rascunho.ts`, `jogos/${ID}/index.html`, `jogos/${ID}/Pagina.tsx`, `ferramentas/testar/testar-${ID}.mjs`, `ferramentas/imagens/fotos-${ID}.mjs`]) exigir(!/molde/i.test(ler(f)), `${f} ainda fala do molde`);
  const falta = await precisa('falta', ['ferramentas/novo-jogo.mjs', 'falta', ID]);
  for (const f of ['jogos/cadastro.ts', 'jogos/tutoriais.json', 'package.json', 'Pagina.tsx', `${ID}-arte.webp`]) exigir(falta.includes(f), `"falta" nao citou ${f}`);
  exigir(/sem resposta na ficha: Imagem, Comandos, Resposta, Fluidez\./.test(falta), '"falta" nao cobrou as melhorias sem peso');
  exigir(!falta.includes(`testar-${ID}.mjs\n`), '"falta" cobrou um arquivo que ja existe');

  // A pagina do site compila no lugar em que vai ficar.
  cpSync(join(copia, `jogos/${ID}/Pagina.tsx`), join(copia, 'site/src/paginas/JogoNovo2.tsx'));
  await Promise.all([precisa('montar', ['ferramentas/montar/construir-rascunhos.mjs']).then(() => precisa('montar para teste', ['ferramentas/montar/construir-rascunhos.mjs', '--dev'])), precisa('pagina do site', [TSC, '-p', 'site'])]);
  const html = readFileSync(JOGO, 'utf8'); exigir(html.includes(`<h1 id="titulo">${NOME}</h1>`) && html.includes('id="tt-ok"') && !html.includes('<!--PAUSA-->'), 'o jogo montado nao tem as telas comuns');
  // Na publicacao do site principal, jogo em construcao fica de fora.
  rmSync(join(copia, 'public/jogar', ID), { recursive: true }); await precisa('montar na main', ['ferramentas/montar/construir-rascunhos.mjs'], { CF_PAGES_BRANCH: 'main' }); exigir(!existsSync(JOGO), 'jogo em construcao iria para o site principal');
  console.log('ok  molde: cria, confere os tipos, monta e fica fora do site principal');
  process.stdout.write(await precisa('partida', [`ferramentas/testar/testar-${ID}.mjs`]));

  // Cadastrado de verdade, o rascunho deixa de valer.
  writeFileSync(join(copia, 'jogos/cadastro.ts'), ler('jogos/cadastro.ts').replace('} satisfies Record<string, Regra>', `  '${ID}': { ...{} as Regra, nome: '${NOME}' },\n} satisfies Record<string, Regra>`));
  const [{ RASCUNHOS }] = await Promise.all([rodar(['-e', "import('./ferramentas/rascunhos.mjs').then(r => console.log(JSON.stringify(r.RASCUNHOS)))"]).then(r => ({ RASCUNHOS: JSON.parse(r.t.trim().split('\n').at(-1)) }))]); exigir(!RASCUNHOS.includes(ID), 'jogo cadastrado ainda conta como rascunho');
} catch (e) { console.error('FALHOU: molde: ' + e.message); process.exitCode = 1; }
finally {
  // O atalho para node_modules sai antes, sozinho: apagar a copia nunca pode chegar na pasta de verdade.
  try { unlinkSync(join(copia, 'node_modules')); } catch { /* nao chegou a existir */ }
  if (!existsSync(join(copia, 'node_modules'))) rmSync(copia, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
