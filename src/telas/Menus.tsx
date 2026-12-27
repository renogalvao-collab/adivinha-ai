import { useState, type CSSProperties } from 'react'
import { NOME_JOGO } from '../config'
import { DIFICULDADES, TEMAS, type Dificuldade } from '../dados/temas'
import type { Ajustes } from '../aparelho/guardar'
import { corrigir, pontuar, type Registro } from '../logica/pontuacao'
import { acabou, classificacao, daVez, rodadaAtual, type Participante, type Partida } from '../logica/partida'
import { Botao, Escolha, Icone, Tela } from '../componentes/basicos'

const GIROS = [-7, 5, -3, 8, -5, 4]

export function Inicio({ temPartida, aoJogar, aoContinuar, aoTutorial, aoAjustes }: { temPartida: boolean; aoJogar: () => void; aoContinuar: () => void; aoTutorial: () => void; aoAjustes: () => void }) {
  const palavras = NOME_JOGO.split(' ')
  return (
    <main className="inicio">
      <div className="letreiro">
        <h1 aria-label={NOME_JOGO}>
          {palavras.map((p, i) => (
            <span key={i} aria-hidden="true" className={i % 2 ? 'torta' : 'reta'} style={{ '--letras': Math.max(p.length, 4) } as CSSProperties}>
              {[...p].map((l, j) => <i key={j} className={l.normalize('NFD').includes('\u0301') ? 'agudo' : undefined} style={i % 2 ? { rotate: `${GIROS[j % GIROS.length]}deg` } : undefined}>{l.normalize('NFD').replace('\u0301', '')}</i>)}
            </span>
          ))}
        </h1>
      </div>
      <nav>
        {temPartida && <Botao onClick={aoContinuar}>Continuar partida</Botao>}
        <Botao tipo={temPartida ? 'leve' : 'principal'} onClick={aoJogar}>{temPartida ? 'Nova partida' : 'Jogar'}</Botao>
        <div className="linha-botoes">
          <Botao tipo="leve" onClick={aoTutorial}>Como joga</Botao>
          <Botao tipo="leve" onClick={aoAjustes}>Ajustes</Botao>
        </div>
      </nav>
    </main>
  )
}

export function Tutorial({ aoFim }: { aoFim: () => void }) {
  const [n, setN] = useState(0)
  const paginas = [
    { titulo: 'Celular na testa', texto: 'Segure deitado, com a tela virada para a turma. Só você não vê a palavra.', arte: <div className="arte-testa"><b>GATO</b></div> },
    { titulo: 'A turma dá as dicas', texto: 'Vale falar quase tudo, menos a palavra. Três acertos seguidos e os pontos passam a valer em dobro. Pular zera o combo.', arte: <div className="arte-combo"><b>1</b><b>1</b><b className="x2">×2</b></div> },
    { titulo: 'Incline para responder', texto: 'Depois volte o celular à posição reta para ver a próxima carta.', arte: <div className="arte-inclina"><span className="sim"><Icone nome="baixo" />Para baixo: acertou</span><span className="nao"><Icone nome="cima" />Para cima: pular</span></div> },
  ]
  const p = paginas[n]
  const ultima = n === paginas.length - 1
  return (
    <Tela titulo={p.titulo} classe="tutorial" aoVoltar={n ? () => setN(n - 1) : aoFim}
      rodape={<div className="linha-botoes">{!ultima && <Botao tipo="leve" onClick={aoFim}>Fechar</Botao>}<Botao onClick={() => (ultima ? aoFim() : setN(n + 1))}>{ultima ? 'Entendi' : 'Próximo'}</Botao></div>}>
      <div className="arte" key={n}>{p.arte}</div>
      <p className="texto-grande">{p.texto}</p>
    </Tela>
  )
}

export function AjustesTela({ ajustes, aoMudar, aoVoltar }: { ajustes: Ajustes; aoMudar: (a: Ajustes) => void; aoVoltar: () => void }) {
  const simNao = [{ id: 'sim', nome: 'Ligado' }, { id: 'nao', nome: 'Desligado' }]
  return (
    <Tela titulo="Ajustes" aoVoltar={aoVoltar}>
      <Escolha rotulo="Sons" opcoes={simNao} valor={ajustes.som ? 'sim' : 'nao'} aoMudar={(v) => aoMudar({ ...ajustes, som: v === 'sim' })} />
      <Escolha rotulo="Vibração" opcoes={simNao} valor={ajustes.vibracao ? 'sim' : 'nao'} aoMudar={(v) => aoMudar({ ...ajustes, vibracao: v === 'sim' })} />
      {!('vibrate' in navigator) && <p className="nota">Este aparelho não vibra pelo navegador. O jogo usa som e cor.</p>}
      <Escolha rotulo="Como responder" opcoes={[{ id: 'inclinar', nome: 'Inclinar' }, { id: 'tocar', nome: 'Tocar na tela' }]} valor={ajustes.controle} aoMudar={(controle) => aoMudar({ ...ajustes, controle })} />
    </Tela>
  )
}

