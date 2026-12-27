import { treeLayout } from './groves.js';

// Bucket the visible trunks once by 8 m strips across the apron. Overlap
// adjacent strips by one metre so a bough can reach across the boundary.
let strips;
function indexTrees() {
  strips = [];
  for (const tree of treeLayout()) {
    for (let row = (tree.d - 1) >> 3; row <= (tree.d + 1) >> 3; row++)
      (strips[row] ??= []).push(tree);
  }
}

export function brushContact(s) {
  if (s.d < 730 || s.speed < 1.5) return;
  if (!strips) indexTrees();
  const trees = strips[s.d >> 3];
  if (!trees) return;
  for (const tree of trees) {
    const dx = tree.x - s.x, dd = tree.d - s.d;
    const radius = .24 + .16 * Math.min(tree.h, 3.2);
    if (dx * dx + dd * dd >= radius * radius || s.y >= tree.y + tree.h * .92) continue;
    // The rider has just entered the branches. Project to the nearest
    // approach so a direct hit feels stronger than a glancing touch.
    const speed2 = s.vx ** 2 + s.vd ** 2;
    const t = Math.min(.12, Math.max(0, (s.vx * dx + s.vd * dd) / Math.max(.01, speed2)));
    const miss2 = (dx - s.vx * t) ** 2 + (dd - s.vd * t) ** 2;
    const hit = (1 - miss2 / (radius * radius)) * Math.min(1, tree.h / 2, s.speed / 9);
    return { hit, h: tree.h, side: dx < 0 ? -1 : 1, treeX: tree.x, treeD: tree.d };
  }
}
