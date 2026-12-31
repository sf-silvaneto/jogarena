// All instruments share one locally generated noise buffer. Each impact
// is built from a short filtered excitation and a few decaying modes.
import {rng,clamp} from '../kit.js';

export function instruments(ctx,dest=ctx.destination,seed=2973){
 const rand=rng(seed);
 const gain=(v,target)=>{
  const o=ctx.createGain();o.gain.value=v;if(target)o.connect(target);return o;
 };
 const filter=(type,freq,q,out)=>{
  const o=ctx.createBiquadFilter();o.type=type;o.frequency.value=freq;o.Q.value=q;
  if(out)o.connect(out);return o;
 };
 const pan=(v,out)=>{
  if(!ctx.createStereoPanner)return out;
  const p=ctx.createStereoPanner();p.pan.value=clamp(v,-1,1);p.connect(out);return p;
 };
 const master=gain(1.214,dest);
 const comp=ctx.createDynamicsCompressor();
 comp.threshold.value=-12;comp.knee.value=7;comp.ratio.value=4;comp.attack.value=.0035;comp.release.value=.106;comp.connect(master);
 const mix=gain(1,filter('highpass',36,.64,comp));
 const room=gain(1,mix);
 // Three short, dark reflections off the wood and steel in the hall.
 for(const [t,v,p] of [[.037,.119,-.54],[.072,.082,.57],[.116,.053,.114]]){
  const d=ctx.createDelay(.16);d.delayTime.value=t;
  room.connect(d);d.connect(filter('lowpass',2980,.47,gain(v,pan(p,mix))));
 }
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
 // Stereo positions are stable between strikes to keep the station grounded.
 const buses=new Map();
 function bus(x){
  const slot=Math.round(clamp(x,-1,1)*10);
  if(!buses.has(slot))buses.set(slot,pan(slot*.1,room));
  return buses.get(slot);
 }
 function env(t,duration,amplitude,attack,position){
  const g=gain(0,bus(position)),a=g.gain;
  a.setValueAtTime(0,t);
  a.linearRampToValueAtTime(amplitude,t+Math.min(attack,duration*.66));
  a.exponentialRampToValueAtTime(.00001,t+duration);
  return g;
 }
 function note(t,f,vol,duration=.22,to=f,attack=.002,p=0,kind='sine'){
  const o=ctx.createOscillator();o.type=kind;
  o.frequency.setValueAtTime(f,t);
  if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+duration*.64);
  o.connect(env(t,duration,vol,attack,p));o.start(t);o.stop(t+duration+.008);
 }
 function air(t,f,q,vol,duration=.14,attack=.003,p=0,to=f,kind='bandpass'){
  const src=ctx.createBufferSource();src.buffer=noise;
  const filterNode=filter(kind,f,q,env(t,duration,vol,attack,p));
  if(f!==to){filterNode.frequency.setValueAtTime(f,t);filterNode.frequency.exponentialRampToValueAtTime(to,t+duration)}
  src.connect(filterNode);
  src.start(t,rand()*.825);src.stop(t+duration+.004);
 }
 function knock(t,f,force=1,p=0){
  note(t,f*1.49,.172*force,.18,f*.737,.003,p);
  note(t+.001,f*2.76,.063*force,.093,f*1.96,.003,p);
  air(t,715,.712,.335*force,.085,.0025,p,314);
 }
 function mallet(t,f,v=.116,d=.56,p=0){
  note(t,f,v,d,f*.998,.005,p);
  note(t,f*2.004,v*.291,d*.75,f*2,.003,p);
  note(t,f*3.917,v*.27,d*.43,f*3.922,.0017,p);
  note(t,f*5.03,v*.156,.087,f*5.02,.002,p);
  air(t,2470,.61,v*.21,.041,.002,p);
 }
 function phrase(t,keys,vol=.115,beat=.09,p=0,length=.61){
  keys.forEach((n,i)=>mallet(t+i*beat,440*2**((n-69)/12),vol*(i?1:.83),length,p+.07*(i-1)));
 }
 // Low mechanical tone plus two bands of noise. The pitch and the
 // rhythm of rubber seams drifting past the rail both follow the line.
 const gate=gain(0,mix),bed=gain(1,gate),motor=ctx.createOscillator();
 const hiss=ctx.createBufferSource(),skate=ctx.createBufferSource();
 hiss.buffer=skate.buffer=noise;hiss.loop=skate.loop=true;
 hiss.connect(filter('lowpass',233,.935,gain(.082,bed)));
 skate.connect(filter('bandpass',846,1.5,gain(.016,bed)));
 const tread=ctx.createOscillator();tread.type='sine';tread.frequency.value=2.4;
 tread.connect(gain(.173,bed.gain));
 const rotor=ctx.createPeriodicWave(new Float32Array(8),new Float32Array([0,.34,.83,.217,.097,.076,.049,.014]));
 motor.setPeriodicWave(rotor);motor.frequency.value=57;
 motor.connect(gain(.023,bed));
 // Every fourth seam has a slightly deeper thump. This short loop is
 // generated once instead of submitting a new sound on every revolution.
 const seams=ctx.createBuffer(1,Math.round(ctx.sampleRate*2.4),ctx.sampleRate);
 const seamData=seams.getChannelData(0);
 for(let marker=0;marker<4;marker++){
  const from=Math.round(ctx.sampleRate*(.012+marker*.6)),w=marker===0?1:.59+rand()*.31;
  const pitch=135+rand()*14;
  for(let i=0;i<ctx.sampleRate*.22;i++){
   const x=i/ctx.sampleRate;
   const wave=Math.sin(6.28318*x*(pitch-121*x))*.019+Math.sin(6.28318*x*(2.22*pitch))*.004;
   seamData[from+i]=w*Math.min(1,x*245)*Math.exp(-41*x)*(wave+(rand()-.5)*.034);
  }
 }
 const rollers=ctx.createBufferSource();rollers.buffer=seams;rollers.loop=true;
 rollers.connect(filter('lowpass',671,.58,bed));rollers.start(0);
 motor.start(0);hiss.start(0);skate.start(0,.639);tread.start(0);
 function belt(speed,t=ctx.currentTime){
  const x=clamp(speed,.045,1);
  gate.gain.setTargetAtTime(speed<=0?0:.462+.472*x,t,speed>0?.122:.039);
  motor.frequency.setTargetAtTime(45+x*20,t,.21);
  tread.frequency.setTargetAtTime(.67+1.79*x,t,.162);
  hiss.playbackRate.setTargetAtTime(.612+.48*x,t,.169);
  rollers.playbackRate.setTargetAtTime(.495+.81*x,t,.147);
  skate.playbackRate.setTargetAtTime(.593+.612*x,t,.136);
 }
 function volume(v,t=ctx.currentTime){
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(1.214*clamp(v,0,1.25),t,.017);
 }
 return {mix,master,note,air,knock,mallet,phrase,belt,volume,rand};
}
