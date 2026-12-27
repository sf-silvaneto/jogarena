import {height,width,COURSES} from './route.js'

// First number is the station where a new edge treatment starts. These
// intervals define what the handlebar touches on each side of the course.
// Window and roof spectators can also appear over a solid edge.
const left=[
  [-6,'hut'],[7,'deck'],[16,'crowd'],[30,'mural'],[53,'front'],[72,'banner'],[94,'stone'],
  [104,'front'],[121,'home'],[135,'deck'],[161,'mural'],[181,'crowd'],[188,'rail'],
  [214,'stone'],[239,'mural'],[267,'front'],[282,'banner'],[309,'crowd'],[328,'front'],
  [346,'deck'],[396,'rail'],[406,'crowd'],[428,'banner'],[459,'stone'],[474,'mural'],
  [501,'front'],[518,'crowd'],[548,'stone'],[570,'banner'],[596,'crowd'],[624,'front'],
  [650,'mural'],[673,'stone'],[690,'rail'],[720,'crowd'],[758,'banner'],[788,'rail'],
  [811,'deck'],[854,'crowd'],[884,'stone'],[930,'mural'],[958,'front'],[982,'crowd'],
  [1013,'banner'],[1046,'crowd'],[1070,'deck'],[1110,'banner'],[1129,'stone'],[1151,'crowd'],
  [1185,'deck'],[1220,'rail'],[1242,'stone'],[1262,'front'],[1289,'mural'],[1308,'bank'],
  [1356,'front'],[1385,'mural'],[1412,'front'],[1430,'crowd'],[1464,'banner'],[1490,'crowd'],
  [1510,'deck'],[1559,'banner'],[1584,'crowd'],[1596,'deck'],[1643,'banner'],[1657,'deck'],[1674,'square']
]
const right=[
  [-6,'hut'],[7,'deck'],[16,'banner'],[32,'rail'],[49,'mural'],[73,'crowd'],[90,'front'],
  [102,'mural'],[121,'home'],[135,'deck'],[161,'banner'],[186,'rail'],[216,'crowd'],
  [242,'rail'],[266,'stone'],[289,'front'],[311,'banner'],[338,'rail'],
  [346,'deck'],[396,'front'],[420,'stone'],[442,'mural'],[472,'crowd'],
  [510,'banner'],[538,'front'],[563,'mural'],[586,'stone'],[612,'banner'],[641,'crowd'],
  [678,'banner'],[719,'stone'],[746,'mural'],[771,'crowd'],[811,'deck'],[854,'banner'],
  [875,'front'],[902,'crowd'],[928,'banner'],[957,'crowd'],[986,'rail'],[1007,'banner'],
  [1033,'crowd'],[1070,'deck'],[1110,'rail'],[1128,'front'],[1156,'banner'],[1185,'deck'],
  [1220,'mural'],[1244,'crowd'],[1267,'rail'],[1293,'front'],[1317,'banner'],[1349,'crowd'],
  [1366,'mural'],[1389,'stone'],[1413,'front'],[1442,'banner'],[1472,'crowd'],[1510,'deck'],
  [1559,'crowd'],[1580,'banner'],[1596,'deck'],[1643,'crowd'],[1657,'deck'],[1674,'square']
]
const promenade=[
  [-6,'hut'],[7,'deck'],[26,'crowd'],[47,'front'],[72,'mural'],[97,'banner'],[129,'crowd'],[150,'front'],
  [172,'stone'],[187,'rail'],[218,'crowd'],[241,'mural'],[264,'rail'],[278,'front'],
  [304,'banner'],[329,'stone'],[339,'mural'],[352,'home'],[374,'deck'],[401,'front'],[421,'crowd'],
  [443,'mural'],[460,'stone'],[474,'front'],[497,'banner'],[513,'rail'],[544,'mural'],[558,'crowd'],
  [571,'bank'],[618,'mural'],[652,'front'],[672,'banner'],[689,'crowd'],[711,'deck'],
  [766,'banner'],[793,'front'],[827,'stone'],[843,'crowd'],[870,'banner'],[896,'deck'],[942,'square']
]
const arcade=[
  [-6,'hut'],[7,'deck'],[26,'banner'],[49,'crowd'],[82,'front'],[107,'stone'],[124,'mural'],[146,'crowd'],
  [168,'banner'],[189,'front'],[210,'mural'],[222,'rail'],[253,'stone'],[270,'crowd'],[313,'mural'],
  [332,'front'],[352,'home'],[374,'deck'],[401,'crowd'],[418,'mural'],[439,'front'],[456,'banner'],
  [476,'mural'],[489,'front'],[508,'stone'],[531,'rail'],[554,'front'],[573,'banner'],[602,'crowd'],
  [639,'banner'],[665,'mural'],[682,'front'],[696,'banner'],[711,'deck'],[766,'mural'],[784,'crowd'],
  [812,'banner'],[836,'crowd'],[865,'mural'],[882,'crowd'],[896,'deck'],[942,'square']
]
const sides=COURSES.map(c=>(c.id?[promenade,arcade]:[left,right]).map(side=>side.map(([s,kind],i)=>({s,kind,end:side[i+1]?.[0]??c.finish+36}))))
export const edges=(line,side)=>sides[line][side<0?0:1]
export const sideline=(line,s,side)=>height(line,s,side*width(line,s)*.5)
export const occupied=kind=>kind==='crowd'||kind==='banner'||kind==='square'
export function edgeAt(line,s,side){
  const list=edges(line,side)
  return list.find(e=>e.end>s)||list[list.length-1]
}
