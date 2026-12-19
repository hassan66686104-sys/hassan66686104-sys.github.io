import { getVol } from './sound'

// Original, procedural sound effects only. Nothing is downloaded or recorded.
function envelope(t, attack, release) {
  return Math.min(1, t / attack) * Math.exp(-t / release)
}
function engineLoop(ctx) {
  const hz = ctx.sampleRate, buffer = ctx.createBuffer(1, hz * 2, hz), out = buffer.getChannelData(0)
  for (let i = 0; i < out.length; i++) {
    const t = i / hz, angle = 2 * Math.PI * 48 * t
    const ignition = Math.pow(.5 + .5 * Math.cos(angle), 6)
    out[i] = (.5 + .33 * Math.sin(2 * Math.PI * 3 * t)) * (.31 * Math.sin(angle / 2) + .15 * Math.sin(angle) + ignition * (.34 * Math.sin(5 * angle) + .13 * Math.sin(13 * angle) + .12 * (2 * Math.random() - 1)))
  }
  return buffer
}
function finishCrowd(ctx) {
  const hz = ctx.sampleRate, buffer = ctx.createBuffer(2, Math.ceil(1.55 * hz), hz)
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)]
  const events = Array.from({length: 49}, (_, i) => ({start: i === 0 ? .006 : Math.pow(Math.random(), 1.55) * 1.18, width: .043 + .052 * Math.random(), pan: Math.random(), amp: .11 + .31 * Math.random()}))
  for (const {start,width,pan,amp} of events) {
    let low = 0, prev = 0
    for (let n = 0, first = Math.floor(start * hz); n < width * hz && first+n < channels[0].length; n++) {
      const t = n / hz, noise = 2 * Math.random() - 1
      low += .25 * (noise - low)
      const crack = (.36 * (noise - prev) + .74 * low) * (envelope(t,.0014,.009) + .28 * envelope(Math.max(0,t-.013),.002,.012)) * amp
      prev = noise
      channels[0][first+n] += Math.sqrt(1-pan) * crack
      channels[1][first+n] += Math.sqrt(pan) * crack
    }
  }
  // Independent short, formant-shaped cheering voices under the claps.
  for (let j=0; j<9; j++) {
    const start=.036+Math.random()*.37, dur=.28+.58*Math.random(), f=155+Math.random()*190, pan=.12+.76*Math.random()
    let phase=0, breath=0
    for (let n=0, first=Math.round(start*hz); n<dur*hz; n++) {
      const t=n/hz, x=t/dur, a=Math.sin(Math.PI*x)**1.4
      phase+=2*Math.PI*f*(.90+.30*Math.sin(Math.PI*x)+.035*Math.sin((38+j)*t))/hz
      breath+=.14*((2*Math.random()-1)-breath)
      const v=(.44*Math.sin(phase)+.28*Math.sin(2*phase)+.16*Math.sin(3*phase)+.12*Math.sin(5*phase)+.22*breath)*a*.027
      channels[0][first+n]+=pan*v; channels[1][first+n]+=(1-pan)*v
    }
  }
  return buffer
}
export function createRaceSound() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  const ctx = new Audio(), volume = ctx.createGain(), compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value=-17; compressor.ratio.value=5; volume.gain.value=0
  volume.connect(compressor); compressor.connect(ctx.destination)
  const engine=engineLoop(ctx), crowd=finishCrowd(ctx)
  let motor, motorGain, muted=false
  const resume=()=>{if(ctx.state==='suspended') ctx.resume().catch(()=>{})}
  const syncVolume=()=>volume.gain.setTargetAtTime(muted?0:Math.min(.88,.56*getVol()/.3),ctx.currentTime,.025)
  window.addEventListener('sc-volume-change',syncVolume)
  const stopMotor=()=>{
    if(!motor) return
    const at=ctx.currentTime
    motorGain.gain.setTargetAtTime(0,at,.085)
    motor.stop(at+.42); motor=null; motorGain=null
  }
  return {
    mute(value){ muted=value; if(!muted) resume(); syncVolume() },
    start(){
      stopMotor(); resume()
      const at=ctx.currentTime, bus=ctx.createGain(), filter=ctx.createBiquadFilter()
      filter.type='lowpass';filter.frequency.value=1060
      bus.gain.setValueAtTime(0,at); bus.gain.setTargetAtTime(.43,at,.14)
      filter.connect(bus);bus.connect(volume);motorGain=bus
      const loop=ctx.createBufferSource();loop.buffer=engine;loop.loop=true
      loop.playbackRate.setValueAtTime(.69,at)
      for(const [seconds,speed] of [[.9,1.17],[1.02,.89],[2.1,1.26],[2.23,1.03],[4.05,1.45],[4.19,1.21],[6.3,1.59],[8.7,1.28]]) loop.playbackRate.linearRampToValueAtTime(speed,at+seconds)
      loop.connect(filter);loop.start();motor=loop
    },
    cheer(place){
      if(muted) return
      const hit=ctx.createBufferSource(), gain=ctx.createGain()
      hit.buffer=crowd;hit.playbackRate.value=[1,.94,1.05][place]||1;gain.gain.value=[.93,.68,.63][place]||.62
      hit.connect(gain);gain.connect(volume);hit.start()
      hit.onended=()=>{hit.disconnect();gain.disconnect()}
    },
    finish:stopMotor,
    close(){window.removeEventListener('sc-volume-change',syncVolume);stopMotor();ctx.close().catch(()=>{})},
  }
}
