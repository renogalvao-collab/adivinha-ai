import { useState } from 'react'
import { LINK_JOGO } from '../config'
import { deTexto, juntarPalavras, MAX_NOME, MAX_PALAVRAS, nomeLivre, paraTexto, type MeuTema } from '../logica/turma'
import { palavras as plural } from '../logica/contagem'
import { Botao, Icone, Tela } from '../componentes/basicos'

const novoId = () => `turma-${Date.now().toString(36)}`

export function Turma({ temas, aoMudar, aoAbrir, aoJogar, aoAjuda, aoVoltar }: { aoAjuda: () => void; aoJogar: (id: string) => void; temas: MeuTema[]; aoMudar: (t: MeuTema[]) => void; aoAbrir: (id: string) => void; aoVoltar: () => void }) {
  const [colando, setColando] = useState(false)
  const [texto, setTexto] = useState('')
  const recebido = deTexto(texto)
  const criar = (t: Omit<MeuTema, 'id'>) => {
    const id = novoId()
    aoMudar([...temas, { ...t, id, nome: t.nome && nomeLivre(t.nome, temas) }])
    aoAbrir(id)
  }
  return (
    <Tela titulo="Minha Turma" aoVoltar={aoVoltar} aoAjuda={aoAjuda} rodape={<Botao onClick={() => criar({ nome: '', palavras: [] })}>{temas.length ? 'Criar outro tema' : 'Criar tema'}</Botao>}>
      {temas.length === 0 && (
        <>
          <p className="texto-grande">Joguem com as palavras de vocês: amigos, bordões e piadas internas.</p>
          <div className="exemplo"><span>Na tela aparece</span><b>Tio Zé</b><span>A turma dá a dica: "Ele sempre queima o churrasco!" E você adivinha.</span></div>
          <ol className="passos">
            <li><b>1</b><span><strong>Crie um tema</strong>Dê um nome e escreva as palavras.</span></li>
            <li><b>2</b><span><strong>Toque em Jogar</strong>O botão fica ao lado do tema.</span></li>
            <li><b>3</b><span><strong>Celular na testa</strong>É igual aos outros modos, só que com as palavras de vocês.</span></li>
          </ol>
        </>
      )}
      {temas.length > 0 && <p className="texto-grande">Toque em Jogar para usar as palavras do tema.</p>}
      <div className="temas">
        {temas.map((t) => (
          <article key={t.id} className="tema-meu">
            <h2>{t.nome.trim() || 'Sem nome'}<small>{t.palavras.length} {plural(t.palavras.length)}</small></h2>
            <div className="linha-botoes">
              <button type="button" aria-label={`Editar ${t.nome}`} onClick={() => aoAbrir(t.id)}>Editar</button>
              <button type="button" className="jogar" aria-label={`Jogar com ${t.nome}`} disabled={!t.palavras.length} onClick={() => aoJogar(t.id)}>Jogar</button>
            </div>
          </article>
        ))}
      </div>
      {colando ? (
        <div className="colar">
          <label className="rotulo" htmlFor="recebido">Cole aqui a mensagem que recebeu</label>
          <textarea id="recebido" rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <p className="nota">{recebido ? `"${recebido.nome}" com ${recebido.palavras.length} ${plural(recebido.palavras.length)}.` : 'Segure o dedo no quadro e escolha Colar.'}</p>
          <div className="linha-botoes">
            <Botao tipo="leve" onClick={() => { setColando(false); setTexto('') }}>Cancelar</Botao>
            <Botao disabled={!recebido} onClick={() => recebido && criar(recebido)}>Salvar tema</Botao>
          </div>
        </div>
      ) : <Botao tipo="leve" onClick={() => setColando(true)}>Colar tema de um amigo</Botao>}
      <p className="nota">Os temas ficam só neste aparelho. Se apagar o jogo, eles somem: mande para alguém para ter uma cópia.</p>
    </Tela>
  )
}

export function EditarTema({ tema, aoMudar, aoApagar, aoVoltar }: { tema: MeuTema; aoMudar: (t: MeuTema) => void; aoApagar: () => void; aoVoltar: () => void }) {
  const [texto, setTexto] = useState('')
  const [apagando, setApagando] = useState(false)
  const [recado, setRecado] = useState('')
  const [manual, setManual] = useState(false)
  const mensagem = paraTexto({ ...tema, nome: tema.nome.trim() || 'Minha turma' }, LINK_JOGO)

  const adicionar = () => {
    const nova = juntarPalavras(tema.palavras, texto)
    const n = nova.length - tema.palavras.length
    setRecado(n ? `${n} ${n === 1 ? 'palavra adicionada' : 'palavras adicionadas'}.` : tema.palavras.length >= MAX_PALAVRAS ? 'O tema está cheio.' : 'Essa palavra já está no tema.')
    if (n) aoMudar({ ...tema, palavras: nova })
    setTexto('')
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensagem)
      setRecado('Tema copiado! Agora é só colar na conversa.')
    } catch {
      setManual(true)
      setRecado('Copie o texto do quadro abaixo.')
    }
  }
  const enviar = async () => {
    if (!navigator.share) return copiar()
    try {
      await navigator.share({ text: mensagem })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') await copiar()
    }
  }

  return (
    <Tela titulo={tema.nome.trim() || 'Novo tema'} aoVoltar={aoVoltar} rodape={<Botao onClick={() => { if (texto.trim()) adicionar(); aoVoltar() }}>Pronto</Botao>}>
      <div className="campo">
        <label className="rotulo" htmlFor="nome-tema">Nome do tema</label>
        <input id="nome-tema" value={tema.nome} maxLength={MAX_NOME} autoComplete="off" enterKeyHint="done" placeholder="Família, Trabalho, Escola..." onChange={(e) => aoMudar({ ...tema, nome: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </div>
      <div className="campo">
        <label className="rotulo" htmlFor="novas">Palavras</label>
        <textarea id="novas" rows={3} value={texto} placeholder="Tio Zé, churrasco queimado, viagem a Santos" onChange={(e) => setTexto(e.target.value)} />
        <p className="nota">Separe por vírgula para colocar várias de uma vez.</p>
        <Botao tipo="leve" disabled={!texto.trim()} onClick={adicionar}>Adicionar</Botao>
      </div>
      <p className="recado" role="status">{recado}</p>
      {tema.palavras.length > 0 && (
        <>
          <h2 className="rotulo">{tema.palavras.length} {plural(tema.palavras.length)} no tema</h2>
          {tema.palavras.length < 15 && <p className="nota">Com 15 ou mais, elas demoram a repetir.</p>}
          <ul className="fichas">
            {tema.palavras.map((p) => (
              <li key={p}>{p}<button type="button" aria-label={`Tirar ${p}`} onClick={() => aoMudar({ ...tema, palavras: tema.palavras.filter((x) => x !== p) })}><Icone nome="fechar" /></button></li>
            ))}
          </ul>
          <div className="linha-botoes">
            <Botao tipo="leve" onClick={() => void enviar()}>Enviar</Botao>
            <Botao tipo="leve" onClick={() => void copiar()}>Copiar</Botao>
          </div>
          {manual && <textarea readOnly rows={6} aria-label="Texto do tema" value={mensagem} onFocus={(e) => e.currentTarget.select()} />}
        </>
      )}
      <button type="button" className="apagar" onClick={() => (apagando ? aoApagar() : setApagando(true))}>{apagando ? 'Toque de novo para apagar o tema' : 'Apagar tema'}</button>
    </Tela>
  )
}
