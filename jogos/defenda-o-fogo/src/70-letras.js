// Letras e icones do placar. As medidas sao em unidades: a letra maiuscula tem CAP de altura, e a linha, LINE. Quem chama multiplica pela escala s.
const PX = (() => {
  const LINE = 9, CAP = 7, CORPO = 9.6, FONTE = '600 ', FAMILIA = 'px Rubik, system-ui, sans-serif';
  const larguras = new Map(), prontos = new Map(), NOOPT = {};
  const regua = document.createElement('canvas').getContext('2d');
  if (document.fonts) document.fonts.load(FONTE + '20px Rubik').then(() => larguras.clear(), () => {}); // a letra chegou: mede de novo

  function measure(str) {
    str = String(str); let w = larguras.get(str);
    if (w === undefined) {
      regua.font = FONTE + '100' + FAMILIA; w = regua.measureText(str).width * CORPO / 100;
      if (larguras.size > 600) larguras.clear();
      larguras.set(str, w);
    }
    return w;
  }

  function text(ctx, str, x, y, s, color, opts) {
    str = String(str); if (!str.length) return 0;
    const op = opts || NOOPT, w = measure(str) * s, a = op.alpha === undefined ? 1 : op.alpha; if (a <= 0) return w;
    const dx = Math.round(op.align === 'c' ? x - w / 2 : op.align === 'r' ? x - w : x), dy = Math.round(y + CAP * s), ga = ctx.globalAlpha;
    if (a < 1) ctx.globalAlpha = ga * a;
    ctx.font = FONTE + (CORPO * s).toFixed(1) + FAMILIA; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    if (op.outline) { ctx.strokeStyle = op.outline; ctx.lineWidth = 2 * s; ctx.lineJoin = 'round'; ctx.strokeText(str, dx, dy); }
    ctx.fillStyle = color || '#ffffff'; ctx.fillText(str, dx, dy);
    if (a < 1) ctx.globalAlpha = ga;
    return w;
  }

  const OURO = '#ffc94a', OURO2 = '#c98a1e', CREME = '#f3ead6', BRASA = '#ff7a2f', BRASA2 = '#c9441e', LUZ = '#ffe08a', AZUL = '#8fd0ff', AZUL2 = '#3f7fc8', ACO = '#c3cad6', ACO2 = '#6d7788', PAU = '#a9753f', PAU2 = '#6f4826';
  // Cada icone: [largura, altura, desenho]. f preenche um caminho SVG, l contorna, c faz um circulo.
  const ICONS = {
    coin: [8, 8, d => { d.c(4, 4, 3.8, OURO2); d.c(4, 4, 3, OURO); d.l('M4 2.5V5.5', OURO2, 1.1); d.l('M2 3.2A2.4 2.4 0 0 1 3.4 1.9', '#fff0bf', .6); }],
    flame: [8, 10, d => { d.f('M4.3 0C4.8 2 7.6 3.6 7.6 6.4A3.6 3.6 0 0 1 .4 6.4C.4 4.8 1.4 4 1.8 2.8 2.6 3.2 2.8 3.8 2.9 4.2 3.8 3 4.4 1.6 4.3 0Z', BRASA); d.f('M4.1 4C4.4 5.2 6 5.8 6 7.4A2 2 0 0 1 2 7.4C2 6.2 3.6 5.6 4.1 4Z', LUZ); }],
    skull: [9, 9, d => { d.f('M4.5 .4C7 .4 8.6 2 8.6 4.2 8.6 5.5 8 6.3 7 6.8V8.4H2V6.8C1 6.3 .4 5.5 .4 4.2 .4 2 2 .4 4.5 .4Z', CREME); d.c(2.9, 4.2, 1.05, '#1a1c24'); d.c(6.1, 4.2, 1.05, '#1a1c24'); d.f('M4.5 5.2L5 6.2H4Z', '#1a1c24'); d.l('M3.7 7.2V8.4M5.3 7.2V8.4', '#1a1c24', .5); }],
    banner: [8, 10, d => { d.l('M.8 .6V9.6', PAU, .9); d.f('M1.2 1H7.8V8.4L4.5 6.9 1.2 8.4Z', BRASA); d.f('M4.5 2.4L5.1 3.7 6.4 3.9 5.4 4.8 5.7 6.1 4.5 5.4 3.3 6.1 3.6 4.8 2.6 3.9 3.9 3.7Z', LUZ); }],
    sound: [10, 8, d => { d.f('M.4 2.7H2.3L4.7 .6V7.4L2.3 5.3H.4Z', CREME); d.l('M6.2 2.6A2 2 0 0 1 6.2 5.4M7.7 1.3A4 4 0 0 1 7.7 6.7', OURO, .9); }],
    mute: [10, 8, d => { d.f('M.4 2.7H2.3L4.7 .6V7.4L2.3 5.3H.4Z', CREME); d.l('M6.3 2.6L9.1 5.4M9.1 2.6L6.3 5.4', BRASA, 1); }],
    archer: [13, 13, d => { d.l('M3.4 .9C8.4 2.2 9.4 5 9.4 6.5S8.4 10.8 3.4 12.1', PAU, 1.5); d.l('M3.4 .9V12.1', CREME, .5); d.l('M.8 6.5H10.6', ACO, .9); d.f('M12.8 6.5L9.8 4.7V8.3Z', BRASA); d.f('M0 5L1.8 6.5 0 8Z', CREME); }],
    bombard: [13, 13, d => { d.f('M1.9 4.3L10.7 1.1A1.6 1.6 0 0 1 12.4 4.8L4.4 9.6A2.8 2.8 0 0 1 1.9 4.3Z', ACO2); d.f('M2.4 5L11 1.9A.9 .9 0 0 1 11.3 3.2L2.6 6.6Z', ACO); d.c(6, 9.6, 3.1, PAU2); d.c(6, 9.6, 2.2, PAU); d.c(6, 9.6, .8, PAU2); d.c(1.1, 4.7, .9, BRASA); }],
    spire: [13, 13, d => { d.f('M2.4 12.6L3.3 5.2H6.7L7.6 12.6Z', ACO2); d.f('M2.4 12.6L3.3 5.2H4.8L4.6 12.6Z', ACO); d.f('M5 .4L6.9 3 5 5.6 3.1 3Z', AZUL); d.f('M5 .4L6.9 3 5 5.6Z', AZUL2); d.f('M11.2 1.4L8 6.6H10L8.8 11 12.6 5.2H10.5Z', AZUL); }],
    guard: [13, 13, d => { d.f('M1 1.6C3 1.6 4.6 1.2 6.2 .4 7.8 1.2 9.4 1.6 11.4 1.6V6.4C11.4 9.6 9.2 11.6 6.2 12.8 3.2 11.6 1 9.6 1 6.4Z', AZUL2); d.f('M2 2.6C3.6 2.6 5 2.2 6.2 1.6V11.7C3.8 10.6 2 9 2 6.4Z', AZUL); d.l('M11.6 1.6L4.6 9', '#eef2f8', 1.5); d.l('M3.8 7.2L6.4 9.8', OURO, 1.1); d.l('M4.4 9.2L3 10.7', PAU2, 1.2); }],
    upgrade: [9, 9, d => { d.l('M1.4 4.4L4.5 1.3 7.6 4.4', LUZ, 1.5); d.l('M1.4 7.9L4.5 4.8 7.6 7.9', OURO2, 1.5); }],
    sell: [9, 9, d => { d.c(4.5, 3.2, 3.1, OURO2); d.c(4.5, 3.2, 2.4, OURO); d.f('M4.5 9L1.6 6.4H7.4Z', BRASA); }],
    star: [6, 6, d => d.f('M3 .1L3.9 2 6 2.2 4.4 3.6 4.9 5.7 3 4.6 1.1 5.7 1.6 3.6 0 2.2 2.1 2Z', OURO)],
    starEmpty: [6, 6, d => d.f('M3 .1L3.9 2 6 2.2 4.4 3.6 4.9 5.7 3 4.6 1.1 5.7 1.6 3.6 0 2.2 2.1 2Z', '#4b5160')],
  };
  function desenho(name, s) {
    const chave = name + s; let cv = prontos.get(chave); if (cv) return cv;
    const [w, h, fazer] = ICONS[name]; cv = document.createElement('canvas'); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s);
    const c = cv.getContext('2d'); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    fazer({ f: (p, cor) => { c.fillStyle = cor; c.fill(new Path2D(p)); }, l: (p, cor, g) => { c.strokeStyle = cor; c.lineWidth = g; c.stroke(new Path2D(p)); }, c: (x, y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
    if (prontos.size > 80) prontos.clear();
    prontos.set(chave, cv); return cv;
  }
  function icon(ctx, name, x, y, s, alpha) {
    const a = alpha === undefined ? 1 : alpha; if (!ICONS[name] || a <= 0) return;
    const ga = ctx.globalAlpha; if (a < 1) ctx.globalAlpha = ga * a;
    ctx.drawImage(desenho(name, s), Math.round(x), Math.round(y));
    if (a < 1) ctx.globalAlpha = ga;
  }
  const iconSize = name => { const m = ICONS[name]; return m ? [m[0], m[1]] : [0, 0]; };
  return { LINE, CAP, measure, text, icon, iconSize, icons: Object.keys(ICONS) };
})();
