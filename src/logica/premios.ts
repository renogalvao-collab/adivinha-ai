import { contar, type Registro } from './contagem'
import type { Partida } from './partida'

export interface Premio {
  titulo: string
  quem: string[]
  motivo: string
}

/** Prêmios engraçados do fim. Só entra prêmio com um motivo de verdade, e empate acima de 2 não premia. */
export function premiar(p: Partida): Premio[] {
  const historico = p.historico ?? []
  const pessoas = p.participantes.map((x) => {
    const rodadas = historico.filter((h) => h.id === x.id).map((h) => h.registros)
    return { id: x.id, nome: x.nome, rodadas, todas: rodadas.flat() }
  })
  type Pessoa = (typeof pessoas)[number]
  const premio = (titulo: string, minimo: number, nota: (x: Pessoa) => number, motivo: (n: number) => string): Premio[] => {
    const notas = pessoas.map((x) => ({ nome: x.nome, n: nota(x) }))
    const melhor = Math.max(...notas.map((x) => x.n))
    const quem = notas.filter((x) => x.n === melhor).map((x) => x.nome)
    return melhor >= minimo && quem.length <= 2 ? [{ titulo, quem, motivo: motivo(melhor) }] : []
  }
  const acertosMalucos = (r: Registro[]) => r.filter((c) => c.resultado === 'acerto' && c.regra && c.regra !== 'livre').length
  const casos = p.casos ?? []
  const vezes = (n: number) => `${n} ${n === 1 ? 'vez' : 'vezes'}`
  return [
    ...premio('Cara de Pau', 1, (x) => casos.filter((c) => c.impostor === x.id && c.acusado !== x.id).length, (n) => `mentiu e escapou ${vezes(n)}`),
    ...premio('Detetive', 1, (x) => casos.filter((c) => c.quem === x.id && c.acusado === c.impostor).length, (n) => `achou o impostor ${vezes(n)}`),
    ...premio('Rei do Pulo', 2, (x) => x.todas.filter((r) => r.resultado === 'pulo').length, (n) => `pulou ${n} palavras`),
    ...premio('Rei do Caos', 2, (x) => acertosMalucos(x.todas), (n) => `${n} acertos com regra maluca`),
    ...premio('Foguete', 3, (x) => Math.max(0, ...x.rodadas.map((r) => contar(r).acertos)), (n) => `${n} acertos em uma rodada só`),
    ...premio('Na Mosca', 60, (x) => {
      const c = contar(x.todas)
      return c.acertos >= 3 ? Math.round((c.acertos / c.total) * 100) : 0
    }, (n) => `acertou ${n}% das palavras`),
    ...premio('Quase Lá', 2, (x) => x.todas.filter((r) => r.resultado === 'tempo').length, (n) => `ficou sem tempo em ${n} palavras`),
  ]
}
