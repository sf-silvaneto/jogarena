// Os percursos. O primeiro vem do original; a Lagoa e nossa. Cada um tambem existe ao contrario, espelhado, com as curvas para o outro lado.
// cp: pontos [x, altura, z] em ordem de corrida; o ponto 0 e a largada. lago: a agua embaixo da ponte. turbos, rampas e caixas: onde ficam, contados em pontos.
const PRAIA = {
  cp: [[0, 0, -60], [0, 0, 60], [2, 0, 175], [22, 1, 258], [80, 3, 302], [160, 5, 296], [230, 6, 252], [262, 6, 182], [238, 5, 118], [292, 4, 64], [258, 4, 4], [296, 6, -62], [304, 10, -140], [284, 10, -212], [226, 6, -262], [150, 3, -284], [66, 1, -300], [-20, 0, -318], [-96, 0, -322], [-128, 0, -292], [-106, 0, -256], [-50, 0, -236], [-8, 0, -196], [0, 0, -140]],
  lago: { x: 405, z: -205, r: 125 }, turbos: [10.45, 20.55, 4.15], rampas: [14.35, 4.65], caixas: [1.25, 6.5, 9.2, 12.5, 16.4, 21.6],
};
const LAGOA = {
  cp: [[0, 0, -60], [0, 0, 50], [-8, 0, 140], [-48, 1, 212], [-122, 3, 244], [-206, 5, 214], [-246, 6, 138], [-204, 6, 66], [-196, 5, -8], [-256, 6, -66], [-296, 10, -140], [-280, 10, -214], [-214, 7, -264], [-130, 4, -250], [-62, 2, -282], [10, 1, -330], [92, 0, -322], [122, 0, -262], [84, 0, -206], [18, 0, -172], [2, 0, -116]],
  lago: { x: -400, z: -205, r: 125 }, turbos: [8.45, 18.3, 3.2], rampas: [12.4, 4.4], caixas: [1.2, 5.6, 8.0, 10.5, 13.6, 18.9],
};
const espelhar = q => ({ ...q, cp: q.cp.map(([x, y, z]) => [-x, y, z]), lago: { ...q.lago, x: -q.lago.x } });
export const TRACADOS = [
  { nome: 'Praia do Farol', jeito: 'começa com uma curva larga', ...PRAIA },
  { nome: 'Lagoa Azul', jeito: 'mais curta, com curvas fechadas', ...LAGOA },
  { nome: 'Praia ao contrário', jeito: 'a mesma praia, com as curvas trocadas', ...espelhar(PRAIA) },
  { nome: 'Lagoa ao contrário', jeito: 'a mesma lagoa, com as curvas trocadas', ...espelhar(LAGOA) },
];
