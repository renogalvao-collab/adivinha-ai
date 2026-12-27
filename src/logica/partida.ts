import type { Dificuldade } from '../dados/temas'
import type { Registro } from './pontuacao'

export interface Participante {
  id: string
  nome: string
}
export interface Partida {
  tipo: 'individual' | 'equipes'
  participantes: Participante[]
  temas: string[]
  dificuldades: Dificuldade[]
  rodadas: number
  /** Quantas vezes já foram jogadas. */
  vez: number
  placar: Record<string, number>
  /** Rodada terminada, esperando a conferência das palavras. */
  pendente: Registro[] | null
}

export const daVez = (p: Partida) => p.participantes[p.vez % p.participantes.length]
export const rodadaAtual = (p: Partida) => Math.floor(p.vez / p.participantes.length) + 1
export const acabou = (p: Partida) => p.vez >= p.rodadas * p.participantes.length

export function confirmarRodada(p: Partida, pontos: number): Partida {
  const id = daVez(p).id
  return { ...p, vez: p.vez + 1, pendente: null, placar: { ...p.placar, [id]: (p.placar[id] ?? 0) + pontos } }
}

/** Ordena o placar; quem empata fica com a mesma posição. */
export function classificacao(p: Partida): { participante: Participante; pontos: number; posicao: number }[] {
  const lista = p.participantes
    .map((participante) => ({ participante, pontos: p.placar[participante.id] ?? 0 }))
    .sort((a, b) => b.pontos - a.pontos)
  return lista.map((l) => ({ ...l, posicao: lista.findIndex((x) => x.pontos === l.pontos) + 1 }))
}
