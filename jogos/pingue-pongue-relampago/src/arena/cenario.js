// De Hyper Ping Pong, de Danji Tosaka (MIT). Partes do original, com textos em portugues. Licenca em /licencas.txt.
// A mesa, a rede, as raquetes, o telao e o ginasio.
import * as THREE from 'three';
import { NET_H, NET_HALF_W, NET_TOP, NET_W, TABLE_HALF_L, TABLE_HALF_W, TABLE_L, TABLE_THICK, TABLE_W, TABLE_Y } from './fisica.js';
import { makeCanvas } from './texturas.js';

export function createPaddleMesh(tex, isPlayer) {
  const group = new THREE.Group();

  // Pro teardrop blade shape (width 0.154, height 0.162)
  const bw = 0.077;
  const bh = 0.081;
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -bh);
  bladeShape.bezierCurveTo(bw * 0.72, -bh, bw, -bh * 0.45, bw, 0.008);
  bladeShape.bezierCurveTo(bw, bh * 0.75, bw * 0.52, bh, 0, bh);
  bladeShape.bezierCurveTo(-bw * 0.52, bh, -bw, bh * 0.75, -bw, 0.008);
  bladeShape.bezierCurveTo(-bw, -bh * 0.45, -bw * 0.72, -bh, 0, -bh);

  // 5-ply wood + carbon core
  const woodGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.006, bevelEnabled: false, curveSegments: 28 });
  woodGeo.translate(0, 0, -0.003);
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.edgeTex, roughness: 0.45, metalness: 0.1 });
  const woodMesh = new THREE.Mesh(woodGeo, woodMat);
  woodMesh.castShadow = true;
  group.add(woodMesh);

  // Red Forehand & Black Backhand Pips-in Rubbers
  const rubGeo = new THREE.ShapeGeometry(bladeShape, 28);
  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xd11926, roughness: 0.34, metalness: 0.02,
    clearcoat: 0.48, clearcoatRoughness: 0.24,
    bumpMap: tex.rubberBumpTex, bumpScale: 0.0008,
    transparent: isPlayer, opacity: 1.0
  });
  const blackMat = new THREE.MeshPhysicalMaterial({
    color: 0x15181e, roughness: 0.32, metalness: 0.04,
    clearcoat: 0.52, clearcoatRoughness: 0.22,
    bumpMap: tex.rubberBumpTex, bumpScale: 0.0008,
    transparent: isPlayer, opacity: 1.0
  });

  // Player faces -Z (red forehand on -Z, black on +Z); AI faces +Z (red on +Z, black on -Z)
  const frontMesh = new THREE.Mesh(rubGeo, redMat);
  frontMesh.position.z = isPlayer ? -0.0038 : 0.0038;
  frontMesh.rotation.y = isPlayer ? Math.PI : 0;
  frontMesh.castShadow = true;
  group.add(frontMesh);

  const backMesh = new THREE.Mesh(rubGeo, blackMat);
  backMesh.position.z = isPlayer ? 0.0038 : -0.0038;
  backMesh.rotation.y = isPlayer ? 0 : Math.PI;
  backMesh.castShadow = true;
  group.add(backMesh);

  // Flared Ergonomic Handle
  const handleGeo = new THREE.CylinderGeometry(0.0135, 0.0185, 0.102, 16);
  handleGeo.scale(1.15, 1, 0.72);
  const handleMat = new THREE.MeshStandardMaterial({ map: tex.handleTex, roughness: 0.42, metalness: 0.05 });
  const handleMesh = new THREE.Mesh(handleGeo, handleMat);
  handleMesh.position.y = -bh - 0.042;
  handleMesh.castShadow = true;
  group.add(handleMesh);

  // Metallic handle butt-cap emblem
  const capGeo = new THREE.CylinderGeometry(0.0188, 0.0188, 0.005, 16);
  capGeo.scale(1.15, 1, 0.72);
  const capMat = new THREE.MeshStandardMaterial({ color: isPlayer ? 0x38bdf8 : 0xf43f5e, metalness: 0.85, roughness: 0.2 });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = -bh - 0.094;
  group.add(cap);

  group.userData = { redMat, blackMat };
  return group;
}

