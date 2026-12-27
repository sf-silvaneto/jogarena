import {MotorSynth} from './engine.js'
import {PowerUnit} from './sonic-power.js'
import {RoadNoise} from './sonic-road.js'
import {Opponents} from './sonic-traffic.js'
import {RainSynth} from './sonic-weather.js'
import {Ambience} from './sonic-ambience.js'

// O som do motor, fora da linha do desenho. No original era um texto montado na hora (blob:), que a regra
// de seguranca do site bloqueia; aqui e um arquivo do proprio jogo.
class Verona extends AudioWorkletProcessor{
  constructor(options){
    super()
    this.synth=new MotorSynth(sampleRate,options.processorOptions.bank,PowerUnit,RoadNoise,Opponents,RainSynth,Ambience)
    this.port.onmessage=e=>this.synth.set(e.data)
  }
  process(inputs,outputs){
    const stereo=outputs[0]
    this.synth.process(stereo[0],stereo[1]||stereo[0])
    return true
  }
}
registerProcessor('verona',Verona)
