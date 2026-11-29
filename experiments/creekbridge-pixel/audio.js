export class StreamSound {
  constructor(){this.ctx=null;this.enabled=false;this.nextBird=4;}
  async toggle() {
    try{
      if(!this.ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        this.ctx=new Audio();const a=this.ctx,rate=a.sampleRate,buf=a.createBuffer(1,rate*3,rate),data=buf.getChannelData(0);
        let last=0;for(let i=0;i<data.length;i++){last=(last+(Math.random()*2-1)*.13)/1.13;data[i]=last;}
        const noise=a.createBufferSource();noise.buffer=buf;noise.loop=true;this.stream=a.createBiquadFilter();this.stream.type='bandpass';this.stream.frequency.value=1050;this.stream.Q.value=.4;
        this.gain=a.createGain();this.gain.gain.value=.12;noise.connect(this.stream).connect(this.gain).connect(a.destination);noise.start();
      }
      this.enabled=!this.enabled;await this.visibility(!document.hidden);
    }catch{this.enabled=false;}
  }
  async visibility(visible){if(this.ctx)try{if(visible&&this.enabled)await this.ctx.resume();else await this.ctx.suspend();}catch{}}
  update(dt,time,x,night){
    if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
    const a=this.ctx;this.gain.gain.setTargetAtTime(.05+.13*Math.max(0,1-Math.abs(x-619)/350),a.currentTime,.8);
    this.nextBird-=dt;if(this.nextBird>0)return;this.nextBird=7+4*(1+Math.sin(time));if(night)return;
    for(let i=0;i<2;i++){const osc=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.19;
      osc.type='sine';osc.frequency.setValueAtTime(1780+i*190,t);osc.frequency.exponentialRampToValueAtTime(2570-i*170,t+.09);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.023,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.13);
      osc.connect(g).connect(a.destination);osc.start(t);osc.stop(t+.15);osc.onended=()=>{osc.disconnect();g.disconnect();};}
  }
}
