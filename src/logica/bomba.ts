import type { Dificuldade, Tema } from '../dados/temas'
import type { Participante, Partida } from './partida'

/** O tempo é secreto: entre 20 e 60 segundos com palavra na tela. A troca de mão não conta. */
export const PAVIO_MIN = 20_000
export const PAVIO_MAX = 60_000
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

export function novaBomba(base: Pick<PartidaBomba, 'tipo' | 'participantes' | 'temas' | 'temasDaTurma' | 'dificuldades' | 'vidas'>): PartidaBomba {
  return {
    ...base, restam: Object.fromEntries(base.participantes.map((p) => [p.id, base.vidas])),
    acertos: {}, sairam: [], portador: base.participantes[0].id, explosoes: 0, pendente: null,
  }
}

export const sortearPavio = (aleatorio: () => number = Math.random) => PAVIO_MIN + aleatorio() * (PAVIO_MAX - PAVIO_MIN)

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
