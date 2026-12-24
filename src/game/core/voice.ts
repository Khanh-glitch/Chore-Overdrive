/** If the device ships a Vietnamese voice, mum reads her own lines — and yells your full name. */
export class Voice {
  enabled = true;
  volume = 0.9;
  private voice: SpeechSynthesisVoice | null = null;
  private off: (() => void) | null = null;

  constructor() {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth) return;
    const pick = () => { this.voice = synth.getVoices().find((v) => v.lang.toLowerCase().replace('_', '-').startsWith('vi')) ?? null; };
    pick();
    synth.addEventListener?.('voiceschanged', pick);
    this.off = () => synth.removeEventListener?.('voiceschanged', pick);
  }

  get available() { return !!this.voice; }

  say(text: string, pitch = 1.25, rate = 1.1) {
    if (!this.enabled || !this.voice || this.volume <= 0) return;
    // all-caps shouting would be spelled out letter by letter
    const u = new SpeechSynthesisUtterance(text.toLocaleLowerCase('vi').replace(/[…"“”]/g, ' '));
    u.voice = this.voice; u.lang = this.voice.lang; u.pitch = pitch; u.rate = rate; u.volume = this.volume;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  stop() { if (this.voice) window.speechSynthesis.cancel(); }
  dispose() { this.stop(); this.off?.(); }
}
