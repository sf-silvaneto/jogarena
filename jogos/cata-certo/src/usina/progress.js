// A debug tab starts from the player's current records. All changes,
// including migrations and resets, live only in that tab's game objects.
export const debugMode=new URLSearchParams(globalThis.window?.CATA?.opcoes??'').get('debug')==='1';

export function readProgress(key,fallback=null){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export function saveProgress(key,value){
 if(debugMode)return;
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
