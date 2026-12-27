export type Resultado = 'acerto' | 'pulo' | 'tempo'
export interface Registro {
  palavra: string
  /** "tempo" = a palavra estava na tela quando a rodada acabou. */
  resultado: Resultado
  naTela?: boolean
  /** Regra da carta no modo Caos. */
  regra?: string
}
/** Vence quem acerta mais palavras. O total conta todas as que apareceram na tela. */
export interface Contagem {
  acertos: number
  total: number
}

export const contar = (registros: Registro[]): Contagem => ({
  acertos: registros.filter((r) => r.resultado === 'acerto').length,
  total: registros.length,
})
export const somar = (a: Contagem | undefined, b: Contagem): Contagem => ({
  acertos: (a?.acertos ?? 0) + b.acertos,
  total: (a?.total ?? 0) + b.total,
})
export const palavras = (n: number) => (n === 1 ? 'palavra' : 'palavras')

/** Correção depois da rodada: alterna entre acertou e não acertou. */
export function corrigir(registros: Registro[], indice: number): Registro[] {
  return registros.map((r, i) =>
    i !== indice ? r : { ...r, resultado: r.resultado === 'acerto' ? (r.naTela ? 'tempo' : 'pulo') : 'acerto' },
  )
}
