import {COURSES} from './route.js'
import {ironwork} from './streetwear/iron.js'
import {markings} from './streetwear/markings.js'
import {signs} from './streetwear/signs.js'
import {verge} from './streetwear/verge.js'

export function streetwear(line,batch,detail,marks){
  const c=COURSES[line]
  verge(line,detail,marks,c)
  markings(line,marks,c)
  ironwork(line,detail,marks,c)
  signs(line,batch,marks)
  marks.flush()
}
