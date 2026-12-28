// Stable IDs must keep their positions in the chapter's six-bit save mask.
export const city = [
  { id: 0, name: 'Corner Café', art: 'donut', goal: 'Eat 8 donuts', tip: 'Follow the pink trail', seconds: 35, target: 8, color: '#ffaece' },
  { id: 1, name: 'Side Street', art: 'cab', goal: 'Reach size 2', tip: 'Dodge the taxi', seconds: 30, target: 7, color: '#ffe176' },
  { id: 2, name: 'Pizza Plaza', art: 'pizza', goal: 'Eat 12 slices', tip: 'Circle the fountain', seconds: 35, target: 12, color: '#ffbd77' },
  { id: 3, name: 'Rush Hour', art: 'corvette', goal: 'Eat 3 cars', tip: 'Grow to size 3 first', seconds: 45, target: 3, color: '#91e5fb' },
  { id: 4, name: 'Double Dash', art: 'fries', goal: '5 dash bites', tip: 'Aim down a row. Dash!', seconds: 40, target: 5, color: '#c8b1ff' },
  { id: 5, name: 'Burger Break', art: 'mega', goal: 'Catch the burger!', tip: 'Grow to size 6', seconds: 50, target: 6, color: '#b0f67d', chaseMass: 830 },
]
export const chapters = [
  { name: 'Snack City', badge: 'City champ', art: 'cab', tone: '#ffb2ca' },
  { name: 'Coral Coast', badge: 'Beach star', art: 'shell', tone: '#80ece1' },
  { name: 'Toy Box', badge: 'Toy master', art: 'toyRocket', tone: '#ffcf67' },
  { name: 'Cloud Kitchen', badge: 'Sky chef', art: 'pancake', tone: '#bcadff' },
  { name: 'Dino Valley', badge: 'Dino king', art: 'dinoDonut', tone: '#abef78' },
]

