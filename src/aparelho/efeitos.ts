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

/** Ruído grave que vai sumindo: a explosão. */
function estouro(dur: number) {
  if (!ctx) return
  const dados = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate)
  const canal = dados.getChannelData(0)
  for (let i = 0; i < canal.length; i++) canal[i] = (Math.random() * 2 - 1) * (1 - i / canal.length) ** 3
  const fonte = ctx.createBufferSource()
  const filtro = ctx.createBiquadFilter()
  const ganho = ctx.createGain()
  fonte.buffer = dados
  filtro.type = 'lowpass'
  filtro.frequency.setValueAtTime(3000, ctx.currentTime)
  filtro.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + dur)
  ganho.gain.value = 0.7
  fonte.connect(filtro).connect(ganho).connect(ctx.destination)
  fonte.start()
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
  pulo: () => nota(420, 0, 0.32, 'sawtooth', 0.18, 130),
  relogio: () => nota(1200, 0, 0.05, 'square', 0.14),
  tique: () => nota(1500, 0, 0.04, 'square', 0.13),
  explosao: () => { estouro(1.6); nota(160, 0, 1.2, 'sawtooth', 0.3, 30) },
  fim: () => [392, 392, 294].forEach((f, i) => nota(f, i * 0.22, i === 2 ? 0.9 : 0.18, 'sawtooth', 0.22)),
}
const VIBRACOES: Partial<Record<keyof typeof SONS, number | number[]>> = {
  contagem: 40, ja: 150, acerto: [60, 40, 60], pulo: 220, tique: 12, explosao: [600, 80, 400], fim: [300, 100, 500],
}

export function efeito(nome: keyof typeof SONS) {
  if (ajustes.som) SONS[nome]()
  const v = VIBRACOES[nome]
  if (ajustes.vibracao && v) navigator.vibrate?.(v)
}
