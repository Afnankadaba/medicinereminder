/**
 * Soft triple-beep tone synthesizer using standard Web Audio API.
 * Frequency: 440Hz -> 550Hz -> 660Hz
 * Quiet & non-intrusive sound curve.
 */

let audioCtx: AudioContext | null = null;

export function playAlarmSound(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('Web Audio API is not supported by this browser.');
      return;
    }
    
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const ctx = audioCtx;
    const now = ctx.currentTime;
    
    const playBeep = (freq: number, startDelay: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startDelay);
      
      // Gentle gain curve to avoid click sounds
      gainNode.gain.setValueAtTime(0.01, now + startDelay);
      gainNode.gain.linearRampToValueAtTime(0.15, now + startDelay + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + startDelay + duration);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start(now + startDelay);
      osc.stop(now + startDelay + duration);
    };

    // Soft triple-beep: 440Hz -> 550Hz -> 660Hz
    playBeep(440, 0.0, 0.15);
    playBeep(550, 0.22, 0.15);
    playBeep(660, 0.44, 0.18);
  } catch (error) {
    console.error('Failed to play alarm sound:', error);
  }
}
