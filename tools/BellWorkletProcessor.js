// AudioWorklet 쪽 껍데기. 빌드가 BellPhysics.js 뒤에 붙여 assets/BellWorklet.js 를 만든다.
class BellProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.synth = new ModalBellSynth(sampleRate);
    this.port.onmessage = ({ data }) => this.synth.strike(data.loudness, data.brightness);
  }

  // 출력은 모노 하나다 (BellAudio.js 의 outputChannelCount)
  process(inputs, [channels]) {
    this.synth.render(channels[0]);

    return true;
  }
}

registerProcessor('bell', BellProcessor);
