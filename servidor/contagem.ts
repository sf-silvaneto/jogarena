// Quantas vezes, e nunca quem: páginas abertas, de onde vieram, tipo de aparelho e erros. Só somas por hora ou por dia.
// O aparelho diz se é a primeira visita dele no dia, por uma data guardada nele; nada que o identifique chega aqui. Quem lê estes números é servidor/numeros.ts.
import { IDS } from '../jogos/cadastro.ts';
import type { Banco, Consulta } from './banco.ts';
import { atender, cabe, diaDeHoje, Falha, lerCorpo, responder } from './ranking.ts';

/** Horas desde 1970 no relógio de Brasília; dividido por 24, é o dia de diaDeHoje. */
export const horaDeHoje = (agora: number) => Math.floor((agora - 3 * 3_600_000) / 3_600_000);
/**
 * Em "contagens", "quando" é a hora no tipo "hora" (itens "paginas", "visitas", "pessoas", "partidas" e "gravacoes") e o dia nos outros:
 * "pagina", "aparelho" e "origem" (visitas); "comecou", "terminou", "venceu" e "segundos" (por jogo). Em "presente", é zero, e o item é o presente.
 */
export type Tipo = 'hora' | 'pagina' | 'aparelho' | 'origem' | 'comecou' | 'terminou' | 'venceu' | 'segundos' | 'presente';
export const somar = (banco: Banco, tipo: Tipo, quando: number, item: string, vezes = 1): Consulta =>
  banco.prepare('INSERT INTO contagens (tipo, quando, item, vezes) VALUES (?, ?, ?, ?) ON CONFLICT (tipo, quando, item) DO UPDATE SET vezes = vezes + excluded.vezes').bind(tipo, quando, item, vezes);

export const ORIGENS = ['direto', 'busca', 'whatsapp', 'convite', 'redes', 'outro'] as const;
export type Origem = (typeof ORIGENS)[number];
const PAGINAS = new Set(['/', '/cartas/', '/ranking/', '/progresso/', '/tempo/', '/sobre/', '/contato/', '/denuncias/', '/privacidade/', '/termos/', ...IDS.flatMap(j => [`/jogos/${j}/`, `/jogar/${j}/`])]);
/** Endereço que não existe vira um item só: assim ninguém enche o banco inventando páginas. */
const conhecida = (p: unknown) => { const c = typeof p === 'string' ? p.replace(/index\.html$/, '').replace(/([^/])$/, '$1/') : ''; return PAGINAS.has(c) ? c : 'outra'; };

