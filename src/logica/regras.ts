import type { Regra } from '../dados/regras'

/** Sorteia pela chance de cada regra. Regra maluca nunca sai duas vezes seguidas; a Livre pode. */
export function sortearRegra(regras: Regra[], anterior?: string, aleatorio: () => number = Math.random): Regra {
  const total = regras.reduce((s, r) => s + r.chance, 0)
  const escolher = (lista: Regra[], x: number) => {
    let alvo = x * lista.reduce((s, r) => s + r.chance, 0)
    return lista.find((r) => (alvo -= r.chance) < 0) ?? lista[lista.length - 1]
  }
  const livre = regras.find((r) => r.id === 'livre')
  if (livre && aleatorio() < livre.chance / total) return livre
  const malucas = regras.filter((r) => r !== livre)
  const semRepetir = malucas.filter((r) => r.id !== anterior)
  return escolher(semRepetir.length ? semRepetir : regras, aleatorio())
}
