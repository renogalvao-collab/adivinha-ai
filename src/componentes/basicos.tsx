import type { ReactNode } from 'react'
import { efeito, liberarSom } from '../aparelho/efeitos'

export function Botao({ children, onClick, tipo = 'principal', disabled }: { children: ReactNode; onClick: () => void; tipo?: 'principal' | 'leve'; disabled?: boolean }) {
  return (
    <button type="button" className={`botao botao-${tipo}`} disabled={disabled} onClick={() => { liberarSom(); efeito('toque'); onClick() }}>
      {children}
    </button>
  )
}

/** Tela comum de cardápio: título em cima, conteúdo que rola, botão fixo embaixo. */
export function Tela({ titulo, aoVoltar, aoAjuda, rodape, children, classe = '' }: { titulo: string; aoVoltar?: () => void; aoAjuda?: () => void; rodape?: ReactNode; children: ReactNode; classe?: string }) {
  return (
    <main className={`tela ${classe}`}>
      <header className="topo">
        {aoVoltar && (
          <button type="button" className="voltar" onClick={aoVoltar} aria-label="Voltar"><Icone nome="voltar" /></button>
        )}
        <h1>{titulo}</h1>
        {aoAjuda && <button type="button" className="ajuda" onClick={aoAjuda}>Como joga</button>}
      </header>
      <div className="miolo">{children}</div>
      {rodape && <footer className="rodape">{rodape}</footer>}
    </main>
  )
}

const DESENHOS = {
  acerto: <path d="M14 54 38 78 86 24" />,
  pulo: <path d="M12 26 40 50 12 74M50 26 78 50 50 74M90 22v56" />,
  voltar: <path d="M62 18 30 50 62 82" />,
  pausa: <path d="M34 22v56M66 22v56" />,
  fechar: <path d="M24 24 76 76M76 24 24 76" />,
  tempo: <path d="M50 14a36 36 0 1 0 0 72 36 36 0 1 0 0-72M50 30v22l14 10" />,
  baixo: <path d="M50 12v70M22 56 50 84 78 56" />,
  cima: <path d="M50 88V18M22 44 50 16 78 44" />,
}
export function Icone({ nome }: { nome: keyof typeof DESENHOS }) {
  return (
    <svg className="icone" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="square" aria-hidden="true">
      {DESENHOS[nome]}
    </svg>
  )
}

export function Escolha<T extends string | number>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: { id: T; nome: string }[]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <div className="escolha" role="radiogroup" aria-label={rotulo}>
      <span className="rotulo">{rotulo}</span>
      <div className="opcoes">
        {opcoes.map((o) => (
          <button type="button" key={o.id} role="radio" aria-checked={o.id === valor} onClick={() => aoMudar(o.id)}>{o.nome}</button>
        ))}
      </div>
    </div>
  )
}