export interface Preparo {
  tipo: Partida['tipo']
  individual: Participante[]
  equipes: Participante[]
  temas: string[]
  dificuldades: Dificuldade[]
  rodadas: number
}
export const PREPARO_PADRAO: Preparo = {
  tipo: 'individual',
  individual: [{ id: 'j1', nome: '' }, { id: 'j2', nome: '' }],
  equipes: [{ id: 'e1', nome: 'Time Coxinha' }, { id: 'e2', nome: 'Time Pastel' }],
  temas: ['animais'],
  dificuldades: ['facil', 'media'],
  rodadas: 2,
}
export const nomear = (ps: Participante[], tipo: Partida['tipo']) =>
  ps.map((p, i) => ({ ...p, nome: p.nome.trim() || `${tipo === 'individual' ? 'Jogador' : 'Equipe'} ${i + 1}` }))

export function Jogadores({ preparo, aoMudar, aoVoltar, aoSeguir }: { preparo: Preparo; aoMudar: (p: Preparo) => void; aoVoltar: () => void; aoSeguir: () => void }) {
  const campo = preparo.tipo === 'individual' ? 'individual' : 'equipes'
  const lista = preparo[campo]
  const limite = campo === 'individual' ? 12 : 6
  const mudar = (l: Participante[]) => aoMudar({ ...preparo, [campo]: l })
  return (
    <Tela titulo="Quem joga?" aoVoltar={aoVoltar} rodape={<Botao onClick={aoSeguir}>Escolher temas</Botao>}>
      <Escolha rotulo="Formato" opcoes={[{ id: 'individual', nome: 'Cada um por si' }, { id: 'equipes', nome: 'Equipes' }]} valor={preparo.tipo} aoMudar={(tipo) => aoMudar({ ...preparo, tipo })} />
      <ol className="nomes">
        {lista.map((p, i) => (
          <li key={p.id}>
            <input value={p.nome} maxLength={18} autoComplete="off" enterKeyHint="done" aria-label={`Nome ${i + 1}`}
              placeholder={campo === 'individual' ? `Jogador ${i + 1}` : `Equipe ${i + 1}`}
              onChange={(e) => mudar(lista.map((x) => (x.id === p.id ? { ...x, nome: e.target.value } : x)))}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
            {lista.length > 2 && <button type="button" aria-label={`Tirar ${p.nome || `nome ${i + 1}`}`} onClick={() => mudar(lista.filter((x) => x.id !== p.id))}><Icone nome="fechar" /></button>}
          </li>
        ))}
      </ol>
      {lista.length < limite && (
        <Botao tipo="leve" onClick={() => mudar([...lista, { id: `${campo[0]}${Date.now()}`, nome: '' }])}>{campo === 'individual' ? 'Mais um jogador' : 'Mais uma equipe'}</Botao>
      )}
      <Escolha rotulo="Rodadas para cada um" opcoes={[1, 2, 3, 5].map((n) => ({ id: n, nome: String(n) }))} valor={preparo.rodadas} aoMudar={(rodadas) => aoMudar({ ...preparo, rodadas })} />
    </Tela>
  )
}

function alternar<T>(lista: T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]
}

export function Temas({ preparo, aoMudar, aoVoltar, aoSeguir }: { preparo: Preparo; aoMudar: (p: Preparo) => void; aoVoltar: () => void; aoSeguir: () => void }) {
  const pronto = preparo.temas.length > 0 && preparo.dificuldades.length > 0
  return (
    <Tela titulo="Temas" aoVoltar={aoVoltar} rodape={<Botao disabled={!pronto} onClick={aoSeguir}>{pronto ? 'Começar' : preparo.temas.length ? 'Escolha a dificuldade' : 'Escolha um tema'}</Botao>}>
      <p className="nota">Marque quantos quiser: as cartas se misturam.</p>
      <div className="temas">
        {TEMAS.map((t) => (
          <button type="button" key={t.id} aria-pressed={preparo.temas.includes(t.id)} style={{ background: t.cor }} onClick={() => aoMudar({ ...preparo, temas: alternar(preparo.temas, t.id) })}>
            <span>{t.nome}</span>
            <span className="marca">{preparo.temas.includes(t.id) && <Icone nome="acerto" />}</span>
          </button>
        ))}
      </div>
      <div className="escolha">
        <span className="rotulo">Dificuldade</span>
        <div className="opcoes">
          {DIFICULDADES.map((d) => (
            <button type="button" key={d.id} aria-pressed={preparo.dificuldades.includes(d.id)} onClick={() => aoMudar({ ...preparo, dificuldades: alternar(preparo.dificuldades, d.id) })}>{d.nome}</button>
          ))}
        </div>
      </div>
    </Tela>
  )
}

