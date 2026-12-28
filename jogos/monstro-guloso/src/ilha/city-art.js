import * as T from 'three'
import { ball, flushBatch, batch, box, bake, group, hoop, instance, mesh, plain, stroke, tube } from './mesh.js'
import { plazaRadius } from './challenges.js'

export function fountain(root) {
  tube(root, 0x7056c6, 0, 0.16, 0, plazaRadius, 0.32, plazaRadius, 32)
  tube(root, 0x2adcfb, 0, 0.38, 0, 2, 0.22, 2, 32)
  hoop(root, 0xffefbd, 0, 0.47, 0, 2, 0.145, 32).rotation.x = Math.PI / 2
  tube(root, 0xffb627, 0, 0.9, 0, 0.42, 1, 0.28)
  tube(root, 0xffeb97, 0, 1.47, 0, 0.46, 0.34, 1)
  tube(root, 0x23daff, 0, 1.66, 0, 0.93, 0.08)
  ball(root, 0x75f9ff, 0, 1.97, 0, 0.15, 0.49, 0.15)
  ball(root, 0xffb600, 0, 2.63, 0, 0.36)
  for (let i = 0; i < 6; i++) {
    const jet = group(root)
    jet.rotation.y = Math.PI * i / 3
    stroke(jet, 0x82faff, 0.075, [[0,1.8,0], [0.6,2.06,0], [1,1.88,0], [1.34,1.24,0], [1.52,0.5,0]])
    ball(jet, 0xe4ffff, 1.52, 0.53, 0, 0.29, 0.11, 0.24)
  }
}

function crosswalk(root) {
  for (let i = -4; i <= 4; i++) box(root, 0xffffff, 0, 0.04, i * 0.82, 3.4, 0.04, 0.46)
  for (const side of [-1, 1]) box(root, 0xffd127, side * 2, 0.04, 0, 0.12, 0.04, 7.5)
}

function shortcuts(root) {
  for (const sign of [-1, 1]) {
    const strip = group(root, sign * 10.5, 0.04, sign * 10.5)
    strip.rotation.y = -Math.PI / 4
    box(strip, 0x267daa, 0, 0, 0, 3.45, 0.06, 22)
    for (const edge of [-1, 1])
      box(strip, 0x54f8ed, edge * 1.65, 0.04, 0, 0.13, 0.04, 22)
    for (let i = -4; i <= 4; i++)
      box(strip, 0xffdf58, 0, 0.04, i * 2.4, 0.52, 0.04, 0.52).rotation.y = Math.PI / 4
  }
}

export function cityArt(parent, mat) {
  const sets = new Map()
  const marks = batch(parent, new T.RingGeometry(0.79, 1, 24), plain(0xffffff), 128, false)
  return (run, t, quiet) => {
    const id = run.challenge?.id
    const build = { 1: crosswalk, 2: fountain, 5: shortcuts }[id]
    if (build && !sets.has(id)) sets.set(id, mesh(parent, bake(build), mat))
    for (const [key, obj] of sets) obj.visible = id === key
    marks.visible = false
    marks.count = 0
    if (!run.challenge || run.finish || (id === 3 && run.level < 2)) return
    marks.material.color.set(run.challenge.color)
    for (const item of run.items) {
      if (!item.marked || item.hidden || item.state) continue
      const size = item.pad ? 1.65 : id >= 6 ? item.s*0.82 : id === 3 ? 1.63 : id === 4 ? 0.59 : 0.78
      const pulse = quiet ? 1 : 1 + 0.065 * Math.sin(t * 5 + item.phase)
      instance(marks, item.x, 0.105, item.z, size * pulse, -Math.PI / 2)
    }
    flushBatch(marks)
  }
}
