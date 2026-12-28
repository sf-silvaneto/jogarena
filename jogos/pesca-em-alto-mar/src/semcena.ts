// So na versao de teste, com #sem-cena: a ilha, o píer, o barco, a pessoa e a pescaria de verdade, sem placa de video.
// Serve para o GitHub, que nao tem WebGPU, conferir regras, telas e comandos.
import { App } from './mar/App.js';
import { PerspectiveCamera, Scene } from './mar/engine/index.js';
import { Input } from './mar/core/Input.js';
import { BoatController } from './mar/player/BoatController.js';
import { Player } from './mar/player/Player.js';
import { BoatModel } from './mar/world/BoatModel.js';
import { Colliders } from './mar/world/Colliders.js';
import { TerrainData } from './mar/world/TerrainData.js';
import { Village } from './mar/world/Village.js';
import { FishingRod } from './mar/game/FishingRod.js';
import { Game } from './mar/game/Game.js';
import { WORLD } from './mar/world/WorldLayout.js';
import { GPU } from './mar/engine/gpu/GPU.js';

/** Uma placa de video de mentira: aceita qualquer pedido e nao desenha nada. */
const NADA: any = new Proxy(function () {}, { get: (_, k) => k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : NADA, apply: () => NADA, set: () => true });
const marcas = new Proxy({}, { get: () => 1 });

/** O mar parado: superficie em zero, normal para cima e o fundo de verdade (x: altura, yz: inclinacao, w: fundo). */
const marParado = (fundo: (x: number, z: number) => number) => { let n = 0; const cpu = new Float32Array(4 * 512); return { cpuValid: true, cpu, setCamera() {}, update() {},
  allocate(_nome: string, q: number) { const i = n; n += q; return i; }, setPoint(i: number, x: number, z: number) { cpu[i * 4 + 3] = fundo(x, z); }, get: (i: number, o: Record<string, number> = {}) => Object.assign(o, { height: 0, floor: cpu[i * 4 + 3] }) }; };
export class AppSemCena extends (App as unknown as new () => Record<string, any>) {
  async init(aviso: (p: number, t: string) => void) {
    for (const n of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) (globalThis as any)[n] ??= marcas;
    Object.assign(GPU, { device: NADA, queue: NADA }); aviso(.2, 'Moldando a ilha'); const tela = document.createElement('canvas'); tela.tabIndex = 0; document.getElementById('app')!.append(tela);
    const s = this as Record<string, any>; s.engine = { domElement: tela, frame: 0 }; s.scene = new Scene(); s.camera = new PerspectiveCamera(62, innerWidth / innerHeight, .1, 60000);
    s.input = new Input(tela); s.terrainData = new TerrainData(); s.colliders = new Colliders(); s.village = new Village({ scene: s.scene, terrain: s.terrainData, colliders: s.colliders });
    s.boat = new BoatModel(); s.boat.group.position.copy(WORLD.boatDock.position); s.boat.group.rotation.y = WORLD.boatDock.heading; s.query = marParado((x, z) => s.terrainData.heightAt(x, z));
    s.boatCtl = new BoatController({ model: s.boat, query: s.query, terrain: s.terrainData, colliders: s.colliders });
    s.player = new Player({ camera: s.camera, input: s.input, terrain: s.terrainData, colliders: s.colliders, query: s.query, boat: s.boatCtl });
    s.audio = null; s.whale = null; s.freeCam = false; const banca = (kind: string, name: string) => ({ kind, name, greeting: 'Oi!', talking: false, inRange: () => false, update() {} });
    s.game = new Game(s, { rod: new FishingRod({ scene: s.scene, camera: s.camera, query: s.query, terrain: s.terrainData }), display: { shown: false, show() {}, hide() {} }, vendors: [banca('buyer', 'Joe'), banca('shop', 'Marta')], landing: null } as any);
    aviso(.9, 'Quase lá');
  }
  tempo(o: { hora?: number }) { if (o.hora !== undefined) (this as any).settings.timeOfDay = o.hora; }
  setRenderScale() {}
  frame(dt: number) {
    const s = this as Record<string, any>; if (s.settings.timeSpeed) s.settings.timeOfDay = (s.settings.timeOfDay + dt * s.settings.timeSpeed) % 24;
    s.boatCtl.update(dt); if (s.freeCam) s.passeio?.(dt, s.camera); else s.player.update(dt); s.game.update(dt); s.input.endFrame();
  }
}
