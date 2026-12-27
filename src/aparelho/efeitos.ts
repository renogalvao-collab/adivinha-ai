import { AJUSTES_PADRAO, type Ajustes } from './guardar'

let ajustes: Ajustes = AJUSTES_PADRAO
export const usarAjustes = (a: Ajustes) => { ajustes = a }

let ctx: AudioContext | null = null

/** Navegadores só liberam som depois de um toque: chame em botões. */
export function liberarSom() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const sessao = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (sessao) sessao.type = 'playback' // iPhone: tenta tocar mesmo no silencioso
  } catch { /* sem som */ }
}

function nota(freq: number, inicio: number, dur: number, tipo: OscillatorType = 'square', volume = 0.18, ate?: number) {
  if (!ctx) return
  const t = ctx.currentTime + inicio
  const osc = ctx.createOscillator()
  const ganho = ctx.createGain()
  osc.type = tipo
  osc.frequency.setValueAtTime(freq, t)
  if (ate) osc.frequency.exponentialRampToValueAtTime(ate, t + dur)
  ganho.gain.setValueAtTime(volume, t)
  ganho.gain.exponentialRampToValueAtTime(0.001, t + dur)
  osc.connect(ganho).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + dur)
}

const SONS = {
  toque: () => nota(520, 0, 0.06, 'triangle'),
  contagem: () => nota(440, 0, 0.16, 'square'),
  ja: () => { nota(880, 0, 0.4, 'square'); nota(1108, 0, 0.4, 'square', 0.1) },
  acerto: () => [660, 880, 1320].forEach((f, i) => nota(f, i * 0.07, 0.18)),
  combo: () => [660, 880, 1100, 1320, 1760].forEach((f, i) => nota(f, i * 0.06, 0.22, 'sawtooth', 0.14)),
  pulo: () => nota(420, 0, 0.32, 'sawtooth', 0.18, 130),
  relogio: () => nota(1200, 0, 0.05, 'square', 0.14),
  fim: () => [392, 392, 294].forEach((f, i) => nota(f, i * 0.22, i === 2 ? 0.9 : 0.18, 'sawtooth', 0.22)),
}
const VIBRACOES: Partial<Record<keyof typeof SONS, number | number[]>> = {
  contagem: 40, ja: 150, acerto: [60, 40, 60], combo: [50, 30, 50, 30, 140], pulo: 220, fim: [300, 100, 500],
}

export function efeito(nome: keyof typeof SONS) {
  if (ajustes.som) SONS[nome]()
  const v = VIBRACOES[nome]
  if (ajustes.vibracao && v) navigator.vibrate?.(v)
}
