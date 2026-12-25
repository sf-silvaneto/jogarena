// Entra no ranking pela tela de resultado do Poeira, do Cerejeira Drift ou do Mar Bravo. O servidor de mentira fica em poeira-local.mjs.
import { join } from 'node:path';

const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
export async function entrarNoRanking(p, jogo, pontos, envios, fotos) {
  await p.locator('#ranking').waitFor({ timeout: 5000 }).catch(() => { throw new Error('o resultado nao ofereceu o ranking'); });
  const nome = p.locator('#rk-nome'), antes = await nome.inputValue(); exigir(antes, 'o ranking veio sem nome sugerido');
  await p.locator('#rk-trocar').click(); exigir(await nome.inputValue() !== antes, 'o nome sugerido nao trocou');
  // Letras que sao atalhos dos jogos precisam cair no campo, e so nele.
  await nome.fill(''); await nome.pressSequentially('Rapaz Mimado'); exigir(await nome.inputValue() === 'Rapaz Mimado', 'o campo do nome perdeu letras');
  const ruim = await p.evaluate(() => [...document.querySelectorAll('#rk-escolha button, #rk-escolha input')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.left < 0 || r.right > innerWidth; }).map(e => e.id)); exigir(!ruim.length, 'ranking pequeno ou fora da tela: ' + ruim);
  await p.screenshot({ path: join(fotos, `${jogo}-ranking.png`) });
  exigir(!envios.some(e => e.rota === 'pontos'), 'enviou pontos sem a pessoa tocar em entrar');
  await p.locator('#rk-entrar').click(); await p.getByText('Você está em 2º lugar').waitFor({ timeout: 5000 });
  const e = envios.find(e => e.rota === 'pontos')?.corpo, c = envios.find(e => e.rota === 'partidas')?.corpo;
  exigir(c?.jogo === jogo && e?.pontos === pontos && e.apelido === 'Rapaz Mimado' && /^[0-9a-f]{32}$/.test(e.jogador), `envio errado: ${JSON.stringify([c, e])}, esperava ${pontos}`);
  exigir(await p.isHidden('#rk-escolha') && await p.getAttribute('#rk-ver', 'href') === `/jogos/${jogo}/#ranking` && await p.evaluate(() => localStorage.getItem('jogarena.nome')) === 'Rapaz Mimado', 'depois de entrar, a tela ficou errada');
}
