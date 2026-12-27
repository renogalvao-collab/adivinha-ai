import { useEffect, useState, type ReactNode } from 'react'

/**
 * Área de jogo sempre na horizontal. Se o aparelho não girar a página
 * (iPhone com rotação travada, por exemplo), giramos o conteúdo.
 */
export function Palco({ lado, classe, children }: { lado: 1 | -1; classe: string; children: ReactNode }) {
  const [t, setT] = useState({ l: innerWidth, a: innerHeight })
  useEffect(() => {
    const medir = () => setT({ l: innerWidth, a: innerHeight })
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])
  const emPe = t.a > t.l
  const estilo = emPe
    ? { width: t.a, height: t.l, left: (t.l - t.a) / 2, top: (t.a - t.l) / 2, transform: `rotate(${lado * 90}deg)` }
    : { width: t.l, height: t.a, left: 0, top: 0 }
  return <main className={`palco ${classe}`} style={estilo}>{children}</main>
}
