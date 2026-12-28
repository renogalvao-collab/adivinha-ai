export type Dificuldade = 'facil' | 'media' | 'dificil'
export const DIFICULDADES: { id: Dificuldade; nome: string }[] = [
  { id: 'facil', nome: 'Fácil' },
  { id: 'media', nome: 'Média' },
  { id: 'dificil', nome: 'Difícil' },
]
export interface Tema {
  id: string
  nome: string
  ordem: number
  cor: string
  /** Temas da turma não têm nível: entram em qualquer dificuldade. */
  semDificuldade?: boolean
  palavras: Record<Dificuldade, string[]>
}

// Qualquer arquivo .json colocado na pasta "temas" vira um tema do jogo.
const arquivos = import.meta.glob<Omit<Tema, 'id'>>('./temas/*.json', { eager: true, import: 'default' })

export const TEMAS: Tema[] = Object.entries(arquivos)
  .map(([caminho, t]) => ({ ...t, id: caminho.split('/').pop()!.replace('.json', '') }))
  .sort((a, b) => a.ordem - b.ordem)
