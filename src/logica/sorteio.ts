import type { Dificuldade, Tema } from '../dados/temas'

export interface Carta {
  palavra: string
  temaId: string
  dificuldade: Dificuldade
}
/** Palavras que já saíram, por tema. */
export type Usadas = Record<string, string[]>

const chave = (p: string) => p.toLocaleLowerCase('pt-BR')

const TODAS: Dificuldade[] = ['facil', 'media', 'dificil']

export function montarBaralho(temas: Tema[], dificuldades: Dificuldade[]): Carta[] {
  return temas.flatMap((t) =>
    (t.semDificuldade ? TODAS : dificuldades).flatMap((d) => t.palavras[d].map((palavra) => ({ palavra, temaId: t.id, dificuldade: d }))),
  )
}

/** Sorteia uma carta que ainda não saiu. Só repete depois que o baralho inteiro acabar. */
export function sortear(
  baralho: Carta[],
  usadas: Usadas,
  aleatorio: () => number = Math.random,
): { carta: Carta; usadas: Usadas } {
  if (baralho.length === 0) throw new Error('Baralho vazio')
  const jaSaiu = new Set(Object.entries(usadas).flatMap(([t, ps]) => ps.map((p) => `${t}|${chave(p)}`)))
  let livres = baralho.filter((c) => !jaSaiu.has(`${c.temaId}|${chave(c.palavra)}`))
  let base = usadas

  if (livres.length === 0) {
    // Acabou: devolve ao monte só as cartas deste baralho, evitando repetir a última logo em seguida.
    base = {}
    for (const [t, ps] of Object.entries(usadas)) {
      const doBaralho = new Set(baralho.filter((c) => c.temaId === t).map((c) => chave(c.palavra)))
      base[t] = ps.filter((p) => !doBaralho.has(chave(p)))
    }
    const ultimas = new Set(
      Object.values(usadas).map((ps) => ps[ps.length - 1]).filter(Boolean).map(chave),
    )
    const semUltimas = baralho.filter((c) => !ultimas.has(chave(c.palavra)))
    livres = semUltimas.length ? semUltimas : baralho
  }

  const carta = livres[Math.floor(aleatorio() * livres.length)]
  const novas: Usadas = { ...base }
  // A mesma palavra pode existir em dois temas misturados: marca em todos.
  for (const c of baralho) {
    if (chave(c.palavra) === chave(carta.palavra)) novas[c.temaId] = [...(novas[c.temaId] ?? []), c.palavra]
  }
  return { carta, usadas: novas }
}
