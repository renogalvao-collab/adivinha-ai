import type { Regra } from '../dados/regras'

/**
 * Sorteia uma das regras escolhidas pela turma.
 * A Livre, se estiver ligada, mantém a chance dela (40%) com qualquer combinação.
 * Regra maluca não sai duas vezes seguidas, a não ser que seja a única.
 */
export function sortearRegra(regras: Regra[], anterior?: string, aleatorio: () => number = Math.random): Regra {
  const livre = regras.find((r) => r.id === 'livre')
  const malucas = regras.filter((r) => r !== livre)
  if (livre && (!malucas.length || aleatorio() < livre.chance / 100)) return livre
  const semRepetir = malucas.filter((r) => r.id !== anterior)
  const lista = semRepetir.length ? semRepetir : malucas
  let alvo = aleatorio() * lista.reduce((s, r) => s + r.chance, 0)
  return lista.find((r) => (alvo -= r.chance) < 0) ?? lista[lista.length - 1]
}
