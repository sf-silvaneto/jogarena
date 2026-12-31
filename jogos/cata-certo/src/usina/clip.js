// The first MediaRecorder chunk carries the only WebM header, and a
// timeslice can start inside a compressed frame. Keep complete video blocks
// starting at a keyframe, never a ring of arbitrary Blob fragments.
// Canvas video only. No audio input, desktop capture or network transport.
export function clipBuffer(){
 const join=(...chunks)=>{
  const count=chunks.reduce((n,x)=>n+x.length,0),out=new Uint8Array(count);
  let pos=0;
  for(const chunk of chunks){out.set(chunk,pos);pos+=chunk.length}
  return out;
 };
 function element(id,data){
  const n=data.length;
  const size=n<127?[128+n]:n<16383?[64+(n>>8),n&255]:
   n<2097151?[32+(n>>16),(n>>8)&255,n&255]:[16+(n>>24),(n>>16)&255,(n>>8)&255,n&255];
  return join(id,size,data);
 }
 function read(b,p,isID=false){
  const lead=b[p];
  if(!lead)return;
  const n=Math.clz32(lead)-23;
  if(p+n>b.length)return;
  let val=isID?lead:lead&(255>>n);
  for(let i=1;i<n;i++)val=val*256+b[p+i];
  return {val,end:p+n};
 }
 function number(buf){
  let v=0;
  for(const c of buf)v=v*256+c;
  return v;
 }
 function head(b,p){
  const id=read(b,p,true),len=id&&read(b,id.end);
  return len&&{tag:id.val,start:len.end,end:len.end+len.val};
 }
 const frames=[];
 let rest=new Uint8Array(0),header,tracks,base=0,unit=1;
 function add(block,groupKey){
  const info=read(block,0);
  if(!info||block.length<info.end+3)return;
  const t=info.end;
  const time=(base+new DataView(block.buffer,block.byteOffset+t,2).getInt16(0))*unit;
  const key=groupKey??!!(block[t+2]&128);
  const data=block.slice();
  data[t+2]=key?data[t+2]|128:data[t+2]&127;
  frames.push({time,key,t,data});
  // Prefer the keyframe just before the ten-second mark. All prior
  // payloads can be released immediately, even on a long shift.
  let drop=0;
  for(let i=1;i<frames.length&&frames[i].time<=time-10000;i++)if(frames[i].key)drop=i;
  if(drop)frames.splice(0,drop);
 }
 function push(bytes){
  const b=rest.length?join(rest,bytes):bytes;
  let p=0;
  while(p<b.length){
   const h=head(b,p);
   if(!h)break;
   const {tag,start,end}=h;
   // Streaming Segment and Cluster sizes can be unknown.
   if(tag===0x18538067||tag===0x1f43b675){p=start;continue}
   if(end>b.length)break;
   const part=b.subarray(start,end);
   if(tag===0x1a45dfa3)header=b.slice(p,end);
   if(tag===0x1654ae6b)tracks=b.slice(p,end);
   if(tag===0xe7)base=number(part);
   if(tag===0xa3)add(part);
   if(tag===0x1549a966||tag===0xa0){
    let block,ref=false;
    for(let j=start;j<end;){
     const q=head(b,j);if(!q||q.end>end)break;
     if(q.tag===0x2ad7b1)unit=number(b.subarray(q.start,q.end))/1000000;
     if(q.tag===0xa1)block=b.subarray(q.start,q.end);
     if(q.tag===0xfb)ref=true;
     j=q.end;
    }
    if(block)add(block,!ref);
   }
   p=end;
  }
  rest=b.slice(p);
 }
 function save(){
  if(!header||!tracks||!frames.length||!frames[0].key)return null;
  let start=0;
  const last=frames.at(-1).time;
  // Prefer a clip a fraction shorter to including an entire extra GOP.
  for(let i=1;i<frames.length;i++){
   const span=last-frames[i].time;
   if(span<8950)break;
   if(frames[i].key&&Math.abs(span-9950)<Math.abs(last-frames[start].time-9950))start=i;
  }
  const first=frames[start].time,duration=Math.round(last-first)+50;
  const ticks=new Uint8Array(8);new DataView(ticks.buffer).setFloat64(0,duration);
  const app=new TextEncoder().encode('CATACERTO');
  const info=element([0x15,0x49,0xa9,0x66],join(
   element([0x2a,0xd7,0xb1],[0x0f,0x42,0x40]),element([0x44,0x89],ticks),
   element([0x4d,0x80],app),element([0x57,0x41],app)));
  const clusters=[];
  let at,blocks;
  for(let i=start;i<frames.length;i++){
   const {time,data,t,key}=frames[i],ms=Math.round(time-first);
   if(!blocks||key||ms-at>30000){
    if(blocks)clusters.push(element([0x1f,0x43,0xb6,0x75],join(...blocks)));
    at=ms;
    const stamp=new Uint8Array(4);new DataView(stamp.buffer).setUint32(0,ms);
    blocks=[element([0xe7],stamp)];
   }
   const copy=data.slice();
   new DataView(copy.buffer).setInt16(t,ms-at);
   blocks.push(element([0xa3],copy));
  }
  clusters.push(element([0x1f,0x43,0xb6,0x75],join(...blocks)));
  const segment=element([0x18,0x53,0x80,0x67],join(info,tracks,...clusters));
  return {blob:new Blob([header,segment],{type:'video/webm'}),first,last,duration,frames:frames.length-start};
 }
 return {push,save};
}
