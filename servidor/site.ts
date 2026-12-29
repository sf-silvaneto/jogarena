// O que qualquer página do site pergunta: como o site está hoje, que presentes chegaram e como denunciar um apelido.
import { lerAjustes, SEM_AJUSTES, type RespostaSite } from './ajustes.ts';
import { contagemCheia, gastar, somar } from './contagem.ts';
import { atender, cabe, codigoValido, Falha, lerCorpo, limitar, responder, resumo } from './ranking.ts';

/** GET /api/site. O navegador pode repetir a resposta por um minuto. */
export const verSite = atender(SEM_AJUSTES, async (_, banco) => {
  const { agenda, ...site } = await lerAjustes(banco), r = responder({ ...site, ligado: true } satisfies RespostaSite);
  r.headers.set('cache-control', 'public, max-age=60');
  return r;
});

export interface Presente { carta: string; recado: string }
/** "ate" é a hora do último desta lista: o aparelho guarda e só pergunta pelos seguintes. */
export interface RespostaPresentes { ligado: boolean; presentes: Presente[]; ate?: number }
export const DIAS_DE_PRESENTE = 30;
/** GET /api/presentes?desde=<hora do último visto>. Os de todos e os da pessoa, que prova quem é com o código do aparelho. */
export const verPresentes = atender({ ligado: false, presentes: [] } satisfies RespostaPresentes, async ({ request }, banco) => {
  const codigo = request.headers.get('x-jogador'), quem = codigoValido(codigo) ? await resumo(`jogarena|${codigo}`) : '', desde = Number(new URL(request.url).searchParams.get('desde')) || 0;
  const agora = Date.now(), { results } = await banco.prepare("SELECT id, quando, carta, recado FROM presentes WHERE quando > ? AND quando <= ? AND (jogador = '' OR jogador = ?) ORDER BY quando LIMIT 100")
    .bind(Math.max(desde, agora - DIAS_DE_PRESENTE * 86_400_000), agora, quem).all<Presente & { id: string; quando: number }>();
  // Quantos aparelhos receberam cada um, para o painel. Só a soma, e só dos mais novos: cada um gasta uma gravação.
  const contados = results.slice(-10);
  if (contados.length && !(await contagemCheia(banco, agora)) && await cabe(banco, request, 'presentes', agora)) await banco.batch([...contados.map(p => somar(banco, 'presente', 0, p.id)), gastar(banco, agora, contados.length + 1)]);
  return responder({ ligado: true, presentes: results.map(({ carta, recado }) => ({ carta, recado })), ate: results.at(-1)?.quando ?? 0 } satisfies RespostaPresentes);
});

export const MOTIVOS = ['ofensa', 'dados', 'pontos'] as const;
export type Motivo = (typeof MOTIVOS)[number];
/** Denúncia sem e-mail: só o apelido e um motivo da lista. Não guardamos quem denunciou, e não há onde escrever, para ninguém contar dados de outra pessoa. */
export const denunciar = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), { apelido, motivo } = await lerCorpo(request);
  if (typeof apelido !== 'string' || !MOTIVOS.some(m => m === motivo)) throw new Falha(400, 'dados', 'Escolha o apelido e o motivo.');
  const p = await banco.prepare('SELECT jogador, apelido FROM perfis WHERE apelido = ? AND removida = 0').bind(apelido).first<{ jogador: string; apelido: string }>();
  if (!p) throw new Falha(404, 'apelido', 'Este apelido não está mais no ranking.');
  await limitar(banco, request, 'denuncias', agora);
  // A mesma conexão conta uma vez por dia para cada apelido e motivo; a resposta é a mesma.
  if (await cabe(banco, request, 'denunciaIgual', agora, `${p.jogador}|${motivo as string}`))
    await banco.prepare('INSERT INTO denuncias (jogador, motivo, apelido, vezes, desde) VALUES (?, ?, ?, 1, ?) ON CONFLICT (jogador, motivo) DO UPDATE SET vezes = vezes + 1, apelido = excluded.apelido').bind(p.jogador, motivo as string, p.apelido, agora).run();
  return responder({ ligado: true }, 201);
}, { chave: 'RANKING' });
