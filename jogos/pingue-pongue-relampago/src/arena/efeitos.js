// De Hyper Ping Pong, de Danji Tosaka (MIT). Partes do original, com textos em portugues. Licenca em /licencas.txt.
// Rastro da bola, sombra, marca de onde ela vai quicar, ondas, faiscas e o anel da cortada.
import * as THREE from 'three';
import { BALL_R, GRAVITY, KMH_DISPLAY_SCALE, TABLE_HALF_L, TABLE_HALF_W, TABLE_Y } from './fisica.js';

export class FXSystem {
  constructor(scene, tex) {
    this.scene = scene;

    // 1) Tapered 3D Ball Trail Ribbon (42 segments)
    this.trailCount = 42;
    this.trailHistory = [];
    for (let i = 0; i < this.trailCount; i++) this.trailHistory.push(new THREE.Vector3(0, -10, 0));

    const vCount = this.trailCount * 2;
    this.trailPos = new Float32Array(vCount * 3);
    this.trailCol = new Float32Array(vCount * 3);
    const indices = [];
    for (let i = 0; i < this.trailCount - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(this.trailCol, 3));
    trailGeo.setIndex(indices);

    const trailMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.trailMesh = new THREE.Mesh(trailGeo, trailMat);
    this.trailMesh.frustumCulled = false;
    scene.add(this.trailMesh);
    this.trailColor = new THREE.Color(0x67e8f9);

    // 2) Contact Shadow & Predicted Bounce Reticle
    const shGeo = new THREE.CircleGeometry(BALL_R * 1.45, 24);
    shGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
    this.shadowMesh = new THREE.Mesh(shGeo, this.shadowMat);
    this.shadowMesh.position.y = TABLE_Y + 0.0015;
    scene.add(this.shadowMesh);

    const ringGeo = new THREE.RingGeometry(0.026, 0.042, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.targetMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending
    });
    this.targetMesh = new THREE.Mesh(ringGeo, this.targetMat);
    this.targetMesh.position.y = TABLE_Y + 0.0022;
    scene.add(this.targetMesh);

