import { lerOrientacao, type Leitura } from '../logica/inclinacao'

type ComPermissao = { requestPermission?: () => Promise<'granted' | 'denied'> }

/** No iPhone precisa ser chamada direto de um toque. Nos outros aparelhos não pergunta nada. */
export async function pedirPermissao(): Promise<boolean> {
  if (typeof DeviceOrientationEvent === 'undefined') return false
  const pedir = (DeviceOrientationEvent as unknown as ComPermissao).requestPermission
  if (!pedir) return true
  try {
    return (await pedir.call(DeviceOrientationEvent)) === 'granted'
  } catch {
    return false
  }
}

export function ouvirSensor(aoLer: (l: Leitura, t: number) => void): () => void {
  const ouvir = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return // computador sem sensor
    aoLer(lerOrientacao(e.beta, e.gamma), performance.now())
  }
  window.addEventListener('deviceorientation', ouvir)
  return () => window.removeEventListener('deviceorientation', ouvir)
}
