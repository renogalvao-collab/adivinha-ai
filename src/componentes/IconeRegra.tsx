import type React from "react"
const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 10, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const DESENHOS: Record<string, React.ReactNode> = {
  balao: <><path d="M12 14h76v52H48L28 86V66H12z" fill="currentColor" /></>,
  mao: <path d="M30 56V26a7 7 0 0 1 14 0v-8a7 7 0 0 1 14 0v8a7 7 0 0 1 14 0v10a7 7 0 0 1 14 0v26c0 20-12 30-30 30-16 0-24-8-32-22L12 52c-3-7 7-12 12-5z" fill="currentColor" />,
  som: <><path d="M8 36h18l24-20v68L26 64H8z" fill="currentColor" /><path d="M64 36c8 8 8 20 0 28M78 22c17 16 17 40 0 56" {...T} /></>,
  um: <path d="M34 30 56 14v72M36 86h40" {...T} strokeWidth={16} />,
  pergunta: <><path d="M26 34c0-30 50-30 50 0 0 20-25 18-25 36" {...T} strokeWidth={15} /><circle cx="51" cy="89" r="9" fill="currentColor" /></>,
  nota: <><path d="M38 76V22l44-10v54" {...T} /><ellipse cx="26" cy="77" rx="15" ry="12" fill="currentColor" /><ellipse cx="70" cy="67" rx="15" ry="12" fill="currentColor" /></>,
  microfone: <><rect x="34" y="8" width="32" height="50" rx="16" fill="currentColor" /><path d="M20 44c0 38 60 38 60 0M50 74v16M30 91h40" {...T} /></>,
  mascara: <path fillRule="evenodd" fill="currentColor" d="M6 26c18-10 30-4 44 4 14-8 26-14 44-4 2 30-8 48-26 48-10 0-14-8-18-8s-8 8-18 8C14 74 4 56 6 26zM20 42c4 14 16 16 24 10-4-8-14-12-24-10zM80 42c-10-2-20 2-24 10 8 6 20 4 24-10z" />,
}
export function IconeRegra({ nome }: { nome: string }) {
  return <svg className="icone-regra" viewBox="0 0 100 100" aria-hidden="true">{DESENHOS[nome] ?? DESENHOS.balao}</svg>
}