const trails = [

  { name: 'Coral Pier', art: 'strawberry', label: 'Berries', goal: 'Eat 10 berries', tip: 'Watch the foam', seconds: 35, target: 10, color: '#7cf1f5' },
  { name: 'Sandcastles', art: 'castle', label: 'Castles', goal: 'Smash 4 castles', tip: 'Eat berries to grow', seconds: 40, target: 4, color: '#ffcc7a' },
  { name: 'Shell Trail', art: 'shell', label: 'Shells', goal: 'Get 8 shells', tip: 'Zigzag along the shore', seconds: 35, target: 8, color: '#fdacc9' },
  { name: 'Crab Crossing', art: 'melon', label: 'Melons', goal: 'Eat 6 melons', tip: 'Wait for the crabs', seconds: 40, target: 6, color: '#96e997' },
  { name: 'Boardwalk', art: 'strawberry', label: 'Combo', goal: 'Chain 15 bites', tip: 'Keep eating!', seconds: 40, target: 15, color: '#9ccaff', combo: true },
  { name: 'Coconut Cove', art: 'coconut', label: '', goal: 'Catch the coconut', tip: 'Cut across the pier', seconds: 50, target: 1, color: '#ffeb86', boss: 'coconut' },

  { name: 'Toy Town', art: 'block', label: 'Blocks', goal: 'Eat 12 blocks', tip: 'Follow the ramps', seconds: 35, target: 12, color: '#ffcc7a' },
  { name: 'Marble Run', art: 'marble', label: 'Marbles', goal: 'Catch 5 marbles', tip: 'Cut across the loops', seconds: 35, target: 5, color: '#fdacc9' },
  { name: 'Spring Street', art: 'springPad', label: 'Springs', goal: 'Hit 3 springs', tip: 'Hit each star once', seconds: 35, target: 3, color: '#96e997', pads: true },
  { name: 'Train Table', art: 'wheel', label: 'Wheels', goal: 'Eat 10 wheels', tip: 'Red lights mean train!', seconds: 40, target: 10, color: '#9ccaff' },
  { name: 'Brick Maze', art: 'brickWall', label: 'Size', goal: 'Reach size 4', tip: 'Grow to eat walls', seconds: 45, target: 4, color: '#ffeb86', grow: true },
  { name: 'Rocket Room', art: 'toyRocket', label: '', goal: 'Catch the rocket', tip: 'Bounce over the rails', seconds: 55, target: 1, color: '#7cf1f5', boss: 'toyRocket' },

  { name: 'Cloud Kitchen', art: 'pancake', label: 'Pancakes', goal: 'Eat 10 pancakes', tip: 'Watch the windsocks', seconds: 35, target: 10, color: '#fdacc9' },
  { name: 'Syrup Street', art: 'waffle', label: 'Waffles', goal: 'Eat 8 waffles', tip: 'Dash through syrup', seconds: 35, target: 8, color: '#96e997' },
  { name: 'Butter Bounce', art: 'butter', label: 'Jumps', goal: 'Land 4 jumps', tip: 'Land on each lit cloud', seconds: 40, target: 4, color: '#9ccaff', pads: true },
  { name: 'Balloon Café', art: 'balloon', label: 'Balloons', goal: 'Pop 7 balloons', tip: 'Follow the drifting lanes', seconds: 40, target: 7, color: '#ffeb86' },
  { name: 'Rainbow Run', art: 'waffle', label: 'Combo', goal: 'Chain 20 bites', tip: 'Follow the rainbow', seconds: 45, target: 20, color: '#7cf1f5', combo: true },
  { name: 'Sky Bakery', art: 'croissant', label: '', goal: 'Catch the croissant', tip: 'Cut the windy corners', seconds: 55, target: 1, color: '#ffcc7a', boss: 'croissant' },

  { name: 'Dino Valley', art: 'egg', label: 'Eggs', goal: 'Eat 15 eggs', tip: 'Watch for big footprints', seconds: 35, target: 15, color: '#96e997' },
  { name: 'Fossil Falls', art: 'fossil', label: 'Fossils', goal: 'Get 6 fossils', tip: 'Stomps uncover bones', seconds: 40, target: 6, color: '#9ccaff' },
  { name: 'Lava Loop', art: 'pepper', label: 'Peppers', goal: 'Eat 4 big peppers', tip: 'Follow the cool stones', seconds: 45, target: 4, color: '#ffeb86' },
  { name: 'Boulder Bowl', art: 'boulder', label: 'Rocks', goal: 'Smash 5 rocks', tip: 'Eat eggs to grow', seconds: 45, target: 5, color: '#7cf1f5' },
  { name: 'Stampede', art: 'egg', label: 'Size', goal: 'Reach size 5', tip: 'Eat eggs, then rocks', seconds: 50, target: 5, color: '#ffcc7a', grow: true },
  { name: 'Volcano Feast', art: 'dinoDonut', label: '', goal: 'Catch the dino donut', tip: 'Take the gold shortcuts', seconds: 60, target: 1, color: '#fdacc9', boss: 'dinoDonut' },
]

export const challenges = [...city, ...trails.map((stage, i) => ({ ...stage, id: i + 6 }))]
export const allStars = p => p.cityStars | (p.trailStars << 6)
export const crowned = p => allStars(p) === (1 << challenges.length) - 1
export const cityCount = mask => city.filter(c => mask & (1 << c.id)).length
export const chapterCount = (mask, index) => cityCount(mask >>> (6 * index))
export function available(mask, id) {
  const index = Math.floor(id / 6)
  return Number.isInteger(id) && !!challenges[id] &&
    (!index || chapterCount(mask, index - 1) >= 4) &&
    (id % 6 !== 5 || chapterCount(mask, index) >= 4)
}
export function nextStage(mask, id) {
  // Finish a chapter before moving on, even if the player picked the finale early.
  const start = id - id % 6
  for (let i = 1; i < challenges.length; i++) {
    const index = (start + (i < 6 ? (id + i) % 6 : i)) % challenges.length
    if (index !== id && available(mask, index) && !(mask & (1 << index))) return index
  }
  return null
}

