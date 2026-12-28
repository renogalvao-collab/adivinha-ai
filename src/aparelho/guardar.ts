import type { Pavio } from '../logica/bomba'
import { DURACOES, DURACOES_CAOS, DURACOES_IMPOSTOR } from '../config'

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
  duracaoImpostor: number
  /** Modo Bomba. 0 e 'auto' = o jogo escolhe pelo número de participantes. */
  vidas: number
  pavio: Pavio | 'auto'
}
export const AJUSTES_PADRAO: Ajustes = { som: true, vibracao: true, controle: 'inclinar', duracao: DURACOES[0], duracaoCaos: DURACOES_CAOS[0], duracaoImpostor: DURACOES_IMPOSTOR[0], vidas: 0, pavio: 'auto' }
