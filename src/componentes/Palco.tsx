import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Área de jogo sempre na horizontal. Se o aparelho não girar a página
 * (iPhone com rotação travada, por exemplo), giramos o conteúdo.
 */
export function Palco({ lado, classe, cores, children }: { lado: 1 | -1; classe: string; cores?: { fundo: string; texto: string }; children: ReactNode }) {
  const [t, setT] = useState({ l: innerWidth, a: innerHeight })
  const moldura = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const m = moldura.current!
    const medir = () => setT({ l: m.clientWidth, a: m.clientHeight })
    medir()
    const obs = new ResizeObserver(medir)
    obs.observe(m)
    return () => obs.disconnect()
  }, [])
  const emPe = t.a > t.l
  const estilo = emPe
    ? { width: t.a, height: t.l, left: (t.l - t.a) / 2, top: (t.a - t.l) / 2, transform: `rotate(${lado * 90}deg)` }
    : { width: t.l, height: t.a, left: 0, top: 0 }
  return <div className="moldura" ref={moldura}><main className={`palco ${classe}`} style={cores ? { ...estilo, background: cores.fundo, color: cores.texto } : estilo}>{children}</main></div>
}
