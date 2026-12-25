/* global AudioWorkletProcessor, registerProcessor, sampleRate, currentTime */
// Silence is retained for endpointing. The RMS marker estimates audio activity,
// not physical acoustic onset. PCM stays in this page and its local worker.
class GestureSpeechCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(Math.ceil(sampleRate * 0.02));
    this.at = 0;
    this.stopped = false;
    this.port.onmessage = (event) => { if (event.data === "stop") this.stopped = true; };
  }
  process(inputs) {
    if (this.stopped) return false;
    const input = inputs[0]?.[0];
    if (!input) return true;
    for (const sample of input) {
      this.samples[this.at++] = sample;
      if (this.at === this.samples.length) {
        let energy = 0;
        for (const value of this.samples) energy += value * value;
        const data = this.samples;
        this.port.postMessage({ samples: data, at: currentTime,
          active: Math.sqrt(energy / data.length) > 0.012 }, [data.buffer]);
        // postMessage transfers (detaches) data.buffer; its length is now zero.
        this.samples = new Float32Array(Math.ceil(sampleRate * 0.02));
        this.at = 0;
      }
    }
    return true; // output remains silent: no microphone playback
  }
}
registerProcessor("gesture-speech-capture", GestureSpeechCapture);
