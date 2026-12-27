export type Resultado = 'acerto' | 'pulo' | 'tempo'
export interface Registro {
  palavra: string
  resultado: Resultado
  /** Valor da carta sem combo. No Clássico é sempre 1. */
  pontosBase: number
  /** Era a palavra que estava na tela quando o tempo acabou. */
  naTela?: boolean
}
export interface RegistroPontuado extends Registro {
  pontos: number
  combo: boolean
}

export const ACERTOS_PARA_COMBO = 3

/** Recalcula tudo desde o começo, então corrigir uma carta corrige também o combo. */
export function pontuar(registros: Registro[]): { cartas: RegistroPontuado[]; total: number; sequencia: number } {
  let sequencia = 0
  let total = 0
  const cartas = registros.map((r) => {
    if (r.resultado === 'acerto') sequencia++
    else if (r.resultado === 'pulo') sequencia = 0
    const combo = r.resultado === 'acerto' && sequencia >= ACERTOS_PARA_COMBO
    const pontos = r.resultado === 'acerto' ? r.pontosBase * (combo ? 2 : 1) : 0
    total += pontos
    return { ...r, pontos, combo }
  })
  return { cartas, total, sequencia }
}

/** Correção depois da rodada: alterna entre acertou e não acertou. */
export function corrigir(registros: Registro[], indice: number): Registro[] {
  return registros.map((r, i) =>
    i !== indice ? r : { ...r, resultado: r.resultado === 'acerto' ? (r.naTela ? 'tempo' : 'pulo') : 'acerto' },
  )
}
