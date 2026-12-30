// Monta o portal (React + TypeScript, em site/) dentro de public/.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import { IDS, MONTAGEM } from '../../jogos/cadastro.ts';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const publico = join(raiz, 'public'), temp = join(raiz, 'node_modules', '.jogarena');
// O portal nao aceita estilo dentro da pagina (public/_headers): a cor de cada jogo entra no arquivo de estilo.
const cores = { name: 'cores-dos-jogos', enforce: 'pre', transform(css, id) {
  if (!id.split('?')[0].endsWith('/site.css')) return;
  if (css.split('/*CORES-DOS-JOGOS').length !== 2) throw new Error('site.css: falta a marca CORES-DOS-JOGOS');
  return css.replace(/\/\*CORES-DOS-JOGOS[^*]*\*\//, () => IDS.map(j => `[data-jogo=${j}]{--cor:${MONTAGEM[j].cor}}`).join('\n'));
} };
// Uma entrada por tela de site/src/paginas/: cada pagina baixa a base comum e so o proprio codigo.
const src = join(raiz, 'site', 'src').replaceAll('\\', '/'), telas = readdirSync(join(raiz, 'site', 'src', 'paginas')).filter(f => f.endsWith('.tsx')).map(f => f.slice(0, -4));
const entradas = { name: 'entrada-de-cada-tela', resolveId: id => (id.startsWith('tela:') ? `\0${id}` : null), load(id) {
  if (!id.startsWith('\0tela:')) return null;
  const tela = id.slice(6);
  return `import { abrir } from '${src}/cliente.tsx'; import { ${tela} } from '${src}/paginas/${tela}.tsx'; abrir(${tela});`;
} };
// O navegador guarda /img/ por um dia. A marca de cada jogo sai dos arquivos das fotos dele e vai no endereco (foto, em site/src/jogos.ts): trocou uma foto, todos veem a nova na hora.
const imagens = readdirSync(join(publico, 'img')).filter(f => f.endsWith('.webp')).sort(), donoDaFoto = f => IDS.find(id => f.startsWith(`${id}-`)) ?? 'outras';
const marca = dono => { const h = createHash('sha256'); for (const f of imagens) if (donoDaFoto(f) === dono) h.update(f).update(readFileSync(join(publico, 'img', f))); return h.digest('hex').slice(0, 8); };
const define = { __MARCAS_DAS_FOTOS__: JSON.stringify(Object.fromEntries([...IDS, 'outras'].map(d => [d, marca(d)]))) };
const comum = { define, root: join(raiz, 'site'), configFile: false, plugins: [cores], publicDir: false, logLevel: 'warn' };
const target = 'safari14'; // iPhone mais antigo que o portal atende

rmSync(join(publico, 'assets'), { recursive: true, force: true }); // so arquivos gerados aqui
const cliente = await build({ ...comum, plugins: [cores, entradas], build: { outDir: publico, emptyOutDir: false, target, rollupOptions: { input: Object.fromEntries(telas.map(t => [`cliente-${t}`, `tela:${t}`])) } } });
await build({ ...comum, build: { ssr: join(raiz, 'site', 'src', 'gerar.tsx'), outDir: temp, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'gerar.mjs' } } } });

const fontes = cliente.output.filter(a => a.fileName.endsWith('.woff2')).map(a => a.fileName);
const { gerar } = await import(pathToFileURL(join(temp, 'gerar.mjs')).href);
// O que cada tela usa, direto ou por outro arquivo. O que so baixa quando precisa (controle, painel do dono) fica fora, com o estilo dele.
const pedacos = new Map(cliente.output.filter(a => a.type === 'chunk').map(a => [a.fileName, a]));
const partes = tela => {
  const js = [...pedacos.values()].find(a => a.isEntry && a.name === `cliente-${tela}`)?.fileName;
  if (!js) throw new Error(`construir-site: falta o arquivo de entrada da tela ${tela}`);
  const vistos = new Set([js]);
  for (const f of vistos) for (const i of pedacos.get(f).imports) if (pedacos.has(i)) vistos.add(i);
  const css = [...new Set([...vistos].flatMap(f => [...(pedacos.get(f).viteMetadata?.importedCss ?? [])]))];
  if (!css.length) throw new Error(`construir-site: a tela ${tela} ficou sem estilo`);
  return { js, junto: [...vistos].filter(f => f !== js), css };
};
const arquivos = gerar(partes, fontes);
for (const { arquivo, conteudo } of arquivos) {
  const destino = join(publico, arquivo);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, conteudo);
}
console.log(`site: ${arquivos.map(a => a.arquivo).join(', ')}`);