export function Vez({ partida, aoVoltar, aoComecar }: { partida: Partida; aoVoltar: () => void; aoComecar: () => void }) {
  return (
    <Tela titulo={`Rodada ${rodadaAtual(partida)} de ${partida.rodadas}`} aoVoltar={aoVoltar} classe="vez" rodape={<Botao onClick={aoComecar}>Estou com o celular</Botao>}>
      <p className="texto-grande">Passe o celular para</p>
      <p className="nome-da-vez">{daVez(partida).nome}</p>
      <p className="nota">{partida.tipo === 'equipes' ? 'Escolham quem adivinha. O resto da equipe dá as dicas.' : 'Você adivinha. Todo mundo dá as dicas.'}</p>
    </Tela>
  )
}

export function ResultadoTela({ partida, aoCorrigir, aoConfirmar }: { partida: Partida; aoCorrigir: (r: Registro[]) => void; aoConfirmar: (pontos: number) => void }) {
  const registros = partida.pendente ?? []
  const { cartas, total } = pontuar(registros)
  const acertos = cartas.filter((c) => c.resultado === 'acerto').length
  const nomes = { acerto: 'Acertou', pulo: 'Pulou', tempo: 'Tempo acabou' }
  return (
    <Tela titulo={daVez(partida).nome} rodape={<Botao onClick={() => aoConfirmar(total)}>Confirmar pontos</Botao>}>
      <div className="total"><strong>{total}</strong><span>{total === 1 ? 'ponto' : 'pontos'}, com {acertos} {acertos === 1 ? 'acerto' : 'acertos'}</span></div>
      {cartas.length > 0 ? <p className="nota">Algo errado? Toque na palavra para corrigir.</p> : <p className="nota">Nenhuma carta nesta rodada.</p>}
      <ul className="cartas">
        {cartas.map((c, i) => (
          <li key={i}>
            <button type="button" className={`c-${c.resultado}`} onClick={() => aoCorrigir(corrigir(registros, i))}>
              <Icone nome={c.resultado} />
              <span className="c-palavra">{c.palavra}<small>{nomes[c.resultado]}{c.combo && ', combo ×2'}</small></span>
              <b>{c.pontos ? `+${c.pontos}` : '0'}</b>
            </button>
          </li>
        ))}
      </ul>
    </Tela>
  )
}

export function Placar({ partida, aoSeguir, aoRevanche, aoInicio }: { partida: Partida; aoSeguir: () => void; aoRevanche: () => void; aoInicio: () => void }) {
  const lista = classificacao(partida)
  const fim = acabou(partida)
  const campeoes = lista.filter((l) => l.posicao === 1)
  const maximo = Math.max(1, lista[0].pontos)
  return (
    <Tela titulo={fim ? 'Fim de jogo' : 'Placar'} classe={fim ? 'final' : ''}
      rodape={fim
        ? <div className="linha-botoes"><Botao tipo="leve" onClick={aoInicio}>Início</Botao><Botao onClick={aoRevanche}>Revanche</Botao></div>
        : <Botao onClick={aoSeguir}>Próximo: {daVez(partida).nome}</Botao>}>
      {fim && (
        <div className="campeao">
          <span>{campeoes.length > 1 ? 'Empate entre' : 'Quem venceu'}</span>
          <strong>{campeoes.map((c) => c.participante.nome).join(' e ')}</strong>
        </div>
      )}
      <ol className="placar">
        {lista.map((l) => (
          <li key={l.participante.id} className={l.posicao === 1 && l.pontos > 0 ? 'lider' : ''}>
            <i style={{ width: `${(l.pontos / maximo) * 100}%` }} />
            <span className="lugar">{l.posicao}º</span>
            <span className="quem">{l.participante.nome}</span>
            <b>{l.pontos}</b>
          </li>
        ))}
      </ol>
    </Tela>
  )
}
