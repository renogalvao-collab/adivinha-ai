import lista from './regras.json'

export interface Regra {
  id: string
  nome: string
  explicacao: string
  /** Peso no sorteio: 40 em um total de 100 = 40% das cartas. */
  chance: number
  cor: string
  texto: string
  icone: string
}
export const REGRAS: Regra[] = lista
export const regraPorId = (id?: string) => REGRAS.find((r) => r.id === id)
