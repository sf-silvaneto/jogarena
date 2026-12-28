import { Plane, Raycaster, Vector3 } from 'three'

const ground = new Plane(new Vector3(0, 1, 0), 0)

// Pick once, before the follow camera pans or zooms in response to movement.
export function groundPoint(camera, bounds, x, y) {
  const raycaster = new Raycaster()
  raycaster.setFromCamera({
    x: ((x - bounds.left) / bounds.width) * 2 - 1,
    y: 1 - ((y - bounds.top) / bounds.height) * 2,
  }, camera)
  return raycaster.ray.intersectPlane(ground, new Vector3())
}

export function beginSteering(e) {
  const mouse = e.pointerType === 'mouse'
  return {
    id: e.pointerId, mouse,
    x: e.clientX, y: e.clientY, dragging: false,
    tapUntil: e.timeStamp + (mouse ? 180 : 350),
  }
}

// Once the finger leaves the dead zone it stays a drag, even on a return to center.
export function updateSteering(stick, e) {
  const distance = Math.hypot(e.clientX - stick.x, e.clientY - stick.y)
  if (distance > (stick.mouse ? 4 : 9)) stick.dragging = true
}

export function isTap(stick, e) {
  if (e.type !== 'pointerup' || e.pointerId !== stick.id) return false
  updateSteering(stick, e)
  return !stick.dragging && e.timeStamp < stick.tapUntil
}
