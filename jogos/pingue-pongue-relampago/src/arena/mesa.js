// De Hyper Ping Pong, de Danji Tosaka (MIT). O controlador do original, sem a tela e o modo de gravacao dele:
// as raquetes, o adversario, o saque, os quiques, a rede, a camera e a imagem. Quem conta os pontos e partida.ts.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BALL_R, DIFF_CONFIGS, FIXED_DT, KMH_DISPLAY_SCALE, NET_H, NET_HALF_W, NET_TOP, RESTITUTION_TABLE, TABLE_HALF_L, TABLE_HALF_W, TABLE_W, TABLE_Y, predictIncomingTrajectory, solveBallisticShot, stepBallPhysics } from './fisica.js';
import { buildArenaPMREM, buildProceduralTextures } from './texturas.js';
import { buildArenaScene, createPaddleMesh, LiveJumbotron } from './cenario.js';
import { FXSystem } from './efeitos.js';

const prender = THREE.MathUtils.clamp, misturar = THREE.MathUtils.lerp;
// Do mais bonito ao mais leve: pontos de tela por ponto, brilho em volta das luzes e tamanho da sombra.
export const DEGRAUS = [[2, true, 2048], [1.5, true, 2048], [1.25, true, 1024], [1, false, 1024], [.75, false, 512]];

export class Mesa {
  /** avisos: { grito(texto, cor, ms), saque(ligado), rebateu(quem, forte), quique(), ponto(quem, motivo) -> 'PLAYER' | 'AI' | null } */
  constructor(container, som, avisos) {
    this.som = som; this.avisos = avisos; this.sorte = Math.random;
    this.nivel = 'CLUB'; this.velocidade = 1; this.rali = false; this.camMode = 'PRO'; this.calmo = false;
    this.phase = 'DEMO'; this.server = 'PLAYER'; this.rallyCount = 0; this.peakKmh = 0; this.lastHitBy = null;
    this.bouncesPlayer = 0; this.bouncesAI = 0; this.serveTimer = 0; this.pauseTimer = 0; this.hitCooldown = 0;
    this.placar = { eu: 0, ele: 0, meusSets: 0, setsDele: 0, modo: 'DEMONSTRAÇÃO' };

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.domElement.id = 'gl';
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.12;
    container.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x040710); this.scene.fog = new THREE.FogExp2(0x040710, .052);
    this.camera = new THREE.PerspectiveCamera(48, 1, .05, 50);

