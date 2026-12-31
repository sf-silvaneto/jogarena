export declare const SALAS: string[];
export declare const DIAS: Record<string, { sala: string; dia: string; fim: [string, string]; metas: { at: string; t: string }[] }>;
export declare class Agenda {
  constructor(sala: string);
  dia: (typeof DIAS)[string];
  feitos: Set<number>;
  conferir(): number[];
}
