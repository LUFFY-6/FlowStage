/**
 * Client-Side Web Audio Prosody & Vocal Dynamics Analyzer
 * Grounded in:
 *  - SpeechMirror: Multimodal Visual Analytics for Online Public Speaking (Huang et al., IEEE TVCG 2024)
 *
 * Pure browser-side Web Audio DSP (0 audio bytes uploaded):
 *  - Time-domain Autocorrelation F0 Pitch Estimation (85Hz - 380Hz human speech band)
 *  - Sliding-window Pitch Modulation (F0 StdDev -> expressiveness vs vocal monotony)
 *  - RMS Vocal Energy & Silence / Stall Ratio tracking
 */

export interface ProsodySnapshot {
  audioLevel: number; // 0..100 normalized loudness
  pitchHz: number; // 0 if unvoiced/silent, else 85..380 Hz
  pitchVariability: number; // 0..100 expressiveness index (F0 std-dev calibrated)
  silenceRatio: number; // 0..100 % silent frames in recent window
  continuousSilenceMs: number;
  prosodyLabel: string;
}

export class EdgeProsodyAnalyzer {
  private sampleRate: number;
  private pitchHistory: number[] = [];
  private voicedHistory: boolean[] = [];
  private lastVoicedAt = Date.now();

  constructor(sampleRate = 48000) {
    this.sampleRate = sampleRate;
  }

  public reset() {
    this.pitchHistory = [];
    this.voicedHistory = [];
    this.lastVoicedAt = Date.now();
  }

  /**
   * Analyzes a single time-domain PCM frame from AnalyserNode.getFloatTimeDomainData()
   */
  public analyzeFrame(buffer: Float32Array, now = Date.now()): ProsodySnapshot {
    const n = buffer.length;
    let sumSq = 0;
    for (let i = 0; i < n; i++) {
      sumSq += buffer[i] * buffer[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, n));
    const audioLevel = Math.min(100, Math.round(rms * 380));

    const isVoiced = rms > 0.014;
    this.voicedHistory.push(isVoiced);
    if (this.voicedHistory.length > 90) this.voicedHistory.shift();

    let pitchHz = 0;
    if (isVoiced) {
      this.lastVoicedAt = now;
      pitchHz = this.estimatePitchAutocorrelation(buffer, rms);
      if (pitchHz >= 85 && pitchHz <= 380) {
        this.pitchHistory.push(pitchHz);
        if (this.pitchHistory.length > 48) this.pitchHistory.shift();
      }
    }

    const silentCount = this.voicedHistory.filter((v) => !v).length;
    const silenceRatio =
      this.voicedHistory.length > 0
        ? Math.round((silentCount / this.voicedHistory.length) * 100)
        : 0;

    // Compute F0 standard deviation across recent voiced frames
    let pitchVariability = 62;
    if (this.pitchHistory.length >= 6) {
      const mean =
        this.pitchHistory.reduce((a, b) => a + b, 0) / this.pitchHistory.length;
      const variance =
        this.pitchHistory.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) /
        this.pitchHistory.length;
      const stdHz = Math.sqrt(variance);
      // Natural lively Chinese speech typically exhibits 16-42 Hz F0 std-dev
      pitchVariability = Math.max(
        25,
        Math.min(98, Math.round(35 + stdHz * 1.65))
      );
    }

    const continuousSilenceMs = isVoiced ? 0 : Math.max(0, now - this.lastVoicedAt);

    const prosodyLabel =
      pitchVariability >= 74
        ? "抑扬顿挫饱满"
        : pitchVariability >= 52
        ? "语调平稳自然"
        : "语调偏平缓";

    return {
      audioLevel,
      pitchHz: Math.round(pitchHz),
      pitchVariability,
      silenceRatio,
      continuousSilenceMs,
      prosodyLabel,
    };
  }

  private estimatePitchAutocorrelation(buffer: Float32Array, rms: number): number {
    if (rms < 0.015) return 0;
    const n = buffer.length;
    const minLag = Math.floor(this.sampleRate / 380); // ~380Hz max
    const maxLag = Math.min(n >> 1, Math.floor(this.sampleRate / 85)); // ~85Hz min
    if (maxLag <= minLag) return 0;

    let bestLag = -1;
    let bestCorr = 0;

    for (let lag = minLag; lag <= maxLag; lag += 2) {
      let corr = 0;
      let normA = 0;
      let normB = 0;
      for (let i = 0; i < n - lag; i += 2) {
        const a = buffer[i];
        const b = buffer[i + lag];
        corr += a * b;
        normA += a * a;
        normB += b * b;
      }
      const denom = Math.sqrt(normA * normB);
      const normCorr = denom > 0 ? corr / denom : 0;
      if (normCorr > bestCorr) {
        bestCorr = normCorr;
        bestLag = lag;
      }
    }

    // Require decent periodicity confidence so background noise isn't misread as pitch
    if (bestLag > 0 && bestCorr > 0.45) {
      return this.sampleRate / bestLag;
    }
    return 0;
  }
}