    this.tex = buildProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.scene.environment = buildArenaPMREM(this.renderer);
    this.jumbotron = new LiveJumbotron();
    this.arena = buildArenaScene(this.scene, this.tex, this.jumbotron);
    this.fx = new FXSystem(this.scene, this.tex);
    this._luzes();
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .34, .30, .95));
    this.composer.addPass(new OutputPass());

    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 22), new THREE.MeshPhysicalMaterial({ map: this.tex.ballTex, roughness: .28, metalness: .02, clearcoat: .35, clearcoatRoughness: .25 }));
    this.ballMesh.castShadow = true; this.scene.add(this.ballMesh);
    this.playerPaddle = createPaddleMesh(this.tex, true); this.aiPaddle = createPaddleMesh(this.tex, false);
    this.scene.add(this.playerPaddle, this.aiPaddle);

    this.ballPos = new THREE.Vector3(0, TABLE_Y + .25, 1.2); this.prevBallPos = this.ballPos.clone();
    this.ballVel = new THREE.Vector3(); this.ballSpin = new THREE.Vector3();
    this.playerPos = new THREE.Vector3(0, TABLE_Y + .18, 1.48); this.playerTarget = this.playerPos.clone();
    this.playerVel = new THREE.Vector3(); this.playerSmoothVel = new THREE.Vector3(); this.playerSwingKick = 0;
    this.aiPos = new THREE.Vector3(0, TABLE_Y + .18, -1.48); this.aiTarget = this.aiPos.clone();
    this.aiVel = new THREE.Vector3(); this.aiSwingKick = 0; this.aiReactionTimer = 0; this.aiAimError = new THREE.Vector2();
    /** Para onde a pessoa leva a raquete, de -1 a 1 em cada direcao. */
    this.pointerNDC = new THREE.Vector2(0, -.15);
    this.netWaveAmp = 0; this.netWaveX = 0; this.netWavePhase = 0;
    this.camShake = 0; this.fovKick = 0; this.camPosCurr = new THREE.Vector3(0, 1.56, 2.78); this.camLookCurr = new THREE.Vector3(0, .78, -.15); this.demoOrbit = 0;
    this.accumulator = 0; this.degrau = 0;
    this.demo();
    this.atualizarTelao();
  }

  _luzes() {
    this.scene.add(new THREE.HemisphereLight(0xcbe7ff, 0x101829, .55));
    const k = new THREE.DirectionalLight(0xf8fcff, 2.6); k.position.set(.7, 4.4, 1.2); k.castShadow = true;
    Object.assign(k.shadow.camera, { near: 1, far: 9, left: -2.1, right: 2.1, top: 2.4, bottom: -2.4 }); k.shadow.bias = -.0004; k.shadow.mapSize.set(2048, 2048);
    this.scene.add(k); this.keyLight = k;
    const a = new THREE.PointLight(0x38bdf8, 4.8, 12, 1.5); a.position.set(-2.6, 2.1, -.5);
    const b = new THREE.PointLight(0xfbbf24, 3.6, 12, 1.5); b.position.set(2.6, 2.1, .5);
    this.scene.add(a, b);
  }

  /** Ajusta a imagem a tela e ao degrau de nitidez. */
  medir(degrau = this.degrau) {
    this.degrau = degrau;
    const [dpr, brilho, sombra] = DEGRAUS[degrau], w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, dpr);
    this.brilho = brilho;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(r); this.renderer.setSize(w, h);
    this.composer.setPixelRatio(r); this.composer.setSize(w, h);
    if (this.keyLight.shadow.mapSize.x !== sombra) { this.keyLight.shadow.mapSize.setScalar(sombra); this.keyLight.shadow.map?.dispose(); this.keyLight.shadow.map = null; }
  }

  _zerar(pos) { this.prevBallPos.copy(pos); this.ballVel.set(0, 0, 0); this.ballSpin.set(0, 0, 0); this.fx.resetTrail(pos); }

  /** A partida que roda atras da tela de abertura. */
  demo() {
    this.phase = 'DEMO'; this.rallyCount = 0; this.peakKmh = 0; this.fx.targetMat.opacity = 0; this.avisos.saque(false);
    this.placar.modo = 'DEMONSTRAÇÃO'; this._saqueDoRobo(1);
  }

  /** Comeca a partida de verdade. sorte: os numeros que decidem o adversario. */
  comecar({ nivel, velocidade, rali, sorte, modo }) {
    Object.assign(this, { nivel, velocidade, rali, sorte: sorte ?? Math.random });
    this.server = 'PLAYER'; this.peakKmh = 0; this.accumulator = 0; this.placar = { eu: 0, ele: 0, meusSets: 0, setsDele: 0, modo };
    this.prepararPonto();
  }

  prepararPonto() {
    this.rallyCount = 0; this.bouncesPlayer = 0; this.bouncesAI = 0; this.lastHitBy = null; this.hitCooldown = 0; this.fx.targetMat.opacity = 0;
    if (this.server === 'PLAYER') {
      this.phase = 'PLAYER_SERVE'; this.ballPos.set(this.playerPos.x * .5, TABLE_Y + .22, 1.38); this._zerar(this.ballPos);
    } else {
      this.phase = 'AI_SERVE'; this.serveTimer = .65; this.ballPos.set(.22, TABLE_Y + .24, -1.36); this._zerar(this.ballPos);
    }
    this.avisos.saque(this.phase === 'PLAYER_SERVE'); this.atualizarTelao();
  }

  sacar() {
    if (this.phase !== 'PLAYER_SERVE') return;
    this.avisos.saque(false);
    { const cfg = DIFF_CONFIGS[this.nivel]; this.aiAimError.set((this.sorte() - .5) * cfg.errX, (this.sorte() - .5) * cfg.errY); }
    this.phase = 'RALLY'; this.lastHitBy = 'PLAYER'; this.bouncesPlayer = 0; this.bouncesAI = 0; this.hitCooldown = .14; this.playerSwingKick = 1;
    this.ballPos.y = Math.max(this.ballPos.y, TABLE_Y + .28); this.ballPos.z = Math.min(this.ballPos.z, 1.32);
    const swX = prender(this.playerSmoothVel.x, -3.5, 3.5), swY = prender(this.playerSmoothVel.y, -2.5, 3.5), power = prender(Math.hypot(swX, swY) * .18, .2, .85);
    const tx = prender(-this.playerPos.x * .55 + swX * .14, -TABLE_HALF_W + .16, TABLE_HALF_W - .16), tz = -misturar(.58, 1.08, power), voo = misturar(.72, .55, power);
    this.ballSpin.set(prender(-swY * 14 - 16, -65, 45), prender(-swX * 18, -75, 75), 0);
    this.ballVel.copy(solveBallisticShot(this.ballPos, tx, tz, voo, this.ballSpin, true, -1));
    this.fx.resetTrail(this.ballPos); this.fx.spawnSparks(this.ballPos, 14, 2.2, 0x67e8f9);
    this.som.playPaddleHit(this.ballVel.length(), this.ballSpin.length(), false, this.ballPos.x);
  }

  /** dir = 1: o robo do lado de la saca para ca; -1: so na demonstracao. */
  _saqueDoRobo(dir = 1) {
    this.phase = this.phase === 'DEMO' ? 'DEMO' : 'RALLY';
    this.lastHitBy = dir > 0 ? 'AI' : 'PLAYER'; this.bouncesPlayer = 0; this.bouncesAI = 0; this.hitCooldown = .14;
    const sorte = this.phase === 'DEMO' ? Math.random : this.sorte, cfg = this.phase === 'DEMO' ? DIFF_CONFIGS.OLYMPIC : DIFF_CONFIGS[this.nivel];
    this.ballPos.set((sorte() - .5) * .45, TABLE_Y + .28, dir > 0 ? -1.32 : 1.32); this.prevBallPos.copy(this.ballPos);
    const tx = (sorte() - .5) * (TABLE_W - .36), tz = dir * (.62 + sorte() * .44);
    this.ballSpin.set(dir * (14 + sorte() * 20), (sorte() - .5) * 45, 0);
    this.ballVel.copy(solveBallisticShot(this.ballPos, tx, tz, misturar(.72, .56, cfg.powerMin), this.ballSpin, true, dir));
    this.fx.resetTrail(this.ballPos); if (dir > 0) this.aiSwingKick = 1;
    if (this.phase !== 'DEMO') this.som.playPaddleHit(this.ballVel.length(), this.ballSpin.length(), false, this.ballPos.x);
  }

  _rebater(quem, hitPos) {
    const meu = quem === 'PLAYER', dir = meu ? -1 : 1, demo = this.phase === 'DEMO';
    this.lastHitBy = quem;
    if (meu) { this.bouncesAI = 0; this.playerSwingKick = 1; } else { this.bouncesPlayer = 0; this.aiSwingKick = 1; }
    this.hitCooldown = .11; this.rallyCount++;
    const sorte = demo ? Math.random : this.sorte, cfg = demo ? DIFF_CONFIGS.HYPER : DIFF_CONFIGS[this.nivel];
    const embalo = this.rali ? Math.min(.42, this.rallyCount * .015) : Math.min(.18, this.rallyCount * .008);
    let power, spinX, spinY, tx, tz;
    if (meu && !demo) {
      const vx = prender(this.playerSmoothVel.x, -4.5, 4.5), vy = prender(this.playerSmoothVel.y, -3.5, 4.5);
      power = prender(.32 + Math.hypot(vx, vy) * .21 + embalo, .25, 1.15);
      spinX = prender(-vy * 36 - 24 * power, -165, 125); spinY = prender(-vx * 34, -150, 150);
      tx = prender(-hitPos.x * .42 + vx * .16, -TABLE_HALF_W + .14, TABLE_HALF_W - .14);
      tz = -misturar(.56, 1.18, Math.min(1, power));
      // Mudança da Jogarena: no original o adversário alcançava quase toda bola. Aqui, jogada forte, cruzada ou rali
      // comprido podem deixá-lo curto. No rali sem fim ele continua sem errar.
      const chance = (.05 + .45 * Math.max(0, power - .4) + .25 * Math.abs(vx) / 4.5 + Math.min(.15, this.rallyCount * .004)) * cfg.falha;
      if (!this.rali && sorte() < chance) this.aiAimError.set((Math.sign(tx - this.aiPos.x) || 1) * -.34, (sorte() - .5) * .2);
    } else {
      const cortada = sorte() < cfg.smashChance && hitPos.y > TABLE_Y + .12;
      power = prender((cortada ? cfg.powerMax : misturar(cfg.powerMin, cfg.powerMax, sorte())) + embalo, .25, 1.12);
      tx = (sorte() - .5) * 2 * (TABLE_HALF_W - (this.rali ? .20 : .13));
      if (!demo && !this.rali && (this.nivel === 'OLYMPIC' || this.nivel === 'HYPER') && sorte() < .65) tx = prender(-this.playerPos.x * .72 + (sorte() - .5) * .32, -TABLE_HALF_W + .12, TABLE_HALF_W - .12);
      tz = dir * misturar(.66, 1.22, Math.min(1, power));
      spinX = dir * ((cortada ? 120 : 65) + sorte() * 45) * cfg.spinScale;
      spinY = (sorte() - .5) * 145 * cfg.spinScale;
    }
    if (hitPos.y < TABLE_Y + .07) hitPos.y = TABLE_Y + .07;
    this.ballSpin.set(spinX, spinY, 0);
    this.ballVel.copy(solveBallisticShot(hitPos, tx, tz, misturar(.46, .20, Math.min(1.08, power)), this.ballSpin, false, dir));

    const kmh = this.ballVel.length() * KMH_DISPLAY_SCALE, cortada = kmh >= 112, curva = Math.abs(spinY) >= 85;
    if (kmh > this.peakKmh) this.peakKmh = kmh;
    this.fx.spawnSparks(hitPos, cortada ? 28 : 12, cortada ? 4.2 : 2.2, cortada ? 0xfbbf24 : meu ? 0x67e8f9 : 0xf43f5e);
    if (cortada) { this.fx.spawnShockwave(hitPos, meu); if (!this.calmo) { this.camShake = Math.max(this.camShake, .018); this.fovKick = Math.max(this.fovKick, 3.6); } }
    if (!demo) {
      this.som.playPaddleHit(this.ballVel.length(), this.ballSpin.length(), cortada, hitPos.x);
      if (cortada) this.avisos.grito(`CORTADA! ${Math.round(kmh)} km/h`, '#fbbf24', 950);
      else if (curva) this.avisos.grito('EFEITO DE BANANA!', '#c084fc', 800);
      if (this.rallyCount % 10 === 0) { this.avisos.grito(`RALI DE ${this.rallyCount}!`, '#34d399', 1000); this.som.playCrowdCheer(.7); }
      this.avisos.rebateu(quem, cortada);
    }
    const marca = !demo && dir > 0 ? predictIncomingTrajectory(hitPos, this.ballVel, this.ballSpin, 1).bouncePos : null;
    if (marca) this.fx.targetMesh.position.set(marca.x, TABLE_Y + .0022, marca.z);
    this.fx.targetMat.opacity = marca ? .62 : 0;
    this.arena.tableLedMat.emissive.setHex(cortada ? 0xfbbf24 : meu ? 0x0ea5e9 : 0xf43f5e); this.arena.tableLedMat.emissiveIntensity = cortada ? 3.2 : 1.7;
    this.atualizarTelao();
  }

  _ponto(quem, motivo) {
    if (this.phase === 'DEMO') { this.rallyCount = 0; this._saqueDoRobo(1); return; }
    if (this.phase !== 'RALLY') return;
    this.phase = 'POINT_PAUSE'; this.fx.targetMat.opacity = 0;
    // Quem conta diz quem saca agora, ou null quando a partida acabou.
    const saca = this.avisos.ponto(quem, motivo, this.rallyCount);
    if (saca === null) this.phase = 'MATCH_OVER'; else { this.server = saca; this.pauseTimer = .95; }
    this.atualizarTelao();
  }

  /** Um passo de 1/600 s. */
  _passo(dt) {
    if (this.hitCooldown > 0) this.hitCooldown -= dt;
    const demo = this.phase === 'DEMO';
    if (demo) {
      const pred = predictIncomingTrajectory(this.ballPos, this.ballVel, this.ballSpin, 1);
      if (this.ballVel.z > 0 && pred.strikePos) this.playerTarget.set(prender(pred.strikePos.x, -1.15, 1.15), prender(pred.strikePos.y, TABLE_Y + .08, 1.38), prender(pred.strikePos.z, 1.12, 1.65));
      else this.playerTarget.set(this.ballPos.x * .25, TABLE_Y + .18, 1.48);
      const antes = this.playerPos.clone();
      this.playerPos.lerp(this.playerTarget, Math.min(1, dt * 20)); this.playerVel.subVectors(this.playerPos, antes).divideScalar(Math.max(1e-5, dt));
    } else {
      const x = prender(this.pointerNDC.x * 1.18, -1.25, 1.25), y = prender(TABLE_Y + .24 + this.pointerNDC.y * .42, TABLE_Y + .05, 1.44);
      let fundo = 1.48;
      if (this.phase === 'RALLY' && this.ballVel.z > 0) { const pred = predictIncomingTrajectory(this.ballPos, this.ballVel, this.ballSpin, 1); if (pred.strikePos) fundo = prender(pred.strikePos.z, 1.06, 1.64); }
      this.playerTarget.set(x, y, fundo - prender(Math.hypot(this.playerSmoothVel.x, this.playerSmoothVel.y) * .06, 0, .22));
      const antes = this.playerPos.clone();
      this.playerPos.lerp(this.playerTarget, Math.min(1, dt * 42)); this.playerVel.subVectors(this.playerPos, antes).divideScalar(Math.max(1e-5, dt));
      this.playerSmoothVel.lerp(this.playerVel, Math.min(1, dt * 22));
    }

    const cfg = demo ? DIFF_CONFIGS.HYPER : DIFF_CONFIGS[this.nivel];
    if ((this.phase === 'RALLY' || demo) && this.ballVel.z < 0) {
      this.aiReactionTimer -= dt;
      if (this.aiReactionTimer <= 0) {
        this.aiReactionTimer = cfg.reaction;
        const pred = predictIncomingTrajectory(this.ballPos, this.ballVel, this.ballSpin, -1);
        if (pred.strikePos) this.aiTarget.set(prender(pred.strikePos.x + this.aiAimError.x, -1.25, 1.25), prender(pred.strikePos.y + this.aiAimError.y, TABLE_Y + .06, 1.42), prender(pred.strikePos.z, -1.68, -1.08));
      }
    } else if (this.phase === 'AI_SERVE') this.aiTarget.set(.22, TABLE_Y + .20, -1.46);
    else this.aiTarget.set(this.ballPos.x * .22, TABLE_Y + .20, -1.48);
    const antesDele = this.aiPos.clone();
    this.aiPos.lerp(this.aiTarget, Math.min(1, dt * cfg.trackSpeed)); this.aiVel.subVectors(this.aiPos, antesDele).divideScalar(Math.max(1e-5, dt));

    if (this.phase === 'PLAYER_SERVE') {
      this.ballPos.set(prender(this.playerPos.x * .72, -.58, .58), TABLE_Y + .22, 1.32); this.prevBallPos.copy(this.ballPos); this.fx.resetTrail(this.ballPos); return;
    }
    if (this.phase === 'AI_SERVE') {
      this.serveTimer -= dt; this.ballPos.y = TABLE_Y + .22 + Math.sin(Math.max(0, .65 - this.serveTimer) * 4.8) * .14;
      if (this.serveTimer <= 0) { this.aiAimError.set((this.sorte() - .5) * cfg.errX, (this.sorte() - .5) * cfg.errY); this._saqueDoRobo(1); }
      return;
    }
    if (this.phase === 'POINT_PAUSE') { this.pauseTimer -= dt; if (this.pauseTimer <= 0) this.prepararPonto(); return; }
    if (this.phase !== 'RALLY' && !demo) return;

    this.prevBallPos.copy(this.ballPos);
    stepBallPhysics(this.ballPos, this.ballVel, this.ballSpin, dt);

    // Quique na mesa.
    if (this.prevBallPos.y >= TABLE_Y + BALL_R && this.ballPos.y <= TABLE_Y + BALL_R && this.ballVel.y < 0 && Math.abs(this.ballPos.x) <= TABLE_HALF_W + .018 && Math.abs(this.ballPos.z) <= TABLE_HALF_L + .018) {
      this.ballPos.y = TABLE_Y + BALL_R; this.ballVel.y = -this.ballVel.y * RESTITUTION_TABLE;
      this.ballVel.z += this.ballSpin.x * .0042; this.ballVel.x += this.ballSpin.y * .0042; this.ballSpin.multiplyScalar(.84);
      this.fx.spawnRipple(this.ballPos.x, this.ballPos.z, this.ballPos.z > 0 ? 0x67e8f9 : 0xfda4af);
      if (!demo) { this.som.playBounce(this.ballVel.length(), this.ballPos.x); this.avisos.quique(); }
      if (this.ballPos.z > 0) {
        if (++this.bouncesPlayer >= 2) return this._ponto('AI', 'DOIS QUIQUES');
        if (this.lastHitBy === 'PLAYER' && this.rallyCount > 0) return this._ponto('AI', 'NO SEU LADO');
      } else {
        if (++this.bouncesAI >= 2) return this._ponto('PLAYER', 'DOIS QUIQUES');
        if (this.lastHitBy === 'AI' && this.rallyCount > 0) return this._ponto('PLAYER', 'ERRO DO ADVERSÁRIO');
      }
    }

    // Rede.
    if ((this.prevBallPos.z > 0 && this.ballPos.z <= 0) || (this.prevBallPos.z < 0 && this.ballPos.z >= 0)) {
      const f = Math.abs(this.prevBallPos.z) / (Math.abs(this.prevBallPos.z) + Math.abs(this.ballPos.z) + 1e-6), hx = misturar(this.prevBallPos.x, this.ballPos.x, f), hy = misturar(this.prevBallPos.y, this.ballPos.y, f);
      if (Math.abs(hx) <= NET_HALF_W && hy >= TABLE_Y && hy <= NET_TOP + BALL_R * .30) {
        this.netWaveAmp = Math.min(.035, .012 + this.ballVel.length() * .002); this.netWaveX = hx; this.netWavePhase = 0;
        if (!demo) this.som.playNetClip(this.ballVel.length());
        this.fx.spawnSparks(new THREE.Vector3(hx, hy, 0), 8, 1.4, 0xe2e8f0);
        if (hy >= NET_TOP - .018) { this.ballVel.z *= .56; this.ballVel.y = Math.max(1.2, Math.abs(this.ballVel.y) * .6 + 1.1); this.ballVel.x += (Math.random() - .5) * .45; if (!demo) this.avisos.grito('NA FITA!', '#e2e8f0', 750); }
        else { this.ballVel.z *= -.18; this.ballVel.y *= .25; }
      }
    }

    // Raquete de ca e de la.
    if (this.hitCooldown <= 0 && this.ballVel.z > 0 && this.lastHitBy !== 'PLAYER') {
      const z = this.playerPos.z;
      if ((this.prevBallPos.z <= z && this.ballPos.z >= z) || Math.abs(this.ballPos.z - z) < .095) {
        const dx = (this.ballPos.x - this.playerPos.x) / .20, dy = (this.ballPos.y - this.playerPos.y) / .24;
        if (dx * dx + dy * dy <= 1 && (this.bouncesPlayer >= 1 || this.ballPos.z > TABLE_HALF_L + .05 || demo)) {
          this.ballPos.z = z - .03; this.aiAimError.set((this.sorte() - .5) * cfg.errX, (this.sorte() - .5) * cfg.errY);
          return this._rebater('PLAYER', this.ballPos);
        }
      }
    }
    if (this.hitCooldown <= 0 && this.ballVel.z < 0 && this.lastHitBy !== 'AI') {
      const z = this.aiPos.z;
      if ((this.prevBallPos.z >= z && this.ballPos.z <= z) || Math.abs(this.ballPos.z - z) < .095) {
        const dx = (this.ballPos.x - this.aiPos.x) / .17, dy = (this.ballPos.y - this.aiPos.y) / .19;
        if (dx * dx + dy * dy <= 1 && (this.bouncesAI >= 1 || this.ballPos.z < -TABLE_HALF_L - .05 || demo)) { this.ballPos.z = z + .03; return this._rebater('AI', this.ballPos); }
      }
    }

    // Fora da mesa.
    if (this.ballPos.y <= BALL_R || Math.abs(this.ballPos.z) > 2.6 || Math.abs(this.ballPos.x) > 2.4) {
      if (this.lastHitBy === 'PLAYER') this._ponto(this.bouncesAI >= 1 ? 'PLAYER' : 'AI', this.bouncesAI >= 1 ? 'BELA BOLA!' : 'FORA');
      else this._ponto(this.bouncesPlayer >= 1 ? 'AI' : 'PLAYER', this.bouncesPlayer >= 1 ? 'PONTO DELE' : 'ELE MANDOU FORA');
    }
  }

  /** Anda o jogo: a bola a 600 passos por segundo, na velocidade escolhida, e o que se mexe na imagem. */
  passo(dt) {
    this.accumulator += dt * (this.phase === 'DEMO' ? 1 : this.velocidade);
    for (let n = 0; this.accumulator >= FIXED_DT && n < 120; n++) { this._passo(FIXED_DT); this.accumulator -= FIXED_DT; if (this.phase === 'MATCH_OVER') break; }
    this._imagem(dt);
  }

  _imagem(dt) {
    this.ballMesh.position.copy(this.ballPos);
    const giro = this.ballSpin.length();
    if (giro > .01) this.ballMesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(this.ballSpin.clone().normalize(), giro * dt * .45));

    this.playerPaddle.position.copy(this.playerPos);
    this.playerSwingKick = Math.max(0, this.playerSwingKick - dt * 6.5);
    this.playerPaddle.rotation.set(-.22 - this.playerSwingKick * .42 + prender(this.playerSmoothVel.y * .08, -.3, .3), prender(-this.playerPos.x * .25 + this.playerSmoothVel.x * .05, -.45, .45), prender(-this.playerPos.x * .52, -.68, .68));
    this.playerPaddle.userData.redMat.opacity = this.playerPaddle.userData.blackMat.opacity = this.camMode === 'FP' ? .84 : 1;
    this.aiPaddle.position.copy(this.aiPos);
    this.aiSwingKick = Math.max(0, this.aiSwingKick - dt * 6.5);
    this.aiPaddle.rotation.set(.22 + this.aiSwingKick * .42, prender(-this.aiPos.x * .25, -.45, .45), prender(this.aiPos.x * .52, -.68, .68));

    if (this.netWaveAmp > .0002) {
      this.netWavePhase += dt * 42; this.netWaveAmp *= Math.exp(-dt * 6.5);
      const p = this.arena.netMesh.geometry.attributes.position, base = this.arena.netBasePos;
      for (let i = 0; i < p.count; i++) { const d = Math.abs(base[i * 3] - this.netWaveX); p.array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(this.netWavePhase - d * 8) * this.netWaveAmp * Math.exp(-d * 2.2) * (base[i * 3 + 1] + NET_H * .5) / NET_H; }
      p.needsUpdate = true;
    }
    this.arena.tableLedMat.emissiveIntensity = misturar(this.arena.tableLedMat.emissiveIntensity, 1.35, Math.min(1, dt * 4));
    if (!this.calmo) this.arena.motes.rotation.y += dt * .025;

    // Camera. Em tela em pe ela recua para a mesa caber inteira.
    const pos = new THREE.Vector3(), olho = new THREE.Vector3(), demo = this.phase === 'DEMO';
    if (demo) { if (!this.calmo) this.demoOrbit += dt * .22; pos.set(Math.sin(this.demoOrbit) * 2.45, 1.54, Math.cos(this.demoOrbit) * 2.65); olho.set(0, .80, 0); }
    else if (this.camMode === 'FP') { pos.set(this.playerPos.x * .22, 1.48, 2.24); olho.set(this.ballPos.x * .22, .82, -.35); }
    else if (this.camMode === 'DYNAMIC') { pos.set(this.playerPos.x * .35, 1.56, 2.68); olho.set(this.ballPos.x * .25, .80, this.ballPos.z * .18 - .15); }
    else { pos.set(this.playerPos.x * .14, 1.58, 2.78); olho.set(0, .78, -.15); }
    const emPe = Math.max(0, 1 - this.camera.aspect);
    pos.sub(olho).multiplyScalar(1 + emPe * .75).add(olho);
    this.camPosCurr.lerp(pos, Math.min(1, dt * 8)); this.camLookCurr.lerp(olho, Math.min(1, dt * 10));
    this.camera.position.copy(this.camPosCurr);
    if (this.camShake > .0005) { this.camera.position.x += (Math.random() - .5) * this.camShake; this.camera.position.y += (Math.random() - .5) * this.camShake; this.camShake *= Math.exp(-dt * 14); }
    this.camera.lookAt(this.camLookCurr);
    this.fovKick = misturar(this.fovKick, 0, Math.min(1, dt * 7));
    const fov = (this.camMode === 'FP' ? 54 : 48) + emPe * 26 + this.fovKick;
    if (Math.abs(this.camera.fov - fov) > .05) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }

    this.fx.update(dt, this.ballPos, this.ballVel, this.ballSpin, this.camera.position, this.phase === 'RALLY' || demo);
  }

  /** Pede à placa de vídeo os programas de imagem antes do primeiro quadro, para a tela não travar quando cada um aparecer. */
  async preparar() {
    // Com o brilho ligado, a cena é pintada fora da tela, e o programa muda conforme o destino.
    this.renderer.setRenderTarget(this.brilho ? this.composer.readBuffer : null);
    const pronto = this.renderer.compileAsync(this.scene, this.camera);
    const pedidos = [pronto];
    if (this.brilho) {
      // Os programas do brilho também, no mesmo quadro que o efeito usa, para a placa prepará-los junto.
      const b = this.bloom, lente = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      for (const m of [b.materialHighPassFilter, ...b.separableBlurMaterials, b.compositeMaterial, b.blendMaterial]) pedidos.push(this.renderer.compileAsync(new FullScreenQuad(m)._mesh, lente));
    }
    this.renderer.setRenderTarget(null);
    // O limite de tempo é para um aparelho que perca a placa de vídeo não ficar preso no carregamento.
    await Promise.race([Promise.all(pedidos), new Promise(ok => setTimeout(ok, 4000))]);
  }

  desenhar() { if (this.brilho) this.composer.render(); else this.renderer.render(this.scene, this.camera); }

  /** A velocidade da bola e o efeito dela agora, para o painel. */
  medida() {
    const vivo = this.phase === 'RALLY' || this.phase === 'DEMO', kmh = vivo ? Math.round(this.ballVel.length() * KMH_DISPLAY_SCALE) : 0;
    const topo = this.ballSpin.x * (this.ballVel.z >= 0 ? 1 : -1), lado = this.ballSpin.y;
    const [nome, cor] = kmh >= 112 ? ['CORTADA', '#fbbf24'] : Math.abs(lado) > 55 ? [lado > 0 ? 'CURVA À ESQUERDA' : 'CURVA À DIREITA', '#c084fc'] : topo > 28 ? ['EFEITO PARA A FRENTE', '#67e8f9'] : topo < -24 ? ['EFEITO PARA TRÁS', '#34d399'] : ['BOLA RETA', '#cbd5e1'];
    return { kmh, maxima: Math.round(this.peakKmh), rpm: Math.round(this.ballSpin.length() / (Math.PI * 2) * 60 * 4.5), nome, cor, x: prender(lado / 140, -1, 1), y: prender(-topo / 140, -1, 1) };
  }

  atualizarTelao() {
    const p = this.placar;
    this.jumbotron.update(p.eu, p.ele, p.meusSets, p.setsDele, this.rallyCount, this.peakKmh, p.modo);
  }
}
