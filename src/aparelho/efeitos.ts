import { AJUSTES_PADRAO, type Ajustes } from './guardar'

let ajustes: Ajustes = AJUSTES_PADRAO
export const usarAjustes = (a: Ajustes) => { ajustes = a }

let ctx: AudioContext | null = null
let saida: AudioNode | null = null
/** O sistema pode calar o áudio (ligação, outro app, tela bloqueada). Nesse caso, o próximo toque cria outro. */
let refazer = false
let mudo: HTMLAudioElement | null = null

type Sessao = { audioSession?: { type: string } }

function criar() {
  void ctx?.close().catch(() => {})
  ctx = new AudioContext()
  // Volume de festa: reforça os sons, e o compressor evita que estourem.
  const reforco = ctx.createGain()
  reforco.gain.value = 3
  const compressor = ctx.createDynamicsCompressor()
  reforco.connect(compressor).connect(ctx.destination)
  saida = reforco
  refazer = false
}

/** iPhone: pede para tocar mesmo com a chave de silencioso ligada. */
function ignorarSilencioso() {
  const sessao = (navigator as unknown as Sessao).audioSession
  if (sessao) { sessao.type = 'playback'; return }
  // iPhones antigos não têm essa opção: um áudio mudo em repetição tem o mesmo efeito.
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return
  if (!mudo) {
    const n = 8000
    const wav = new DataView(new ArrayBuffer(44 + n))
    const texto = (p: number, t: string) => [...t].forEach((c, k) => wav.setUint8(p + k, c.charCodeAt(0)))
    texto(0, 'RIFF'); wav.setUint32(4, 36 + n, true); texto(8, 'WAVEfmt '); wav.setUint32(16, 16, true)
    wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, 8000, true); wav.setUint32(28, 8000, true)
    wav.setUint16(32, 1, true); wav.setUint16(34, 8, true); texto(36, 'data'); wav.setUint32(40, n, true)
    for (let k = 0; k < n; k++) wav.setUint8(44 + k, 128)
    mudo = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })))
    mudo.loop = true
  }
  if (mudo.paused) void mudo.play().catch(() => {})
}

/** Navegadores só liberam som dentro de um toque: roda em todos eles. */
function liberarSom() {
  if (!ajustes.som) return
  try {
    ignorarSilencioso()
    if (!ctx || refazer || ctx.state === 'closed') criar()
    const c = ctx!
    if (c.state === 'running') return
    void c.resume().catch(() => {})
    setTimeout(() => { if (c === ctx && c.state !== 'running') refazer = true }, 500)
  } catch { /* aparelho sem som */ }
}

if (typeof window !== 'undefined') {
  for (const e of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(e, liberarSom, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { mudo?.pause(); refazer = true } else void ctx?.resume().catch(() => {})
  })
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
  fonte.connect(filtro).connect(ganho).connect(saida!)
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
  osc.connect(ganho).connect(saida!)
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

function tocar(nome: keyof typeof SONS) {
  if (!ctx) return
  if (ctx.state === 'running') return SONS[nome]()
  // Ainda acordando: toca assim que puder, mas nunca atrasado.
  const c = ctx
  const pedido = performance.now()
  void c.resume().then(() => { if (c === ctx && performance.now() - pedido < 300) SONS[nome]() }).catch(() => {})
}

export function efeito(nome: keyof typeof SONS) {
  if (ajustes.som) tocar(nome)
  const v = VIBRACOES[nome]
  if (ajustes.vibracao && v) navigator.vibrate?.(v)
}

/** Toca uma amostra e diz se o aparelho aceitou o som. */
export async function testarSom(): Promise<boolean> {
  liberarSom()
  tocar('acerto')
  await new Promise((r) => setTimeout(r, 600))
  return ctx?.state === 'running'
}
