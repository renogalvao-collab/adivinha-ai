import { DURACOES, DURACOES_CAOS } from '../config'

const PREFIXO = 'adivinha-ai:'

export function ler<T>(nome: string, padrao: T): T {
  try {
    const v = localStorage.getItem(PREFIXO + nome)
    return v === null ? padrao : (JSON.parse(v) as T)
  } catch {
    return padrao
  }
}
export function guardar(nome: string, valor: unknown) {
  try {
    localStorage.setItem(PREFIXO + nome, JSON.stringify(valor))
  } catch {
    // Memória cheia ou navegação privada: o jogo continua sem salvar.
  }
}

export interface Ajustes {
  som: boolean
  vibracao: boolean
  controle: 'inclinar' | 'tocar'
  /** Segundos de cada rodada no Clássico e no Caos. */
  duracao: number
  duracaoCaos: number
}
export const AJUSTES_PADRAO: Ajustes = { som: true, vibracao: true, controle: 'inclinar', duracao: DURACOES[0], duracaoCaos: DURACOES_CAOS[0] }
