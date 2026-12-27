// Numeros e elenco da corrida. Todos os modulos leem daqui.
export const RACE = { laps: 2, racers: 8, countdownSeconds: 3 };

// 1 unidade = 1 metro, Y para cima.
export const PHYSICS = {
  gravity: 38, kartRadius: 1.3, maxSpeed: 38, reverseMaxSpeed: 12, accel: 22, brakeDecel: 45, coastDecel: 8,
  offroadMaxSpeedFactor: 0.45, boostSpeedBonus: 16,
  miniTurboTimes: [0.55, 0.8, 1.15], driftChargeThresholds: [0.8, 1.6, 2.5],
  canaTempo: 1.3, starTime: 7, spinOutTime: 1.1, tumbleTime: 1.4, chuvaTempo: 4,
};

// De 1 a 5: velocidade, arranque, curva e peso. `skin`, `clara` e `escura` sao as cores do bicho; `color` e `accent`, as do carro.
const bicho = (id, name, color, accent, skin, clara, escura, olho, speed, accel, handling, weight) => ({ id, name, color, accent, skin, clara, escura, olho, stats: { speed, accel, handling, weight } });
export const CHARACTERS = [
  bicho('caramelo', 'Caramelo', 0x6a3fc4, 0xffc933, 0xd99448, 0xffe6bd, 0xa9682c, 0x5a3414, 3, 3, 3, 3),
  bicho('onca', 'Onça', 0x1f1f28, 0xff9d2e, 0xf4b13c, 0xfff0cf, 0x2a211c, 0x4aa04a, 5, 2, 2, 3),
  bicho('capivara', 'Capivara', 0x2f8f5b, 0xffe08a, 0xa8733f, 0xc79560, 0x5e3c22, 0x2c1a10, 3, 2, 3, 5),
  bicho('tucano', 'Tucano', 0xff7a1f, 0xffffff, 0x1d1d24, 0xfff6e0, 0x101014, 0x2a5fb0, 3, 4, 4, 1),
  bicho('jacare', 'Jacaré', 0xd8333a, 0xf5f0d8, 0x5f9f3a, 0xdfe6a4, 0x3d6d28, 0xc98a12, 4, 1, 3, 5),
  bicho('mico', 'Mico', 0xf4c21f, 0xc2410c, 0xf28a1c, 0xe8b58a, 0xc65f12, 0x4a2a12, 2, 5, 4, 1),
  bicho('tamandua', 'Tamanduá', 0x3d8fd6, 0xffffff, 0x8d8076, 0xe8e0d4, 0x2b2623, 0x2c1a10, 4, 3, 2, 4),
  bicho('arara', 'Arara', 0xe54892, 0xffe14d, 0x1f77d0, 0xfffaf0, 0x155199, 0x1b1b24, 2, 4, 5, 2),
];

export const ITEMS = ['cana', 'cana3', 'jaca', 'coco', 'piao', 'confete', 'chuva'];
export const NOMES = { cana: 'Caldo de cana', cana3: 'Três caldos', jaca: 'Jaca', coco: 'Coco', piao: 'Pião', confete: 'Confete', chuva: 'Chuva' };

export const DIFFICULTY = {
  calma: { aiSpeedFactor: 0.84, aiSkill: 0.45, rubberBand: 0.08 },
  normal: { aiSpeedFactor: 0.83, aiSkill: 0.6, rubberBand: 0.13 },
  valente: { aiSpeedFactor: 1.0, aiSkill: 0.95, rubberBand: 0.12 },
};
