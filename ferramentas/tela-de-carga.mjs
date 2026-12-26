// A tela de carregamento dos quatro jogos: a arte, o nome, a barra e uma dica, no mesmo desenho dos menus (jogos/telas.css).
// Vai dentro da pagina, com o proprio estilo, para aparecer antes do programa do jogo. As imagens sao jogos/<id>/carga.webp e carga-celular.webp.
// As dicas repetem o que jogos/tutoriais.json ensina: mudou a regra la, confira aqui.
const JOGOS = {
  brasa: { nome: 'Defenda o Fogo', cor: '#0a0c14', dicas: ['O Canhão pega grupos, mas não acerta quem voa. Os Arqueiros acertam.', 'Chamar a próxima onda antes da hora dá um bônus de ouro.', 'Cada torre sobe até o nível três.', 'Vender uma torre devolve 60% do que você gastou nela.'] },
  poeira: { nome: 'Drift na Serra', cor: '#2b0f3a', dicas: ['Quanto mais o carro anda de lado, mais pontos você faz.', 'Emende as curvas: os pontos chegam a valer o triplo.', 'Vire para o outro lado no meio da derrapagem, para o carro não rodar.', 'A sequência acaba se você bater ou ficar 2 segundos sem derrapar.'] },
  cerejeira: { nome: 'Drift no Lago', cor: '#0d2127', dicas: ['Solte o acelerador antes das curvas fechadas.', 'O relógio só começa quando o carro anda.', 'Trocar de lado sem parar de derrapar vale até o triplo.', 'Vire para o outro lado no meio da derrapagem, para o carro não rodar.'] },
  'mar-bravo': { nome: 'Resgate no Temporal', cor: '#06263d', dicas: ['Passe perto do bote: as pessoas sobem sozinhas.', 'O resgate só conta quando todos chegam ao farol.', 'Levar mais gente de uma vez dá segundos extras.', 'Placa com borda branca: corra, porque outro barco vai buscar.'] },
};

const ESTILO = `.carga{position:fixed;inset:0;z-index:3;overflow:hidden;background:var(--cor);color:#fff;font:500 18px/1.4 Rubik,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}
.carga[hidden]{display:none}
.carga img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.carga::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--cor) 0,var(--cor-meio) 34%,transparent 72%),linear-gradient(0deg,var(--cor) 0,transparent 58%)}
.carga>div{position:absolute;z-index:1;left:max(64px,env(safe-area-inset-left,0px));bottom:clamp(24px,9vh,84px);width:min(31rem,calc(100% - 128px));box-sizing:border-box}
.carga p{margin:0}
.carga strong{display:block;font-size:clamp(40px,8.4vh,72px);font-weight:800;line-height:1;letter-spacing:-.035em;text-wrap:balance}
.c-linha{display:flex;align-items:center;gap:14px;margin:clamp(14px,3vh,26px) 0 clamp(12px,2.4vh,20px)}
.c-barra{position:relative;flex:1;height:10px;border-radius:5px;background:#ffffff38;overflow:hidden}
.c-barra i{position:absolute;inset:0;display:block;width:100%;height:100%;margin:0;border-radius:5px;background:#ffc933;transform-origin:0 50%}
.c-barra:not(.certa) i{width:38%;animation:c-vai 1.2s ease-in-out infinite alternate}
.c-barra.certa i{transform:scaleX(var(--ready,.05));transition:transform .3s}
.c-parte{min-width:3.2ch;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
@keyframes c-vai{to{transform:translateX(164%)}}
@media(prefers-reduced-motion:reduce){.c-barra i{animation-duration:5s!important;transition:none!important}}
.c-dica b{margin-right:.4em;color:#ffc933;font-weight:700}
.carga h2{margin:0;font-size:clamp(28px,5vh,40px);font-weight:800;line-height:1.08;letter-spacing:-.03em;text-wrap:balance}
.carga h2+p{margin-top:12px}
.carga a{display:inline-flex;align-items:center;min-height:50px;margin-top:20px;padding:0 22px;border-radius:12px;background:#ffc933;color:#1c0b28;font-weight:700;text-decoration:none;pointer-events:auto}
.carga a:focus-visible{outline:3px solid #fff;outline-offset:3px}
@media(max-width:640px) and (orientation:portrait){.carga::after{background:linear-gradient(0deg,var(--cor) 14%,var(--cor-meio) 38%,transparent 66%)}.carga>div{left:24px;width:calc(100% - 48px);bottom:max(36px,env(safe-area-inset-bottom,0px))}.carga strong{font-size:clamp(38px,12vw,52px)}}
@media(max-height:430px){.carga strong{font-size:34px}.carga{font-size:16px}}`;

/** `certa`: o jogo informa quanto ja baixou, em --ready e em .c-parte. `fechada`: a tela so abre depois, e a arte so baixa nessa hora. */
export function telaDeCarga(jogo, { id = 'carga', certa = false, fechada = false } = {}) {
  const { nome, cor, dicas } = JOGOS[jogo], carregar = fechada ? 'loading="lazy"' : 'fetchpriority="high"';
  return `<style>${ESTILO}</style>
<section id="${id}" class="carga" style="--cor:${cor};--cor-meio:${cor}c0"${fechada ? ' hidden' : ''}><picture><source media="(max-width:640px) and (orientation:portrait)" srcset="./carga-celular.webp"><img src="./carga.webp" alt="" ${carregar}></picture><div><p role="status">Carregando</p><strong translate="no">${nome}</strong><div class="c-linha" aria-hidden="true"><div class="c-barra${certa ? ' certa' : ''}"><i></i></div>${certa ? '<span class="c-parte">5%</span>' : ''}</div><p class="c-dica"><b>Dica</b><span>${dicas[0]}</span></p></div></section>
<script>(function(d){document.querySelector('#${id} .c-dica span').textContent=d[Math.floor(Math.random()*d.length)]})(${JSON.stringify(dicas)})</script>`;
}

/** Para as paginas montadas pelo Vite: troca a marca <!--CARGA--> pela tela. */
export const comTelaDeCarga = (jogo, opcoes) => ({
  name: 'tela-de-carga',
  transformIndexHtml: { order: 'pre', handler(html) {
    if (html.split('<!--CARGA-->').length !== 2) throw new Error('tela-de-carga: falta a marca na pagina');
    return html.replace('<!--CARGA-->', () => telaDeCarga(jogo, opcoes));
  } },
});
