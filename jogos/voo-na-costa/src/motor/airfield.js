// A pista do fim da costa, que aparece como cenario. O pouso do original saiu: aqui so se voa.
export const field = { x: -1125, waterX: -854, north: 20140, length: 1340, elevation: 4.2, width: 56 }
export const gearHeight = (plane) =>
  ({ kestrel: 1.35, vector: 1.98, finch: 1.31, moth: 1.52, marlin: 2.26 })[plane.id]
export const onIsland = (x, z) =>
  x > field.x - 106 && x < field.x + 166 && -z >= field.north - 39 && -z < field.north + field.length + 40
/** O jato voa com as rodas recolhidas. */
export const gearDown = (s) => s.plane.id !== 'vector'
