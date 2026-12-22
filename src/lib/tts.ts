// 브라우저 Web Speech API 기반 "오디오 플레이어"
// - 문장 단위로 끊어 읽어 Chrome 의 긴 발화 중단 버그를 피함
// - 진행률/시간은 글자 수 기반 추정치 (실제 읽은 속도로 계속 보정)
// - 일시정지는 cancel + 위치 기억 방식 (iOS/Android 에서 pause() 가 불안정해서)

export type TtsState = {
  playing: boolean;
  /** 0..1 */
  progress: number;
  elapsed: number;
  duration: number;
  voiceName: string | null;
  supported: boolean;
};

const PREFERRED = ["Yuna", "유나", "Google 한국의", "Microsoft SunHi", "Microsoft InJoon", "Sora"];

export function pickKoreanVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith("ko"));
  for (const p of PREFERRED) {
    const v = voices.find((v) => v.name.includes(p));
    if (v) return v;
  }
  return voices[0] ?? null;
}

function splitSentences(text: string) {
  // [시작 offset, 끝 offset] 목록
  const out: [number, number][] = [];
  const re = /[^.!?。…\n]+[.!?。…]*\s*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) if (m[0].trim()) out.push([m.index, m.index + m[0].length]);
  return out.length ? out : [[0, text.length] as [number, number]];
}

export class TtsPlayer {
  private text = "";
  private sentences: [number, number][] = [];
  private pos = 0; // 현재 발화 시작 위치 (char offset)
  private sentenceStart = 0;
  private sentenceStartedAt = 0;
  private token = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private cps = 6.5; // 초당 글자 수 추정 (rate 1 기준, 한국어)
  rate = 1;
  private voice: SpeechSynthesisVoice | null = null;
  private playing = false;
  private listeners = new Set<(s: TtsState) => void>();
  onEnd: (() => void) | null = null;

  constructor() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      this.voice = pickKoreanVoice();
      window.speechSynthesis.addEventListener?.("voiceschanged", () => {
        this.voice = pickKoreanVoice();
        this.emit();
      });
    }
  }

  get supported() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  subscribe(fn: (s: TtsState) => void) {
    this.listeners.add(fn);
    fn(this.state());
    return () => void this.listeners.delete(fn);
  }

  private get speed() {
    return this.cps * this.rate;
  }

  state(): TtsState {
    const len = this.text.length || 1;
    let at = this.pos;
    if (this.playing) {
      const [, end] = this.sentences.find(([s, e]) => this.sentenceStart >= s && this.sentenceStart < e) ?? [0, len];
      const est = this.sentenceStart + ((performance.now() - this.sentenceStartedAt) / 1000) * this.speed;
      at = Math.min(est, end);
    }
    const duration = this.text.length / this.speed;
    return {
      playing: this.playing,
      progress: Math.min(1, at / len),
      elapsed: (at / len) * duration,
      duration,
      voiceName: this.voice?.name ?? null,
      supported: this.supported,
    };
  }

  private emit() {
    const s = this.state();
    this.listeners.forEach((l) => l(s));
  }

  load(text: string) {
    this.stopSpeech();
    this.text = text;
    this.sentences = splitSentences(text);
    this.pos = 0;
    this.playing = false;
    this.emit();
  }

  play() {
    if (!this.supported || !this.text) return;
    if (this.pos >= this.text.length) this.pos = 0;
    this.playing = true;
    this.speakFrom(this.pos);
    this.startTimer();
  }

  pause() {
    if (!this.playing) return;
    this.pos = Math.floor(this.state().progress * this.text.length);
    // 단어 경계로 되돌리기
    const sp = this.text.lastIndexOf(" ", this.pos);
    this.pos = Math.max(0, sp > this.pos - 12 ? sp + 1 : this.pos);
    this.playing = false;
    this.stopSpeech();
    this.stopTimer();
    this.emit();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  /** 초 단위 이동 (±5초 버튼) */
  skip(seconds: number) {
    const cur = this.state().progress * this.text.length;
    this.seekChar(cur + seconds * this.speed);
  }

  /** 0..1 */
  seek(ratio: number) {
    this.seekChar(ratio * this.text.length);
  }

  private seekChar(c: number) {
    c = Math.max(0, Math.min(this.text.length, Math.round(c)));
    const sp = this.text.lastIndexOf(" ", c);
    c = sp >= 0 && c - sp < 12 ? sp + 1 : c;
    const wasPlaying = this.playing;
    this.stopSpeech();
    this.pos = c;
    if (wasPlaying && c < this.text.length) this.speakFrom(c);
    else if (c >= this.text.length) this.finish();
    this.emit();
  }

  setRate(r: number) {
    const wasPlaying = this.playing;
    if (wasPlaying) this.pause();
    this.rate = r;
    if (wasPlaying) this.play();
    this.emit();
  }

  stop() {
    this.stopSpeech();
    this.playing = false;
    this.pos = 0;
    this.emit();
  }

  private finish() {
    this.playing = false;
    this.pos = this.text.length;
    this.stopTimer();
    this.emit();
    this.onEnd?.();
  }

  private stopSpeech() {
    this.token++;
    if (this.supported) window.speechSynthesis.cancel();
  }

  private speakFrom(c: number) {
    const my = ++this.token;
    const synth = window.speechSynthesis;
    synth.cancel();
    const idx = this.sentences.findIndex(([s, e]) => c >= s && c < e);
    if (idx < 0) return this.finish();
    const chunks = this.sentences.slice(idx).map(([s, e], i) => [i === 0 ? c : s, e] as [number, number]);

    const speakChunk = (i: number) => {
      if (my !== this.token) return;
      if (i >= chunks.length) return this.finish();
      const [s, e] = chunks[i];
      const u = new SpeechSynthesisUtterance(this.text.slice(s, e));
      u.lang = "ko-KR";
      if (this.voice) u.voice = this.voice;
      u.rate = this.rate;
      u.onstart = () => {
        if (my !== this.token) return;
        this.sentenceStart = s;
        this.sentenceStartedAt = performance.now();
        this.pos = s;
      };
      u.onboundary = (ev) => {
        if (my !== this.token || !ev.charIndex) return;
        // 실제 읽은 위치로 속도 보정
        const t = (performance.now() - this.sentenceStartedAt) / 1000;
        if (t > 0.5) this.cps = 0.8 * this.cps + 0.2 * (ev.charIndex / t / this.rate);
      };
      u.onend = () => {
        if (my !== this.token) return;
        const t = (performance.now() - this.sentenceStartedAt) / 1000;
        if (t > 1 && e - s > 8) this.cps = 0.7 * this.cps + 0.3 * ((e - s) / t / this.rate);
        this.pos = e;
        speakChunk(i + 1);
      };
      u.onerror = (ev) => {
        if (my !== this.token || ev.error === "interrupted" || ev.error === "canceled") return;
        this.playing = false;
        this.emit();
      };
      synth.speak(u);
    };
    this.sentenceStart = c;
    this.sentenceStartedAt = performance.now();
    speakChunk(0);
  }

  private startTimer() {
    this.stopTimer();
    this.timer = setInterval(() => this.emit(), 250);
  }
  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}

export function fmtTime(sec: number) {
  if (!isFinite(sec)) return "0:00";
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
