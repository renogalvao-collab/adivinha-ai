import type { Ajustes } from '../aparelho/guardar'
import { guiaDe, ORDEM_GUIAS, type Guiado } from '../dados/guias'
import { regraPorId } from '../dados/regras'
import { Botao, Tela } from '../componentes/basicos'
import { IconeRegra } from '../componentes/IconeRegra'

/** Lista aberta pelo botão "Como joga" da abertura. */
export function ComoJoga({ ajustes, aoVoltar, aoBasico, aoAbrir }: { ajustes: Ajustes; aoVoltar: () => void; aoBasico: () => void; aoAbrir: (g: Guiado) => void }) {
  return (
    <Tela titulo="Como joga" aoVoltar={aoVoltar}>
      <Botao tipo="leve" onClick={aoBasico}>Primeira vez? Veja o básico</Botao>
      <h2 className="rotulo">Os modos</h2>
      <div className="lista-guias">
        {ORDEM_GUIAS.map((m) => {
          const g = guiaDe(m, ajustes)
          return <button type="button" key={m} className={`m-${m}`} onClick={() => aoAbrir(m)}><IconeRegra nome={g.icone} /><span><strong>{g.nome}</strong>{g.ideia}</span></button>
        })}
      </div>
    </Tela>
  )
}

export function GuiaDoModo({ modo, ajustes, aoVoltar, botao, aoSeguir }: { modo: Guiado; ajustes: Ajustes; aoVoltar: () => void; botao: string; aoSeguir: () => void }) {
  const g = guiaDe(modo, ajustes)
  const regra = g.exemplo.regra ? regraPorId(g.exemplo.regra) : undefined
  return (
    <Tela titulo={g.nome} aoVoltar={aoVoltar} rodape={<Botao onClick={aoSeguir}>{botao}</Botao>}>
      <p className="texto-grande">{g.ideia}</p>
      <section className="cena">
        <h2 className="rotulo">Exemplo</h2>
        <div className="cena-carta" style={regra && { background: regra.cor, color: regra.texto }}>
          <b>{g.exemplo.palavra}</b>
          {regra && <span style={{ background: regra.texto, color: regra.cor }}><IconeRegra nome={regra.icone} />{regra.nome}</span>}
        </div>
        <ul>{g.exemplo.falas.map((f) => <li key={f.fala}><small>{f.quem}</small>{f.fala}</li>)}</ul>
        <p>{g.exemplo.fim}</p>
      </section>
      <h2 className="rotulo">Passo a passo</h2>
      <ol className="passos">
        {g.passos.map((p, i) => <li key={p.titulo}><b>{i + 1}</b><span><strong>{p.titulo}</strong>{p.texto}</span></li>)}
      </ol>
      <p className="previsao"><strong>Quem vence</strong>{g.vence}</p>
    </Tela>
  )
}