    // 3) Pooled Bounce Ripples (10)
    this.ripples = [];
    const ripGeo = new THREE.RingGeometry(0.015, 0.028, 32);
    ripGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(ripGeo, new THREE.MeshBasicMaterial({
        color: 0x67e8f9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      m.position.y = TABLE_Y + 0.002;
      m.visible = false;
      scene.add(m);
      this.ripples.push({ mesh: m, age: 1, maxAge: 0.36 });
    }
    this.rippleIdx = 0;

    // 4) Pooled Impact Spark Particles (180)
    this.pCount = 180;
    this.pPos = new Float32Array(this.pCount * 3);
    this.pVel = new Float32Array(this.pCount * 3);
    this.pLife = new Float32Array(this.pCount);
    this.pMaxLife = new Float32Array(this.pCount);
    for (let i = 0; i < this.pCount; i++) this.pPos[i * 3 + 1] = -99;

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.pMat = new THREE.PointsMaterial({
      map: tex.sparkTex,
      color: 0xfde047,
      size: 0.048,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.particles = new THREE.Points(pGeo, this.pMat);
    this.particles.frustumCulled = false;
    scene.add(this.particles);
    this.pCursor = 0;

    // 5) Paddle Impact Shockwave Ring
    const swGeo = new THREE.RingGeometry(0.03, 0.055, 32);
    this.swMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    this.shockwave = new THREE.Mesh(swGeo, this.swMat);
    this.shockwave.visible = false;
    scene.add(this.shockwave);
    this.swAge = 1;

    // Scratch vectors
    this._dir = new THREE.Vector3();
    this._side = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
  }

  resetTrail(pos) {
    for (let i = 0; i < this.trailCount; i++) this.trailHistory[i].copy(pos);
  }

  spawnRipple(x, z, colorHex = 0x67e8f9) {
    const r = this.ripples[this.rippleIdx];
    this.rippleIdx = (this.rippleIdx + 1) % this.ripples.length;
    r.mesh.position.set(x, TABLE_Y + 0.002, z);
    r.mesh.scale.setScalar(1);
    r.mesh.material.color.setHex(colorHex);
    r.mesh.material.opacity = 0.85;
    r.mesh.visible = true;
    r.age = 0;
  }

  spawnSparks(pos, count, speed, colorHex = 0xfde047) {
    this.pMat.color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = this.pCursor;
      this.pCursor = (this.pCursor + 1) % this.pCount;
      this.pPos[idx * 3] = pos.x;
      this.pPos[idx * 3 + 1] = pos.y;
      this.pPos[idx * 3 + 2] = pos.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI;
      const s = speed * (0.4 + Math.random() * 0.9);
      this.pVel[idx * 3] = Math.cos(theta) * Math.cos(phi) * s;
      this.pVel[idx * 3 + 1] = Math.sin(phi) * s + 0.8;
      this.pVel[idx * 3 + 2] = Math.sin(theta) * Math.cos(phi) * s;
      this.pLife[idx] = 0;
      this.pMaxLife[idx] = 0.18 + Math.random() * 0.22;
    }
  }

  spawnShockwave(pos, isPlayer) {
    this.shockwave.position.copy(pos);
    this.shockwave.rotation.set(0, 0, 0);
    this.shockwave.scale.setScalar(0.8);
    this.shockwave.visible = true;
    this.swMat.color.setHex(isPlayer ? 0x67e8f9 : 0xf43f5e);
    this.swMat.opacity = 0.95;
    this.swAge = 0;
  }

  update(dt, ballPos, ballVel, spinVec, camPos, activeBall) {
    // Shift trail history
    if (activeBall) {
      for (let i = this.trailCount - 1; i > 0; i--) {
        this.trailHistory[i].copy(this.trailHistory[i - 1]);
      }
      this.trailHistory[0].copy(ballPos);
    }

    const spd = ballVel.length();
    const spinMag = spinVec.length();
    // Color shift by velocity & spin
    if (spd * KMH_DISPLAY_SCALE >= 112) {
      this.trailColor.setHex(0xfbbf24); // Hyper smash gold
    } else if (Math.abs(spinVec.y) > 45) {
      this.trailColor.setHex(0xc084fc); // Banana sidespin violet
    } else if (spinMag > 45) {
      this.trailColor.setHex(0x38bdf8); // Heavy spin cyan
    } else {
      this.trailColor.setHex(0xbae6fd); // Crisp rally ice
    }

    const halfBase = BALL_R * (spd * KMH_DISPLAY_SCALE > 110 ? 0.95 : 0.72);
    for (let i = 0; i < this.trailCount; i++) {
      const p = this.trailHistory[i];
      const next = this.trailHistory[Math.min(this.trailCount - 1, i + 1)];
      const prev = this.trailHistory[Math.max(0, i - 1)];
      this._dir.subVectors(prev, next);
      if (this._dir.lengthSq() < 1e-8) this._dir.set(0, 0, 1);
      else this._dir.normalize();

      // View-aligned ribbon width
      this._side.subVectors(camPos, p).cross(this._dir);
      if (this._side.lengthSq() < 1e-8) this._side.set(1, 0, 0);
      else this._side.normalize();

      const t = 1 - i / (this.trailCount - 1);
      const w = halfBase * t * t;
      const vIdx = i * 6;

      this.trailPos[vIdx]     = p.x - this._side.x * w;
      this.trailPos[vIdx + 1] = p.y - this._side.y * w;
      this.trailPos[vIdx + 2] = p.z - this._side.z * w;
      this.trailPos[vIdx + 3] = p.x + this._side.x * w;
      this.trailPos[vIdx + 4] = p.y + this._side.y * w;
      this.trailPos[vIdx + 5] = p.z + this._side.z * w;

      const fade = t * t * (activeBall ? Math.min(1, spd * 0.14) : 0);
      this.trailCol[vIdx]     = this.trailColor.r * fade;
      this.trailCol[vIdx + 1] = this.trailColor.g * fade;
      this.trailCol[vIdx + 2] = this.trailColor.b * fade;
      this.trailCol[vIdx + 3] = this.trailColor.r * fade;
      this.trailCol[vIdx + 4] = this.trailColor.g * fade;
      this.trailCol[vIdx + 5] = this.trailColor.b * fade;
    }
    this.trailMesh.geometry.attributes.position.needsUpdate = true;
    this.trailMesh.geometry.attributes.color.needsUpdate = true;

    // Contact shadow on table
    const overTable = Math.abs(ballPos.x) <= TABLE_HALF_W + 0.05 && Math.abs(ballPos.z) <= TABLE_HALF_L + 0.05 && ballPos.y >= TABLE_Y;
    this.shadowMesh.visible = overTable && activeBall;
    if (this.shadowMesh.visible) {
      const h = Math.max(0, ballPos.y - TABLE_Y);
      const scale = 1.0 + h * 1.4;
      this.shadowMesh.position.set(ballPos.x, TABLE_Y + 0.0015, ballPos.z);
      this.shadowMesh.scale.setScalar(scale);
      this.shadowMat.opacity = Math.max(0.08, 0.52 - h * 0.65);
    }

    // Ripples
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (!r.mesh.visible) continue;
      r.age += dt;
      const p = r.age / r.maxAge;
      if (p >= 1) {
        r.mesh.visible = false;
      } else {
        r.mesh.scale.setScalar(1 + p * 4.5);
        r.mesh.material.opacity = (1 - p) * 0.75;
      }
    }

    // Particles
    for (let i = 0; i < this.pCount; i++) {
      if (this.pPos[i * 3 + 1] < -50) continue;
      this.pLife[i] += dt;
      if (this.pLife[i] >= this.pMaxLife[i]) {
        this.pPos[i * 3 + 1] = -99;
      } else {
        this.pVel[i * 3 + 1] += GRAVITY * 0.45 * dt;
        this.pPos[i * 3]     += this.pVel[i * 3] * dt;
        this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt;
        this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
      }
    }
    this.particles.geometry.attributes.position.needsUpdate = true;

    // Shockwave
    if (this.shockwave.visible) {
      this.swAge += dt;
      const p = this.swAge / 0.24;
      if (p >= 1) {
        this.shockwave.visible = false;
      } else {
        this.shockwave.scale.setScalar(0.8 + p * 5.2);
        this.swMat.opacity = (1 - p) * 0.85;
      }
    }
  }
}
