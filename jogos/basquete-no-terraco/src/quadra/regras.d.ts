/** De onde se arremessa. Em metros, com a cesta em (0, 3.05, 0). wind: aceleracao do vento, para a direita se positiva. */
export interface Lugar { x: number; depth: number; wind: number; round: number; center: number }
export interface Bola { x: number; y: number; z: number; vx: number; vy: number; vz: number; wind: number; side: number; spin: number; board: number; iron: number; made: boolean; time: number; kind?: 'Bank' | 'Rim in' | 'Swish'; impact?: number; ground?: boolean }
interface Ponto { x: number; y: number; scale: number }
export const Hoops: {
  launch(spot: Lugar, aim: number, power: number, side?: number): Bola;
  view(s: Lugar): { eye: number[]; target: number[]; ball: Ponto; rim: Ponto; glass: Ponto; sin: number; cos: number };
  held(s: Lugar, dx: number, dy: number): [number, number, number];
  flick(s: Lugar, dx: number, up: number, seconds: number, position: readonly number[], bend?: number): Bola;
  sling(s: Lugar, dx: number, down: number): Bola;
  jump(s: Lugar, t: number): Bola;
  apex(s: Lugar): number; rise(t: number): number;
  tick(b: Bola): '' | 'board' | 'iron' | 'net' | 'floor';
  step: number; random(seed: number): () => number; rack(seed: number): (n: number, round: number) => Lugar;
  reward(kind: string, run: number, round: number): number;
  clamp(n: number, lo: number, hi: number): number; T: number; R: number;
};
