// Microphone capture for «كلّم المدرسة»: 24 kHz mono, 16-bit PCM chunks of 100 ms.
class Capture extends AudioWorkletProcessor{
 constructor(){super();this.buffer=new Int16Array(2400);this.index=0;}
 process(inputs){const channel=inputs[0]&&inputs[0][0];if(channel)for(const v of channel){this.buffer[this.index++]=Math.max(-32768,Math.min(32767,v*32767));if(this.index===2400){this.port.postMessage(this.buffer.buffer,[this.buffer.buffer]);this.buffer=new Int16Array(2400);this.index=0;}}return true;}
}
registerProcessor('capture',Capture);