export const car = item => ['cab', 'mini', 'corvette'].includes(item.kind)
export const plazaRadius = 2.15

// Keep the surrounding shops as landmarks, but author the playable lanes for each lesson.
export function cityRoute(id, items, food, put) {
  const keep = items.filter(item => {
    const { x, z, tier } = item
    if (id === 5) {
      const alley = Math.abs(Math.abs(x + z) - 21) < 5 && Math.max(Math.abs(x), Math.abs(z)) < 18
      return !alley || tier < 2
    }
    if (id === 3) return true
    if (id === 2 && Math.hypot(x, z) < 6.4) return false
    return tier >= 2 && !car(item)
  })
  items.length = 0
  for (const item of keep) {
    item.id = items.length
    items.push(item)
    if (id === 3 && car(item)) item.marked = true
  }
  function snack(x, z, kind) {
    const item = food(x, z, kind)
    item.marked = true
    item.s *= 1.13
    return item
  }
  if (id === 0) {
    for (const sign of [-1, 1]) {
      for (let i = 1; i <= 6; i++)
        snack(sign * 1.36 * Math.sin(i * 1.05), sign * i * 3.45, 'donut')
      for (const turn of [-1, 1])
        for (let i = 1; i <= 5; i++)
          snack(turn * i * 3.35, sign * (21 + Math.sin(i)), 'donut')
    }
  } else if (id === 1) {
    const taxi = put('cab', -3.25, -1.55, 2, 1.18, 1.41, Math.PI / 2)
    taxi.dx = 2.8
    for (let i = 0; i < 12; i++)
      snack(Math.sin(i * 0.86) * 1.35, -3.7 - i * 1.85, ['burger', 'soda', 'fries'][i % 3])
  } else if (id === 2) {
    for (let i = 0; i < 18; i++) {
      const angle = Math.PI * i / 9
      snack(Math.sin(angle) * 3.84, Math.cos(angle) * 3.84, 'pizza').angle = -angle
    }
  } else if (id === 4) {
    // Space the groups far enough apart to teach aiming a second dash.
    for (const sign of [-1, 1])
      for (const [lane, offset] of [[0, 3], [1.7, 15], [-1.7, 26]])
        for (let i = 0; i < 3; i++)
          snack(lane * sign, sign * (offset + i * 1.4), sign > 0 ? 'fries' : 'burger').refill = true
    for (const x of [-21, 21])
      for (let i = -10; i <= 10; i++) snack(x, i * 2.2, 'fries').refill = true
  } else if (id === 5) {
    for (const sign of [-1, 1])
      for (let i = 4; i <= 17; i += 2)
        food(sign * i, sign * (21 - i), 'burger')
  }
}

export function countGoal(run, item) {
  switch (run.challenge.id) {
    case 0: return run.score + Number(item.kind === 'donut')
    case 1: return run.level >= 1 ? 7 : Math.floor(run.mass)
    case 2: return run.score + Number(item.kind === 'pizza')
    case 3: return run.score + Number(car(item))
    case 4: return run.dashBites
    case 5: return run.level
    default:
      if (run.challenge.grow) return run.level + 1
      if (run.challenge.combo) return run.chain
      return run.score + Number(item.kind === run.challenge.art && !run.challenge.pads)
  }
}

export function objective(run) {
  const { id, target, goal } = run.challenge
  if (id === 1) return 'Size 2 · ' + run.score + '/7'
  if (id === 5) return run.boss ? goal : 'Grow to size 6'
  if (run.challenge.boss) return goal
  if (id >= 6) return run.challenge.label + ' · ' + run.score + '/' + target
  return ['Donuts', '', 'Slices', 'Cars', 'Dash bites'][id] + ' · ' + run.score + '/' + target
}
