/** Small synthesised sounds. Nothing plays until the visitor switches them on. */
export const createSound = () => {
  const context = new AudioContext(); const last: Record<string, number> = {};
  const tone = (from: number, to: number, length: number, volume: number, type: OscillatorType = "sine", delay = 0) => {
    const start = context.currentTime + delay; const oscillator = context.createOscillator(); const gain = context.createGain(); oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start); oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(volume, start); gain.gain.exponentialRampToValueAtTime(0.0001, start + length); oscillator.connect(gain).connect(context.destination); oscillator.start(start); oscillator.stop(start + length);
  };
  const play = {
    shot: () => tone(620, 300, 0.07, 0.025, "triangle"), fixed: () => tone(560, 980, 0.12, 0.05), leak: () => tone(190, 70, 0.35, 0.14, "sawtooth"), build: () => tone(240, 480, 0.14, 0.09, "triangle"),
    wave: () => [330, 440, 550].forEach((pitch, i) => tone(pitch, pitch, 0.16, 0.06, "triangle", i * 0.09)), won: () => [392, 494, 587, 784].forEach((pitch, i) => tone(pitch, pitch, 0.3, 0.07, "triangle", i * 0.13)), lost: () => tone(300, 60, 1, 0.12, "sawtooth"),
  };
  return {
    play: (name: keyof typeof play) => { if (context.currentTime - (last[name] ?? -1) < 0.06) return; last[name] = context.currentTime; play[name](); },
    close: () => void context.close(),
  };
};