export class LiveJumbotron {
  constructor() {
    const [c, ctx] = makeCanvas(1024, 256);
    this.canvas = c;
    this.ctx = ctx;
    this.texture = new THREE.CanvasTexture(c);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.lastKey = '';
  }

  update(pScore, aScore, pSets, aSets, rally, peakKmh, modeLabel) {
    const key = `${pScore}|${aScore}|${pSets}|${aSets}|${rally}|${Math.round(peakKmh)}|${modeLabel}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const ctx = this.ctx;
    ctx.fillStyle = '#050a16';
    ctx.fillRect(0, 0, 1024, 256);

    // Subtle scanlines & border
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 1008, 240);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (let y = 16; y < 240; y += 8) ctx.fillRect(12, y, 1000, 2);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 22px Inter, Arial, sans-serif';
    ctx.fillText(`ARENA DO CLUBE  •  ${modeLabel}  •  MÁXIMA ${Math.round(peakKmh)} KM/H`, 512, 48);

    // Scores
    ctx.fillStyle = '#67e8f9';
    ctx.font = '800 28px Inter, Arial, sans-serif';
    ctx.fillText(`VOCÊ (SETS ${pSets})`, 230, 105);
    ctx.fillStyle = '#fda4af';
    ctx.fillText(`ADVERSÁRIO (SETS ${aSets})`, 794, 105);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 104px Inter, Arial, sans-serif';
    ctx.fillText(String(pScore).padStart(2, '0'), 230, 208);
    ctx.fillText(String(aScore).padStart(2, '0'), 794, 208);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 32px Inter, Arial, sans-serif';
    ctx.fillText('RALI', 512, 134);
    ctx.font = '900 66px Inter, Arial, sans-serif';
    ctx.fillText(String(rally), 512, 204);

    this.texture.needsUpdate = true;
  }
}

export function buildArenaScene(scene, tex, jumbotron) {
  // ---- Table Assembly ----
  const tableGroup = new THREE.Group();

  // Top slab: BoxGeometry(width=1.525, thick=0.032, length=2.74)
  // Note: BoxGeometry +X/-X (right/left) uses width, +Z/-Z uses length. Our tabletop texture is 2048x1024 (U=length along X on canvas, V=width),
  // so rotate UV or swap dimensions? Easier: build slab with rotated top or simply swap canvas UV via plane/box material rotation!
  const topSlabMat = new THREE.MeshStandardMaterial({
    map: tex.tableColorTex,
    roughnessMap: tex.tableRoughTex,
    bumpMap: tex.tableRoughTex,
    bumpScale: 0.0005,
    roughness: 0.88,
    metalness: 0.04,
  });
  // Rotate texture 90 deg so 2048px length runs along Z!
  tex.tableColorTex.center.set(0.5, 0.5);
  tex.tableColorTex.rotation = Math.PI / 2;
  tex.tableRoughTex.center.set(0.5, 0.5);
  tex.tableRoughTex.rotation = Math.PI / 2;

  const sideMat = new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.45, metalness: 0.4 });
  const slabGeo = new THREE.BoxGeometry(TABLE_W, TABLE_THICK, TABLE_L);
  const slab = new THREE.Mesh(slabGeo, [sideMat, sideMat, topSlabMat, sideMat, sideMat, sideMat]);
  slab.position.y = TABLE_Y - TABLE_THICK * 0.5;
  slab.receiveShadow = true;
  slab.castShadow = true;
  tableGroup.add(slab);

  // Brushed gunmetal apron frame + molded corner bumpers
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 });
  const apronH = 0.055;
  const apronThick = 0.022;
  const longApronGeo = new THREE.BoxGeometry(apronThick, apronH, TABLE_L - 0.04);
  [-TABLE_HALF_W + 0.025, TABLE_HALF_W - 0.025].forEach(x => {
    const m = new THREE.Mesh(longApronGeo, frameMat);
    m.position.set(x, TABLE_Y - TABLE_THICK - apronH * 0.5, 0);
    m.castShadow = true;
    tableGroup.add(m);
  });
  const shortApronGeo = new THREE.BoxGeometry(TABLE_W - 0.04, apronH, apronThick);
  [-TABLE_HALF_L + 0.025, TABLE_HALF_L - 0.025].forEach(z => {
    const m = new THREE.Mesh(shortApronGeo, frameMat);
    m.position.set(0, TABLE_Y - TABLE_THICK - apronH * 0.5, z);
    m.castShadow = true;
    tableGroup.add(m);
  });

  // Reactive Emissive Under-Rim LED Strip
  const tableLedMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9, emissive: 0x0ea5e9, emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.1
  });
  const ledLongGeo = new THREE.BoxGeometry(0.008, 0.009, TABLE_L - 0.02);
  [-TABLE_HALF_W + 0.004, TABLE_HALF_W - 0.004].forEach(x => {
    const l = new THREE.Mesh(ledLongGeo, tableLedMat);
    l.position.set(x, TABLE_Y - TABLE_THICK - 0.006, 0);
    tableGroup.add(l);
  });
  const ledShortGeo = new THREE.BoxGeometry(TABLE_W - 0.02, 0.009, 0.008);
  [-TABLE_HALF_L + 0.004, TABLE_HALF_L - 0.004].forEach(z => {
    const l = new THREE.Mesh(ledShortGeo, tableLedMat);
    l.position.set(0, TABLE_Y - TABLE_THICK - 0.006, z);
    tableGroup.add(l);
  });

  // Undercarriage Legs, Cross-Braces & Caster Wheels
  const legMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.85 });
  const legGeo = new THREE.BoxGeometry(0.048, TABLE_Y - TABLE_THICK - 0.04, 0.048);
  const wheelGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.024, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.2 });

  const legCoords = [
    [-0.58, -1.08], [0.58, -1.08], [-0.58, 1.08], [0.58, 1.08],
    [-0.45, -0.18], [0.45, -0.18], [-0.45, 0.18], [0.45, 0.18]
  ];
  legCoords.forEach(([lx, lz], idx) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, (TABLE_Y - TABLE_THICK) * 0.5, lz);
    leg.castShadow = true;
    tableGroup.add(leg);

    if (idx >= 4) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(lx, 0.038, lz);
      tableGroup.add(w);
    }
  });

  // Horizontal base rails
  const railGeo = new THREE.BoxGeometry(1.16, 0.032, 0.032);
  [-1.08, 1.08].forEach(z => {
    const r = new THREE.Mesh(railGeo, legMat);
    r.position.set(0, 0.18, z);
    tableGroup.add(r);
  });

  scene.add(tableGroup);

  // ---- Dynamic Cloth-Ripple Net Assembly ----
  const postMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.88, roughness: 0.22 });
  const postGeo = new THREE.CylinderGeometry(0.009, 0.011, NET_H + 0.055, 16);
  const clampGeo = new THREE.BoxGeometry(0.038, 0.055, 0.055);
  [-NET_HALF_W, NET_HALF_W].forEach(nx => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(nx, TABLE_Y + (NET_H + 0.055) * 0.5 - 0.035, 0);
    post.castShadow = true;
    scene.add(post);

    const clamp = new THREE.Mesh(clampGeo, frameMat);
    clamp.position.set(nx, TABLE_Y - 0.015, 0);
    scene.add(clamp);
  });

  const netGeo = new THREE.PlaneGeometry(NET_W, NET_H, 48, 10);
  const netBasePos = new Float32Array(netGeo.attributes.position.array);
  const netMat = new THREE.MeshStandardMaterial({
    map: tex.netTex,
    alphaTest: 0.18,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.05,
  });
  const netMesh = new THREE.Mesh(netGeo, netMat);
  netMesh.position.set(0, TABLE_Y + NET_H * 0.5, 0);
  netMesh.castShadow = true;
  scene.add(netMesh);

  // ---- Court Floor & Arena Surround ----
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.floorTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Court painted boundary lines
  const courtLineMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const addFloorLine = (w, l, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), courtLineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.002, z);
    scene.add(m);
  };
  addFloorLine(6.4, 0.04, 0, -5.0);
  addFloorLine(6.4, 0.04, 0, 5.0);
  addFloorLine(0.04, 10.0, -3.2, 0);
  addFloorLine(0.04, 10.0, 3.2, 0);

  // Perimeter LED Barriers
  const barrierBodyMat = new THREE.MeshStandardMaterial({ color: 0x090f1d, roughness: 0.45, metalness: 0.5 });
  const barrierLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.25, roughness: 0.25
  });

  const addBarrier = (w, x, z, ry) => {
    const bg = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, 0.08), barrierBodyMat);
    panel.position.y = 0.36;
    panel.castShadow = true;
    panel.receiveShadow = true;
    bg.add(panel);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.045, 0.09), barrierLedMat);
    strip.position.y = 0.62;
    bg.add(strip);

    bg.position.set(x, 0, z);
    bg.rotation.y = ry;
    scene.add(bg);
  };
  addBarrier(7.2, 0, -4.6, 0);
  addBarrier(7.2, 0, 4.6, 0);
  addBarrier(9.1, -3.65, 0, Math.PI / 2);
  addBarrier(9.1, 3.65, 0, Math.PI / 2);

  // Physical 3D Jumbotron behind AI side
  const jumboGroup = new THREE.Group();
  const jumboFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.05, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 })
  );
  jumboGroup.add(jumboFrame);

  const jumboScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.62, 0.90),
    new THREE.MeshBasicMaterial({ map: jumbotron.texture })
  );
  jumboScreen.position.z = 0.085;
  jumboGroup.add(jumboScreen);

  // Suspension cables
  [-1.5, 1.5].forEach(cx => {
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 2.2, 8),
      postMat
    );
    cable.position.set(cx, 1.6, 0);
    jumboGroup.add(cable);
  });
  jumboGroup.position.set(0, 1.82, -5.2);
  scene.add(jumboGroup);

  // Overhead Aluminum Space-Frame Truss & Stadium Light Fixtures + Soft Volumetric Cones
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
  const truss = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.22), trussMat);
  truss.position.set(0, 4.15, 0);
  scene.add(truss);

  const [vc, vctx] = makeCanvas(64, 256);
  const vgrad = vctx.createLinearGradient(0, 0, 0, 256);
  vgrad.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
  vgrad.addColorStop(0.55, 'rgba(125, 211, 252, 0.05)');
  vgrad.addColorStop(1, 'rgba(125, 211, 252, 0.0)');
  vctx.fillStyle = vgrad;
  vctx.fillRect(0, 0, 64, 256);
  const volTex = new THREE.CanvasTexture(vc);

  const emitterMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
  const coneMat = new THREE.MeshBasicMaterial({
    map: volTex,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  [-1.2, 1.2].forEach(lx => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.10, 0.42), frameMat);
    housing.position.set(lx, 4.02, 0);
    scene.add(housing);

    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.36), emitterMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 3.965, 0);
    scene.add(lens);

    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 2.55, 4.6, 28, 1, true), coneMat);
    cone.position.set(lx, 2.30, 0);
    scene.add(cone);
  });

  // Distant tier backdrop silhouettes (adds deep stadium scale without clutter)
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x060a14, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 1.2), tierMat);
    tier.position.set(0, 0.6 + i * 0.9, -7.2 - i * 1.4);
    scene.add(tier);
  }

  // Ambient Drifting Arena Dust Motes
  const moteCount = 180;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 8;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 3.8;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 9;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    map: tex.sparkTex,
    color: 0xbae6fd,
    size: 0.032,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  scene.add(motes);

  return { netMesh, netBasePos, tableLedMat, barrierLedMat, motes };
}
