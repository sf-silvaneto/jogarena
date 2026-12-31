// Fogline Resource Recovery is a made-up San Francisco hauler. Its round
// emblem (sun over the bay, under a line of fog) is drawn in a 144-unit
// square and appears on every surface, from the enamel header to the
// embroidery on the vest.
const ink='#1f3f5b';
export const haulerName='Cooperativa Rio Limpo';
export const lineName='Rio Limpo · Cooperativa de Catadores · Galpão 3 · Esteira 3';
export const credit='na Cooperativa Rio Limpo, Galpão 3, Esteira 3';
export function emblem(c,x,y,size){
 c.save();c.translate(x,y);c.scale(size/144,size/144);
 const disc=new Path2D();disc.arc(72,72,66,0,Math.PI*2);
 const g=c.createLinearGradient(0,6,0,138);
 g.addColorStop(0,'#2f6f9f');g.addColorStop(1,'#173a5c');
 c.fillStyle=g;c.fill(disc);
 c.save();c.clip(disc);
 c.fillStyle='#f2a33a';c.beginPath();c.arc(72,74,27,0,Math.PI*2);c.fill();
 c.lineCap='round';c.lineJoin='round';
 for(const [y,w,color] of [[58,10,'#f4f1e6'],[88,9,'#f4f1e6'],[108,8,'#9cc8e0'],[126,7,'#9cc8e0']]){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(-4,y);
  for(let i=0;i<5;i++)c.quadraticCurveTo(10+i*32,y+(i%2?7:-7),26+i*32,y);
  c.stroke();
 }
 c.restore();
 c.lineWidth=5;c.strokeStyle='#f4f1e6';c.stroke(disc);
 c.restore();
}
// Rounded sans, fitted to a fixed width so the layout holds even where a
// system font is missing. The origin is the word's left edge and vertical center.
export function wordmark(c,x,y,w){
 c.save();c.translate(x,y);c.scale(w/392,w/392);
 c.font='800 104px "Arial Rounded MT Bold",ui-rounded,"Trebuchet MS",Arial,sans-serif';
 c.textBaseline='middle';c.textAlign='left';
 const s='rio limpo';
 c.scale(Math.min(1.4,384/c.measureText(s).width),1);
 c.lineJoin='round';c.lineWidth=2;c.fillStyle=c.strokeStyle=ink;
 c.strokeText(s,0,0);c.fillText(s,0,0);
 c.restore();
}
export function lockup(c,x,y,w){
 emblem(c,x,y-w*.105,w*.21);
 wordmark(c,x+w*.227,y-w*.007,w*.773);
}

// The same enamel strip is shown while the bay is loading and on the
// physical title sign. Two lines leave room for the address on phones.
export function locationPlate(c){
 c.save();
 const paper=c.createLinearGradient(0,0,0,196);
 paper.addColorStop(0,'#fff9e4');paper.addColorStop(1,'#f4dfb9');
 c.beginPath();c.roundRect(1,1,1658,194,23);c.fillStyle=paper;c.fill();
 emblem(c,50,12,172);
 const line=(s,y,px,w)=>{
  c.save();c.translate(925,y);
  c.font='800 '+px+'px "Arial Rounded MT Bold",ui-rounded,"Trebuchet MS",Arial,sans-serif';
  c.scale(Math.min(1.06,w/c.measureText(s).width),1);
  c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=px*.015;c.fillStyle=c.strokeStyle=ink;
  c.strokeText(s,0,0);c.fillText(s,0,0);c.restore();
 };
 const at=credit.indexOf('Galpão');
 line(credit.slice(0,at-1),59,92,1325);
 line(credit.slice(at),147,78,950);
 c.fillStyle='#c29553';
 for(const x of [281,1420])c.fillRect(x,141,150,6);
 c.restore();
}
