import { bake, group, ball, tube, box, hoop, stroke } from './mesh.js'
const red = 0xff324c, gold = 0xffbd18, cream = 0xfff1c9, blue = 0x3680ff, green = 0x65cf31
const ink = 0x38234f, pink = 0xff69c5, white = 0xffffff
const sides = [-1,1]

function eyes(p,y,z,d) {
  for (const s of sides) {
    ball(p,ink,s*d,y,z,0.047,0.069,0.042)
    ball(p,white,s*d+0.015,y+0.026,z+0.03,0.017)
  }
}

function strawberry(p) {
  ball(p,red,0,0.47,0,0.44,0.41,0.44)
  tube(p,red,0,0.17,0,0.09,0.4,0.414)
  for (let i=0;i<6;i++) {
    const leaf = group(p)
    leaf.rotation.y = i*Math.PI/3
    ball(leaf,green,0,0.84,0.19,0.105,0.068,0.21).rotation.x = 0.19
    ball(leaf,cream,0,0.52,0.428,0.032,0.059,0.026)
    ball(leaf,gold,0,0.29,0.356,0.027,0.049,0.032)
  }
  tube(p,0x218537,0,0.94,0,0.045,0.23).rotation.z = 0.42
}

function castle(p) {
  box(p,0xffaf41,0,0.32,0,1.14,0.64,0.91,0.07)
  for (const x of sides) for (const z of sides) {
    tube(p,0xffcf69,x*0.47,0.43,z*0.39,0.23,0.86,0.18)
    tube(p,cream,x*0.47,0.85,z*0.39,0.22,0.13)
    tube(p,red,x*0.47,1.06,z*0.39,0.23,0.31,0.02)
  }
  ball(p,0x9a5628,0,0.12,0.47,0.16,0.28,0.023)
  tube(p,ink,0,1.08,0,0.028,0.98)
  box(p,red,0.21,1.45,0,0.42,0.23,0.054)
}

function shell(p) {
  for (let i=-3;i<=3;i++) {
    const rib = group(p,0,0.12,0)
    rib.rotation.z = i*0.317
    ball(rib,i%2 ? 0xff6da1 : 0xffacc9,0,0.37,0,0.153,0.42,0.16)
    ball(rib,cream,0,0.741,0,0.107,0.069,0.109)
  }
  ball(p,white,0,0.16,0.175,0.15)
}

function coconut(p) {
  ball(p,0x944625,0,0.39,0,0.49,0.423,0.49)
  tube(p,cream,0,0.68,0,0.407,0.09,0.394)
  tube(p,0x71e9fa,0,0.73,0,0.31,0.018)
  stroke(p,red,0.041,[[0.09,0.7,0],[0.24,1.06,0],[0.41,1.12,0]])
  ball(p,green,-0.23,0.83,0,0.205,0.045,0.09).rotation.z = -0.79
  eyes(p,0.44,0.46,0.16)
}

