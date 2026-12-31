export declare class Sound {
  constructor(mudo?: boolean, volume?: number);
  readonly mudo: boolean;
  ajustar(mudo: boolean, volume: number): void;
  start(ligar?: boolean): void;
  pausar(x: boolean): void;
  done(tudo: boolean): void;
}
