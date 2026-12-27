/**
 * Detecção de inclinação.
 *
 * Trabalhamos com a direção "para cima" vista pelo celular, calculada a partir de
 * beta e gamma. Assim o resultado é o mesmo nos dois sentidos de rotação.
 *   angulo:  0  = tela em pé (na testa)
 *           -90 = tela para o chão   (acertou)
 *           +90 = tela para o teto   (pular)
 *   ladoX:  +1 / -1 = qual lateral do celular está para cima; perto de 0 = celular em pé
 */
export interface Leitura {
  angulo: number
  ladoX: number
}

const RAD = Math.PI / 180

export function lerOrientacao(beta: number, gamma: number): Leitura {
  const b = beta * RAD
  const g = gamma * RAD
  const z = Math.cos(b) * Math.cos(g)
  return { angulo: Math.asin(Math.max(-1, Math.min(1, z))) / RAD, ladoX: -Math.cos(b) * Math.sin(g) }
}

export const estaNaTesta = (l: Leitura) => Math.abs(l.angulo) < 28 && Math.abs(l.ladoX) > 0.7

export const ANGULO_DISPARO = 38
export const ANGULO_NEUTRO = 20
const TEMPO_DISPARO = 60 // ms segurando a inclinação: ignora trancos
const TEMPO_NEUTRO = 120 // ms parado no meio antes de aceitar outro movimento
const DESVIO_MAXIMO = 20

export type Movimento = 'acerto' | 'pulo'

export class DetectorInclinacao {
  /** Só fica verdadeiro depois que o celular volta à posição neutra. */
  armado = false
  private neutro = 0
  private desde: { zona: string; t: number } | null = null

  /** Cada pessoa segura de um jeito: a posição durante o 3-2-1 vira o "zero". */
  calibrar(angulos: number[]) {
    if (!angulos.length) return
    const o = [...angulos].sort((a, b) => a - b)
    const mediana = o[Math.floor(o.length / 2)]
    this.neutro = Math.max(-DESVIO_MAXIMO, Math.min(DESVIO_MAXIMO, mediana))
  }

  desarmar() {
    this.armado = false
    this.desde = null
  }

  amostra(angulo: number, t: number): Movimento | null {
    const a = angulo - this.neutro
    const zona = a <= -ANGULO_DISPARO ? 'acerto' : a >= ANGULO_DISPARO ? 'pulo' : Math.abs(a) <= ANGULO_NEUTRO ? 'neutro' : 'meio'
    if (this.desde?.zona !== zona) this.desde = { zona, t }
    const duracao = t - this.desde.t

    if (!this.armado) {
      if (zona === 'neutro' && duracao >= TEMPO_NEUTRO) this.armado = true
      return null
    }
    if ((zona === 'acerto' || zona === 'pulo') && duracao >= TEMPO_DISPARO) {
      this.desarmar()
      return zona
    }
    return null
  }
}