/** Só três palavras de uma lista curta, tiradas do que o navegador já manda em todo pedido. O texto original não é guardado. */
export function aparelhoDe(request: Request): { tipo: 'celular' | 'tablet' | 'computador'; sistema: string; navegador: string } {
  const u = request.headers.get('user-agent') ?? '', achar = (l: [RegExp, string][]) => l.find(([r]) => r.test(u))?.[1] ?? 'Outro';
  const sistema = achar([[/iPhone|iPad|iPod/, 'iOS'], [/Android/, 'Android'], [/CrOS/, 'ChromeOS'], [/Windows/, 'Windows'], [/Mac OS X/, 'macOS'], [/Linux/, 'Linux']]);
  const navegador = achar([[/SamsungBrowser/, 'Samsung'], [/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
  return { tipo: /iPad|Tablet/.test(u) || (sistema === 'Android' && !/Mobile/.test(u)) ? 'tablet' : /Mobi|iPhone|iPod/.test(u) ? 'celular' : 'computador', sistema, navegador };
}

/**
 * O banco gratuito aceita 100 mil gravações por dia, e o ranking e as contas usam o mesmo. A contagem inteira para ao chegar aqui, e o painel avisa.
 * O dia da Cloudflare vira à meia-noite de Londres, 21h de Brasília.
 */
export const TETO_DE_GRAVACOES = 40_000;
/** Quantas linhas do banco cada soma custou, com a do limite por conexão. "gravacoes" é o gasto do que não tem item próprio em "hora": fins de partida, erros e presentes. */
const CUSTO = "CASE item WHEN 'paginas' THEN 3 WHEN 'visitas' THEN 3 WHEN 'partidas' THEN 8 ELSE 1 END";
export const gastar = (banco: Banco, agora: number, linhas: number) => somar(banco, 'hora', horaDeHoje(agora), 'gravacoes', linhas + 1);
const cheios = new WeakMap<Banco, { ate: number; cheio: boolean }>();
export async function contagemCheia(banco: Banco, agora: number): Promise<boolean> {
  const antes = cheios.get(banco);
  if (antes && antes.ate > agora && antes.ate <= agora + 60_000) return antes.cheio;
  const de = Math.floor(agora / 86_400_000) * 24 - 3, r = await banco.prepare(`SELECT SUM(vezes * ${CUSTO}) AS n FROM contagens WHERE tipo = 'hora' AND quando BETWEEN ? AND ?`).bind(de, de + 23).first<{ n: number | null }>();
  const cheio = (r?.n ?? 0) >= TETO_DE_GRAVACOES;
  cheios.set(banco, { ate: agora + 60_000, cheio });
  return cheio;
}

/** POST /api/visitas { pagina, origem?, nova? }. "origem" só vem quando a pessoa chega de fora; "nova", na primeira página do dia naquele aparelho. */
export const contarVisita = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), { pagina, origem, nova } = await lerCorpo(request), hora = horaDeHoje(agora), dia = diaDeHoje(agora);
  if (await contagemCheia(banco, agora) || !(await cabe(banco, request, 'visitas', agora))) return responder({ ligado: true });
  const de = ORIGENS.find(o => o === origem), somas = [somar(banco, 'hora', hora, 'paginas'), somar(banco, 'pagina', dia, conhecida(pagina))];
  if (de) somas.push(somar(banco, 'hora', hora, 'visitas'), somar(banco, 'origem', dia, de), somar(banco, 'aparelho', dia, aparelhoDe(request).tipo));
  if (nova === true) somas.push(somar(banco, 'hora', hora, 'pessoas'));
  await banco.batch(somas);
  return responder({ ligado: true }, 201);
});

export const TIPOS_DE_ERRO = ['parou', 'video', 'abrir', 'demora', 'pagina', 'solto'] as const;
const ERROS_POR_DIA = 300;
export type TipoDeErro = (typeof TIPOS_DE_ERRO)[number];
/** POST /api/erros { pagina, tipo, detalhe }. O detalhe é só o nome do erro e o lugar no nosso código; frase nenhuma é aceita. */
export const contarErro = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), { pagina, tipo, detalhe } = await lerCorpo(request);
  if (!TIPOS_DE_ERRO.some(t => t === tipo)) throw new Falha(400, 'dados', 'Erro em formato errado.');
  if (await contagemCheia(banco, agora) || !(await cabe(banco, request, 'erros', agora))) return responder({ ligado: true });
  const a = aparelhoDe(request), onde = typeof detalhe === 'string' && /^[\w.$:-]{1,40}(?: [\w./:-]{1,80})?$/.test(detalhe) ? detalhe : '';
  // Erros inventados não podem encher a lista: passou de tantos diferentes no dia, só entram os que já estão nela.
  await banco.batch([gastar(banco, agora, 2), banco.prepare(`INSERT INTO erros (dia, pagina, tipo, detalhe, aparelho, vezes, ultima) SELECT ?1, ?2, ?3, ?4, ?5, 1, ?6
    WHERE (SELECT COUNT(*) FROM erros WHERE dia = ?1) < ${ERROS_POR_DIA} OR EXISTS (SELECT 1 FROM erros WHERE dia = ?1 AND pagina = ?2 AND tipo = ?3 AND detalhe = ?4 AND aparelho = ?5) ON CONFLICT (dia, pagina, tipo, detalhe, aparelho) DO UPDATE SET vezes = vezes + 1, ultima = excluded.ultima`)
    .bind(diaDeHoje(agora), conhecida(pagina), tipo as string, onde, `${a.sistema} com ${a.navegador}`, agora)]);
  return responder({ ligado: true }, 201);
});
