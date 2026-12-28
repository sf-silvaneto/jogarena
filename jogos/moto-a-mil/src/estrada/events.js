import {LENGTH} from './course/survey.js'

// Da Jogarena: a estrada de 60 km vira doze trechos, divididos em lugares retos, e a volta inteira. No original eram seis, com os nomes de lugares de verdade.
const inicios=[0,4640,10840,14420,19920,25160,31060,35480,41180,44960,49960,56000,LENGTH]
const trecho=(id,from,to)=>({id,from,to})
export const sprints=Array.from({length:12},(_,i)=>trecho('trecho-'+(i+1),inicios[i],inicios[i+1]))
export const fullCourse=trecho('volta',0,LENGTH)
export const events=[...sprints,fullCourse]
