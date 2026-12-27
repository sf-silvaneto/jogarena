import {survey,trace} from './path.js'

// Ordered sub-paths of the supplied street graph. The last edge through
// Plaza Aníbal Pinto goes over the paving to the fountain.
export const itinerary=[
  [1024010808,0,1],[1024010809,1,0],[201042808,3,0],[201041811,2,0],
  [926428030,0,5],[169358823,15,28],[967288615,3,0],[169358829,3,0],
  [26659375,3,0],[26659311,2,4],[351029718,0,3],[386734922,16,0],
  [927882577,6,0],[26659307,28,24],[549790901,0,7],[163405253,0,7],
  [615559451,0,3],[25543586,1,8],[351029723,0,7],[26659307,10,0],
  [23616244,4,3],[313485860,21,24]
]
export const graph=trace(itinerary)


// A few metres of discretion around the buildings in the unmapped upper
// blocks. The two sidesteps put the house in a yard and the two garages
// along the downhill edge of Manzano. The street remains alongside.
export const cerro=survey(graph,n=>{
  const fix=(i,trim,share)=>({...n[i],trim,share})
  const mark=(x,z,trim,share)=>({x,z,trim,share})
  return [
    n[0],n[1],fix(3,8,.55),fix(5,7,.48),
    mark(-546.9,546,10,.66),mark(-513.4,515.7,8),
    n[7],n[8],mark(-445.5,441,10),fix(12,11.9,.75),
    fix(13,7,.62),fix(14,8,.58),fix(16,5,.65),fix(18,5,.65),fix(21,6,.8),
    mark(-381,447.5,9,.61),fix(23,11,.76),n[25],n[26],
    fix(27,11,.59),fix(29,9,.51),fix(31,11,.6),fix(34,11,.51),
    fix(36,10,.62),fix(38,9,.6),fix(39,13,.66),
    n[41],n[43],n[45],n[47],n[50],fix(53,11,.7),n[55],
    mark(170.6,239.1,16,.75),fix(61,6,.71),fix(65,9,.69),fix(67,10,.75),
    fix(68,7,.6),fix(69,7,.58),fix(70,7),fix(72,9),
    fix(73,6,.5),fix(75,9.1,.73),fix(77,5,.67),fix(79,6,.67),
    n[80],n[81],fix(82,15,.67),n[84],n[85],n[86],fix(89,13,.7),
    mark(220,-31.7,11,.55),mark(234.4,-37.8,9,.55),
    n[98],n[100],n[103],n[105],fix(106,11,.8),n[110]
  ]
})
