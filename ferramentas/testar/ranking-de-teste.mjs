// Entra no ranking pela tela de resultado do Drift na Serra, do Drift no Lago ou do Resgate no Temporal. O servidor de mentira fica em jogo-de-teste.mjs.
import { join } from 'node:path';
import { REGRAS } from '../../jogos/cadastro.ts';

const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
export async function entrarNoRanking(p, jogo, pontos, envios, fotos) {
  await p.locator('#ranking').waitFor({ timeout: 5000 }).catch(() => { throw new Error('o resultado nao ofereceu o ranking'); });
  exigir(await p.isVisible('#desafiar') && await p.isVisible('#desafiar + .cuidado'), 'no desafio do dia, falta o convite do WhatsApp ou o aviso dele');
  const nome = p.locator('#rk-nome'), antes = await nome.inputValue(); exigir(antes, 'o ranking veio sem nome sugerido');
  await p.locator('#rk-trocar').click(); exigir(await nome.inputValue() !== antes, 'o nome sugerido nao trocou');
  // Letras que sao atalhos dos jogos precisam cair no campo, e so nele.
  await nome.fill(''); await nome.pressSequentially('Rapaz Mimado'); exigir(await nome.inputValue() === 'Rapaz Mimado', 'o campo do nome perdeu letras');
  const ruim = await p.evaluate(() => [...document.querySelectorAll('#rk-escolha button, #rk-escolha input')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.left < 0 || r.right > innerWidth; }).map(e => e.id)); exigir(!ruim.length, 'ranking pequeno ou fora da tela: ' + ruim);
  exigir(await p.evaluate(() => { const d = document.querySelector(':is(#fim, #tela):not([hidden]) > div'); return innerWidth < 1000 || innerHeight < 600 || d.scrollHeight <= d.clientHeight + 1; }), 'o resultado com o ranking nao cabe na tela do computador');
  await p.screenshot({ path: join(fotos, `${jogo}-ranking.png`) });
  exigir(!envios.some(e => e.rota === 'pontos'), 'enviou pontos sem a pessoa tocar em entrar');
  await p.locator('#rk-entrar').click(); await p.getByText('Você está em 2º lugar').waitFor({ timeout: 5000 });
  const e = envios.find(e => e.rota === 'pontos')?.corpo, c = envios.find(e => e.rota === 'partidas')?.corpo;
  exigir(c?.jogo === jogo && e?.pontos === pontos && e.apelido === 'Rapaz Mimado' && /^[0-9a-f]{32}$/.test(e.jogador), `envio errado: ${JSON.stringify([c, e])}, esperava ${pontos}`);
  exigir(await p.isHidden('#rk-escolha') && await p.getAttribute('#rk-ver', 'href') === `/jogos/${jogo}/#ranking` && await p.evaluate(() => localStorage.getItem('jogarena.nome')) === 'Rapaz Mimado', 'depois de entrar, a tela ficou errada');
  // O convite novo diz o lugar, leva ao mesmo desafio e toma o lugar do antigo.
  const c2 = decodeURIComponent(await p.getAttribute('#rk-chamar', 'href')), caixa = await p.locator('#rk-chamar').boundingBox();
  exigir(c2.startsWith('https://wa.me/?text=Estou em 2º lugar hoje no ranking do ') && c2.endsWith(`/jogar/${jogo}/#meta=${pontos}&dia=${c.semente}`) && !c2.includes('Rapaz'), 'convite do ranking errado: ' + c2);
  exigir(caixa.height >= 44 && await p.isHidden('#desafiar') && await p.evaluate(() => document.activeElement.id) === 'rk-chamar', 'o botao de chamar amigos ficou errado');
  exigir(await p.evaluate(() => { const d = document.querySelector(':is(#fim, #tela):not([hidden]) > div'); return innerWidth < 1000 || innerHeight < 600 || d.scrollHeight <= d.clientHeight + 1; }), 'depois de entrar no ranking, o resultado nao cabe na tela');
  await p.locator('#rk-chamar').scrollIntoViewIfNeeded(); await p.screenshot({ path: join(fotos, `${jogo}-chamar.png`) });
}
