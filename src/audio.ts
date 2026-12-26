let context: AudioContext | undefined;
export function tone(hz: number) {
  if (!window.AudioContext || localStorage.muted === "1") return;
  const ctx = (context ??= new AudioContext()),
    o = ctx.createOscillator(),
    v = ctx.createGain();
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(hz * 1.4, ctx.currentTime + 0.09);
  v.gain.setValueAtTime(0.055, ctx.currentTime);
  v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  o.connect(v);
  v.connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.15);
}
