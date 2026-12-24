// Procedural Web Audio soundscape: island breeze, rover engine hum, footsteps, and harmonic chimes.

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.stepTimer = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    // Subtle continuous rover engine oscillator (muted when on foot)
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'triangle';
    this.engineOsc.frequency.value = 55;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();
  }

  update(dt, inRover, speed) {
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (inRover) {
      const targetFreq = 48 + Math.abs(speed) * 3.1;
      const targetGain = 0.025 + Math.min(0.055, Math.abs(speed) * 0.0018);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.engineGain.gain.setTargetAtTime(targetGain, now, 0.1);
    } else {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.1);
      if (speed > 2.5) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = speed > 13 ? 0.28 : 0.42;
          this.playTone(135 + Math.random() * 25, 0.045, 0.022, 'sine');
        }
      }
    }
  }

  playTone(freq, duration, volume, type = 'sine', delay = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBeaconChord() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, idx) => {
      this.playTone(f, 0.85, 0.06, 'triangle', idx * 0.09);
    });
  }

  playRelicChime() {
    this.playTone(587.33, 0.35, 0.05, 'sine', 0);
    this.playTone(880.0, 0.45, 0.05, 'sine', 0.08);
  }

  playModeSwitch() {
    this.playTone(220, 0.12, 0.04, 'triangle', 0);
    this.playTone(330, 0.16, 0.04, 'triangle', 0.06);
  }
}
