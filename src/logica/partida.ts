import type { Dificuldade, Tema } from '../dados/temas'
import { contar, somar, type Contagem, type Registro } from './contagem'

export interface Participante {
  id: string
  nome: string
}
export type Modo = 'classico' | 'caos' | 'bomba' | 'impostor'
export interface Partida {
  /** Ausente em partidas salvas antes do modo Caos = clássico. */
  modo?: Modo
  /** Regras do Caos que a turma desligou. */
  semRegras?: string[]
  tipo: 'individual' | 'equipes'
  participantes: Participante[]
  temas: string[]
  /** Cópia dos temas da turma no início: editar ou apagar depois não afeta a partida. */
  temasDaTurma?: Tema[]
  dificuldades: Dificuldade[]
  rodadas: number
  /** Segundos por rodada. Fixo na partida inteira, para todos terem o mesmo tempo. */
  duracao?: number
  /** Quantas vezes já foram jogadas. */
  vez: number
  placar: Record<string, Contagem>
  /** Rodada terminada, esperando a conferência das palavras. */
  pendente: Registro[] | null
  /** Todas as rodadas confirmadas, usadas nos prêmios. */
  historico?: { id: string; registros: Registro[] }[]
  /** Modo Impostor: quem mente nesta vez, pontos extras e acusações já feitas. */
  impostor?: string
  bonus?: Record<string, number>
  casos?: { quem: string; impostor: string; acusado: string }[]
}

export const daVez = (p: Partida) => p.participantes[p.vez % p.participantes.length]
export const rodadaAtual = (p: Partida) => Math.floor(p.vez / p.participantes.length) + 1
export const acabou = (p: Partida) => p.vez >= p.rodadas * p.participantes.length

export function confirmarRodada(p: Partida, registros: Registro[]): Partida {
  const id = daVez(p).id
  return { ...p, vez: p.vez + 1, pendente: null, placar: { ...p.placar, [id]: somar(p.placar[id], contar(registros)) }, historico: [...(p.historico ?? []), { id, registros }] }
}

export const NOMES_MODO: Record<Modo, string> = { classico: 'Clássico', caos: 'Caos', bomba: 'Bomba', impostor: 'Impostor' }

/** Ordena por pontos: palavras acertadas mais o bônus do Impostor. Quem empata fica com a mesma posição. */
export function classificacao(p: Partida): { participante: Participante; acertos: number; total: number; pontos: number; posicao: number }[] {
  const lista = p.participantes
    .map((participante) => ({ participante, ...(p.placar[participante.id] ?? { acertos: 0, total: 0 }) }))
    .map((l) => ({ ...l, pontos: l.acertos + (p.bonus?.[l.participante.id] ?? 0) }))
    .sort((a, b) => b.pontos - a.pontos)
  return lista.map((l) => ({ ...l, posicao: lista.findIndex((x) => x.pontos === l.pontos) + 1 }))
}
