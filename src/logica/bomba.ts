import type { Dificuldade, Tema } from '../dados/temas'
import type { Participante, Partida } from './partida'

/** Tempo secreto, em segundos com palavra na tela. A troca de mão não conta. */
export const PAVIOS = { curto: [15, 40], medio: [20, 60], longo: [30, 90] } as const
export type Pavio = keyof typeof PAVIOS
/** Equilíbrio: pouca gente, bomba rápida e mais vidas; muita gente, bomba que roda mais e menos vidas. */
export const pavioPara = (pessoas: number): Pavio => (pessoas <= 4 ? 'curto' : pessoas <= 7 ? 'medio' : 'longo')
export const vidasPara = (pessoas: number) => (pessoas <= 4 ? 3 : pessoas <= 7 ? 2 : 1)

/** Duração aproximada da partida, em minutos. Supõe 10 s por palavra, 7 s por troca e 20 s entre bombas. */
export function minutosPrevistos(pessoas: number, vidas: number, pavio: Pavio): number {
  const [a, b] = PAVIOS[pavio]
  const media = (a + b) / 2
  const explosoes = (pessoas - 1) * vidas + (vidas - 1) / 2
  return Math.max(1, Math.round((explosoes * (media + (media / 10) * 7 + 20)) / 60))
}

/** Toda pessoa que recebe a bomba tem pelo menos este tempo. */
export const RESPIRO = 5_000
export const VIDAS = [1, 2, 3, 5]

export interface PartidaBomba {
  tipo: Partida['tipo']
  participantes: Participante[]
  temas: string[]
  temasDaTurma?: Tema[]
  dificuldades: Dificuldade[]
  vidas: number
  /** 'auto' acompanha quantas pessoas ainda estão no jogo. Ausente em partidas antigas = médio. */
  pavio?: Pavio | 'auto'
  restam: Record<string, number>
  acertos: Record<string, number>
  /** Quem saiu, do primeiro ao último. */
  sairam: string[]
  /** Quem começa com a próxima bomba. */
  portador: string
  explosoes: number
  /** Bomba que explodiu, esperando a turma confirmar com quem estava. */
  pendente: Explosao | null
}
export interface Explosao {
  quem: string
  palavra: string
  acertos: Record<string, number>
}

export function novaBomba(base: Pick<PartidaBomba, 'tipo' | 'participantes' | 'temas' | 'temasDaTurma' | 'dificuldades' | 'vidas' | 'pavio'>): PartidaBomba {
  return {
    ...base, restam: Object.fromEntries(base.participantes.map((p) => [p.id, base.vidas])),
    acertos: {}, sairam: [], portador: base.participantes[0].id, explosoes: 0, pendente: null,
  }
}

/** Em milissegundos. */
export function sortearPavio(b: PartidaBomba, aleatorio: () => number = Math.random) {
  const [min, max] = PAVIOS[b.pavio === 'auto' ? pavioPara(vivos(b).length) : b.pavio ?? 'medio']
  return 1000 * (min + aleatorio() * (max - min))
}

/** Intervalo entre os tiques: de 1 segundo até bem rápido no fim. */
export const intervaloTique = (restante: number, total: number) => 170 + 830 * Math.max(0, Math.min(1, restante / total))

export const vivos = (b: PartidaBomba) => b.participantes.filter((p) => b.restam[p.id] > 0)
export const acabouBomba = (b: PartidaBomba) => vivos(b).length <= 1
export const nomeDe = (b: PartidaBomba, id: string) => b.participantes.find((p) => p.id === id)?.nome ?? ''

/** Próxima pessoa da roda que ainda tem vida. */
export function proximo(b: PartidaBomba, id: string): string {
  const n = b.participantes.length
  const i = b.participantes.findIndex((p) => p.id === id)
  for (let k = 1; k <= n; k++) {
    const p = b.participantes[(i + k) % n]
    if (b.restam[p.id] > 0) return p.id
  }
  return id
}

/** Tira a vida de quem a turma confirmou. null = foi engano, ninguém perde. */
export function confirmarExplosao(b: PartidaBomba, quem: string | null): PartidaBomba {
  const rodada = b.pendente?.acertos ?? {}
  const acertos = Object.fromEntries(b.participantes.map((p) => [p.id, (b.acertos[p.id] ?? 0) + (rodada[p.id] ?? 0)]))
  const nova = { ...b, acertos, pendente: null, explosoes: b.explosoes + 1 }
  if (!quem) return { ...nova, portador: b.pendente?.quem ?? b.portador }
  nova.restam = { ...b.restam, [quem]: b.restam[quem] - 1 }
  const saiu = nova.restam[quem] <= 0
  if (saiu) nova.sairam = [...b.sairam, quem]
  // Quem perdeu a vida recomeça; se saiu do jogo, a bomba vai para o próximo.
  return { ...nova, portador: saiu ? proximo(nova, quem) : quem }
}

/** Do vencedor ao primeiro que saiu. */
export function ordemFinal(b: PartidaBomba): Participante[] {
  const saiu = [...b.sairam].reverse().map((id) => b.participantes.find((p) => p.id === id)!)
  return [...vivos(b), ...saiu]
}
