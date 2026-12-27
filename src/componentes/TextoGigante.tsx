import { useLayoutEffect, useRef } from 'react'

/** Usa a maior letra que cabe na caixa, sem cortar nem quebrar palavra no meio. */
export function TextoGigante({ children }: { children: string }) {
  const caixa = useRef<HTMLDivElement>(null)
  const texto = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const c = caixa.current!
    const t = texto.current!
    let vivo = true
    const ajustar = () => {
      if (!vivo || !c.clientWidth) return
      let menor = 12
      let maior = Math.max(c.clientHeight * 1.2, 24)
      while (maior - menor > 1) {
        const meio = (menor + maior) / 2
        t.style.fontSize = `${meio}px`
        if (t.scrollWidth <= c.clientWidth && t.offsetWidth <= c.clientWidth && t.offsetHeight <= c.clientHeight) menor = meio
        else maior = meio
      }
      t.style.fontSize = `${Math.floor(menor)}px`
    }
    ajustar()
    void document.fonts?.ready.then(ajustar)
    const obs = new ResizeObserver(ajustar)
    obs.observe(c)
    return () => { vivo = false; obs.disconnect() }
  }, [children])

  return <div className="gigante" ref={caixa}><span ref={texto}>{children}</span></div>
}
