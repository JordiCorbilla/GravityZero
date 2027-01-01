export class AudioEngine {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private initialized: boolean = false;

  constructor() {
    try {
      this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.context.destination);
      this.initialized = true;
    } catch (e) {
      console.warn('Audio not supported:', e);
    }
  }

  public init(): void {
    if (!this.context || !this.masterGain) return;
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
  }

  public playShoot(): Promise<AudioBuffer | null> {
    if (!this.context || !this.masterGain) return Promise.resolve(null);

    return new Promise((resolve) => {
      const bufferSize = this.context.sampleRate * 0.1; // 100ms
      const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
      const channels = buffer.getChannelData(0);

      // Simple noise burst
      for (let i = 0; i < bufferSize; i++) {
        channels[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.context.sampleRate * 0.05));
      }

      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.connect(this.masterGain);

      source.start();
      resolve(null);
    });
  }

  public playExplosion(): Promise<AudioBuffer | null> {
    if (!this.context || !this.masterGain) return Promise.resolve(null);

    return new Promise((resolve) => {
      const bufferSize = this.context.sampleRate * 0.3; // 300ms
      const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
      const channel = buffer.getChannelData(0);

      // Noise with exponential decay
      for (let i = 0; i < bufferSize; i++) {
        const decay = Math.exp(-i / (this.context.sampleRate * 0.08));
        channel[i] = (Math.random() * 2 - 1) * decay;
      }

      const source = this.context.createBufferSource();
      source.buffer = buffer;
      
      // Lowpass filter for explosion sound
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;

      source.connect(filter);
      filter.connect(this.masterGain);

      source.start();
      resolve(null);
    });
  }

  public playShieldCharge(): Promise<void> {
    if (!this.context || !this.masterGain) return Promise.resolve();

    return new Promise((resolve) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(200, this.context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(800, this.context.currentTime + 0.3);

      gain.gain.setValueAtTime(0.1, this.context.currentTime);
      gain.gain.linearRampToValueAtTime(0, this.context.currentTime + 0.3);

      oscillator.connect(gain);
      gain.connect(this.masterGain!);

      oscillator.start();
      oscillator.stop(this.context.currentTime + 0.3);

      resolve();
    });
  }

  public playCollect(): Promise<void> {
    if (!this.context || !this.masterGain) return Promise.resolve();

    return new Promise((resolve) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();

      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(800, this.context.currentTime);
      oscillator.frequency.linearRampToValueAtTime(1200, this.context.currentTime + 0.05);

      gain.gain.setValueAtTime(0.1, this.context.currentTime);
      gain.gain.linearRampToValueAtTime(0, this.context.currentTime + 0.05);

      oscillator.connect(gain);
      gain.connect(this.masterGain!);

      oscillator.start();
      oscillator.stop(this.context.currentTime + 0.05);

      resolve();
    });
  }

  public playImpact(): Promise<void> {
    if (!this.context || !this.masterGain) return Promise.resolve();

    return new Promise((resolve) => {
      const bufferSize = this.context.sampleRate * 0.1;
      const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
      const channel = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.context.sampleRate * 0.03));
      }

      const source = this.context.createBufferSource();
      source.buffer = buffer;

      // Highpass filter for impact sound
      const filter = this.context.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 2000;

      source.connect(filter);
      filter.connect(this.masterGain!);

      source.start();
      resolve();
    });
  }

  public playEngineThrust(): Promise<void> {
    if (!this.context || !this.masterGain) return Promise.resolve();

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(100, this.context.currentTime);

    gain.gain.value = 0.05;

    oscillator.connect(gain);
    gain.connect(this.masterGain!);

    oscillator.start();

    return Promise.resolve();
  }

  public setMasterVolume(volume: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  public pause(): void {
    if (this.context && !this.context.suspended) {
      this.context.suspend();
    }
  }

  public resume(): void {
    if (this.context && this.context.suspended) {
      this.context.resume();
    }
  }
}
