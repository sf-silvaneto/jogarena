// Monta o portal (React + TypeScript, em site/) dentro de public/.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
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
const comum = { root: join(raiz, 'site'), configFile: false, plugins: [cores], publicDir: false, logLevel: 'warn' };
const target = 'safari14'; // iPhone mais antigo que o portal atende

rmSync(join(publico, 'assets'), { recursive: true, force: true }); // so arquivos gerados aqui
const cliente = await build({ ...comum, build: { outDir: publico, emptyOutDir: false, target, rollupOptions: { input: join(raiz, 'site', 'src', 'cliente.tsx') } } });
await build({ ...comum, build: { ssr: join(raiz, 'site', 'src', 'gerar.tsx'), outDir: temp, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'gerar.mjs' } } } });

const entrada = cliente.output.find(a => a.type === 'chunk' && a.isEntry), js = entrada.fileName;
// So o estilo do site: o do painel do dono baixa com ele.
const css = [...entrada.viteMetadata.importedCss];
const fontes = cliente.output.filter(a => a.fileName.endsWith('.woff2')).map(a => a.fileName);
const { gerar } = await import(pathToFileURL(join(temp, 'gerar.mjs')).href);
const arquivos = gerar(js, css, fontes);
for (const { arquivo, conteudo } of arquivos) {
  const destino = join(publico, arquivo);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, conteudo);
}
console.log(`site: ${arquivos.map(a => a.arquivo).join(', ')}`);
