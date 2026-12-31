export declare class Input {
  constructor(el: HTMLElement, toque: boolean);
  enabled: boolean; drag: boolean; device: string; stick: [number, number];
  pad: { ox: number; oy: number; x: number; y: number } | null;
  sx: number; sy: number;
  press(codigo: string): void;
  flush(): void;
}