function block(p,color=red) {
  box(p,color,0,0.33,0,0.92,0.64,0.87,0.065)
  for (const i of sides) for (const j of sides) tube(p,color,i*0.23,0.71,j*0.219,0.149,0.15)
}
function brickWall(p) {
  block(p,blue)
  block(group(p,0,0.68,0),gold)
}
function marble(p) {
  ball(p,0x2665ec,0,0.49,0,0.49)
  const stripe = group(p,0,0.49,0)
  stripe.rotation.z = 0.68
  for (const s of sides) hoop(stripe,s>0 ? 0x54ffff : pink,0,0.098*s,0,0.451,0.056).rotation.x = Math.PI/2
  ball(p,white,-0.21,0.79,0.31,0.105,0.09,0.08)
}
function springPad(p) {
  tube(p,ink,0,0.1,0,0.62,0.2)
  for (let i=0;i<3;i++) hoop(p,0x39deee,0,0.22+i*0.13,0,0.38,0.075).rotation.x = Math.PI/2
  tube(p,red,0,0.61,0,0.65,0.19)
  for (let i=0;i<5;i++) {
    const ray = group(p,0,0.73,0)
    ray.rotation.y = 2*Math.PI*i/5
    ball(ray,gold,0,0,0.161,0.114,0.053,0.28)
  }
}
function wheel(p) {
  hoop(p,ink,0,0.51,0,0.34,0.17)
  tube(p,gold,0,0.51,0,0.23,0.23).rotation.x = Math.PI/2
  ball(p,red,0,0.51,0.12,0.118)
}
function toyRocket(p) {
  ball(p,cream,0,0.64,0,0.34,0.61,0.34)
  tube(p,red,0,1.16,0,0.32,0.49,0.03)
  ball(p,blue,0,0.73,0.305,0.18,0.18,0.07)
  for (const s of sides) ball(p,red,0.316*s,0.3,0,0.12,0.31,0.1).rotation.z = 0.5*s
  tube(p,gold,0,0.05,0,0.04,0.48,0.22)
}
function pancake(p) {
  for (let i=0;i<3;i++) {
    tube(p,0xffc469,0,0.104+i*0.185,0,0.557,0.158,0.53,24)
    tube(p,0xbf5720,0,0.193+i*0.185,0,0.53,0.04,0.55,24)
  }
  tube(p,0xff8a19,0,0.59,0,0.42,0.03)
  box(p,0xffea5b,0,0.66,0,0.37,0.12,0.32,0.042).rotation.y = 0.5
}
function waffle(p) {
  box(p,0xc5681c,0,0.19,0,1,0.25,1,0.09)
  for (let i=-2;i<=2;i++) {
    box(p,0xffbc43,i*0.214,0.31,0,0.069,0.092,0.91)
    box(p,0xffbc43,0,0.31,i*0.214,0.91,0.092,0.069)
  }
}
function butter(p) {
  for (let i=-1;i<=1;i++) ball(p,white,0.4*i,0.24,0,0.46,0.28,0.53)
  box(p,0xffcb14,0,0.58,0,0.75,0.24,0.56,0.06)
}
function balloon(p) {
  stroke(p,ink,0.021,[[0,0,0],[0.08,0.24,0],[0,0.48,0]])
  tube(p,pink,0,0.48,0,0.103,0.16,0.025)
  ball(p,0xff337f,0,1,0,0.42,0.54,0.42)
  ball(p,white,-0.17,1.25,0.308,0.058,0.114,0.052)
}
function croissant(p) {
  for (let i=-3;i<=3;i++) {
    const r = 0.32-0.055*Math.abs(i)
    ball(p,i%2 ? 0xe88016 : 0xffaf25,0.56*Math.sin(i*0.51),0.34,0.34-0.54*Math.cos(i*0.51),r*0.81,r,r*1.23).rotation.y = -i*0.51
  }
  eyes(p,0.39,0.18,0.128)
}
function egg(p) {
  ball(p,cream,0,0.53,0,0.416,0.54,0.416)
  for (let i=0;i<7;i++) {
    const dot = group(p,0,0.54,0)
    dot.rotation.y = Math.PI*2*i/7
    ball(dot,0x21ae78,0,i%2 ? 0.21 : -0.103,0.37,0.102,0.122,0.06)
  }
}
function fossil(p) {
  p.rotation.z = 0.42
  tube(p,cream,0.14,0.47,0,0.132,0.92).rotation.z = Math.PI/2
  for (const i of sides) for (const j of sides) ball(p,cream,0.14+i*0.46,0.47+j*0.119,0,0.18)
}
function boulder(p) {
  ball(p,0x715875,0,0.61,0,0.65,0.62,0.659,7)
  ball(p,0xa47e90,0.24,1,0.104,0.38,0.26,0.32,6)
  ball(p,0xff9645,-0.22,0.68,0.585,0.12,0.21,0.06,6)
}
function dinoDonut(p) {
  hoop(p,0xd47a18,0,0.56,-0.06,0.4,0.21)
  hoop(p,0x8ee326,0,0.565,0.044,0.4,0.208)
  for (let i=-2;i<=2;i++) {
    const crest = group(p,0,0.55,0)
    crest.rotation.z = 0.47*i
    tube(crest,0xff6629,0,0.688,0,0.119,0.225,0.01)
  }
  eyes(p,0.91,0.25,0.14)
  for (const s of sides) tube(p,white,s*0.101,0.7,0.103,0.009,0.174,0.073)
}

export function trailModels() {
  const models = { strawberry, castle, shell, coconut, block, marble, springPad, wheel, brickWall, toyRocket,
    pancake, waffle, butter, balloon, croissant, egg, fossil, boulder, dinoDonut }
  return Object.fromEntries(Object.entries(models).map(([k, build]) => [k, bake(build)]))
}
