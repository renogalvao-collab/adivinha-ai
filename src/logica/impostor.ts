import type { Registro } from './contagem'
import { confirmarRodada, daVez, type Participante, type Partida } from './partida'

export const MINIMO_IMPOSTOR = 4
/** Pontos para quem descobre o impostor, ou para o impostor que escapa. */
export const BONUS = 2

/** Quem dá as dicas nesta vez, em ordem a partir de quem adivinha. */
export function quemDaDicas(p: Partida): Participante[] {
  const i = p.vez % p.participantes.length
  return [...p.participantes.slice(i + 1), ...p.participantes.slice(0, i)]
}

/** Sorteio puro: qualquer compensação daria pista de quem é. */
export function sortearImpostor(p: Partida, aleatorio: () => number = Math.random): Partida {
  const lista = quemDaDicas(p)
  return { ...p, impostor: lista[Math.min(lista.length - 1, Math.floor(aleatorio() * lista.length))].id }
}

export function acusar(p: Partida, acusado: string, registros: Registro[]): Partida {
  const quem = daVez(p).id
  const impostor = p.impostor!
  const ganhou = acusado === impostor ? quem : impostor
  return {
    ...confirmarRodada(p, registros), impostor: undefined,
    bonus: { ...p.bonus, [ganhou]: (p.bonus?.[ganhou] ?? 0) + BONUS },
    casos: [...(p.casos ?? []), { quem, impostor, acusado }],
  }
}

/** Minutos aproximados: a rodada, 10 s para cada papel secreto e 45 s de conferência e acusação. */
export const minutosImpostor = (pessoas: number, rodadas: number, duracao: number) =>
  Math.round((pessoas * rodadas * (duracao + (pessoas - 1) * 10 + 45)) / 60)
