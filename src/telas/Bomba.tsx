import { useCallback, useEffect, useRef, useState } from 'react'
import { efeito } from '../aparelho/efeitos'
import { ouvirSensor } from '../aparelho/sensor'
import { manterLigada } from '../aparelho/tela'
import { DetectorInclinacao, estaNaTesta, type Movimento } from '../logica/inclinacao'
import { acabouBomba, intervaloTique, nomeDe, ordemFinal, proximo, RESPIRO, sortearPavio, vivos, type Explosao, type PartidaBomba } from '../logica/bomba'
import { Botao, Icone, Tela } from '../componentes/basicos'
import { IconeRegra } from '../componentes/IconeRegra'
import { Palco } from '../componentes/Palco'
import { TextoGigante } from '../componentes/TextoGigante'

type Fase = 'posicionar' | 'contagem' | 'passar' | 'colocar' | 'carta' | 'pausa' | 'explodiu'
/** Bomba acesa. O tempo só corre em 'carta'; na troca de mão ele para. */
const ACESA: Fase[] = ['passar', 'colocar', 'carta']
const ESPERA_SENSOR = 1500
const NA_TESTA = 700
/** Tempo para levar o celular à testa antes de a palavra poder aparecer. */
const LEVAR_A_TESTA = 1300
const AVISO = 550
const BUM = 2600

export function BombaRodada({ partida, inclinar, negado, novaPalavra, aoExplodir, aoSair }: {
  partida: PartidaBomba
  inclinar: boolean
  negado: boolean
  novaPalavra: () => string
  aoExplodir: (e: Explosao) => void
  aoSair: () => void
}) {
  const [fase, setFase] = useState<Fase>('posicionar')
  const [porToque, setPorToque] = useState(!inclinar)
  const [semSensor, setSemSensor] = useState(false)
  const [numero, setNumero] = useState(3)
  const [quem, setQuem] = useState(partida.portador)
  const [palavra, setPalavra] = useState('')
  const [aviso, setAviso] = useState<Movimento | null>(null)
  const [tique, setTique] = useState(0)
  const [lado, setLado] = useState<1 | -1>(1)

  const v = useRef({ fase, desde: 0, quem: partida.portador, palavra: '', aviso: null as Movimento | null, acertos: {} as Record<string, number>, total: 0, restante: 0, ateTique: 0 })
  const detector = useRef(new DetectorInclinacao())
  const calibragem = useRef<number[]>([])

  const mudarFase = useCallback((f: Fase) => {
    if (f === 'colocar' || f === 'contagem') { calibragem.current = []; detector.current.desarmar() }
    v.current.fase = f
    v.current.desde = performance.now()
    setFase(f)
  }, [])

  /** Mostra uma palavra. Depois de uma pausa, volta a que ficou sem resposta. */
  const abrirCarta = useCallback(() => {
    const e = v.current
    if (!e.palavra) e.palavra = novaPalavra()
    setPalavra(e.palavra)
    if (e.fase !== 'carta') mudarFase('carta')
  }, [novaPalavra, mudarFase])

  const responder = useCallback((m: Movimento) => {
    const e = v.current
    if (e.fase !== 'carta' || e.aviso) return
    e.aviso = m
    e.desde = performance.now()
    e.palavra = ''
    if (m === 'acerto') e.acertos = { ...e.acertos, [e.quem]: (e.acertos[e.quem] ?? 0) + 1 }
    setAviso(m)
    efeito(m)
  }, [])

  const contar = useCallback(() => {
    if (v.current.fase !== 'posicionar') return
    setNumero(3)
    mudarFase('contagem')
  }, [mudarFase])

  const pausar = useCallback(() => {
    const f = v.current.fase
    if (f === 'contagem') mudarFase('posicionar')
    else if (ACESA.includes(f) && !v.current.aviso) mudarFase('pausa')
  }, [mudarFase])

  useEffect(() => manterLigada(), [])
  useEffect(() => {
    const ocultou = () => { if (document.hidden) pausar() }
    document.addEventListener('visibilitychange', ocultou)
    return () => document.removeEventListener('visibilitychange', ocultou)
  }, [pausar])

  // Sensor
  useEffect(() => {
    if (porToque) return
    let naTestaDesde = 0
    let recebeu = false
    const parar = ouvirSensor((l, t) => {
      recebeu = true
      const e = v.current
      if (Math.abs(l.ladoX) > 0.7) setLado(l.ladoX > 0 ? 1 : -1)
      if (e.fase === 'posicionar' || e.fase === 'colocar') {
        const cedo = e.fase === 'colocar' && performance.now() - e.desde < LEVAR_A_TESTA - NA_TESTA
        if (cedo || !estaNaTesta(l)) { naTestaDesde = 0; calibragem.current = []; return }
        naTestaDesde ||= t
        calibragem.current.push(l.angulo)
        if (t - naTestaDesde <= NA_TESTA) return
        naTestaDesde = 0
        if (e.fase === 'posicionar') return contar()
        detector.current.calibrar(calibragem.current)
        abrirCarta()
      } else if (e.fase === 'contagem') {
        calibragem.current.push(l.angulo)
      } else if (e.fase === 'carta') {
        const m = detector.current.amostra(l.angulo, t)
        if (m) responder(m)
      }
    })
    const espera = setTimeout(() => { if (!recebeu) { setSemSensor(true); setPorToque(true) } }, ESPERA_SENSOR)
    return () => { parar(); clearTimeout(espera) }
  }, [porToque, contar, responder, abrirCarta])

  // 3, 2, 1 e acende o pavio
  useEffect(() => {
    if (fase !== 'contagem') return
    if (numero > 0) {
      efeito('contagem')
      const t = setTimeout(() => setNumero(numero - 1), 800)
      return () => clearTimeout(t)
    }
    const e = v.current
    if (!e.total) e.total = e.restante = sortearPavio(partida)
    efeito('ja')
    detector.current.calibrar(calibragem.current)
    abrirCarta()
  }, [fase, numero, partida, abrirCarta])

  // O pavio
  const acesa = ACESA.includes(fase)
  useEffect(() => {
    if (!acesa) return
    let antes = performance.now()
    const t = setInterval(() => {
      const e = v.current
      const agora = performance.now()
      const correu = e.fase === 'carta' && e.aviso !== 'acerto' ? agora - antes : 0
      antes = agora
      e.restante -= correu
      e.ateTique -= correu
      if (e.aviso) {
        // Nunca explode durante o "Acertou!".
        if (agora - e.desde <= AVISO) return
        if (e.aviso === 'acerto') {
          e.quem = proximo(partida, e.quem)
          e.restante = Math.max(e.restante, RESPIRO)
          e.aviso = null
          setQuem(e.quem)
          setAviso(null)
          mudarFase('passar')
        } else if (e.restante > 0 && (porToque || detector.current.armado)) {
          e.aviso = null
          setAviso(null)
          abrirCarta()
        }
      }
      if (e.restante <= 0) {
        clearInterval(t)
        efeito('explosao')
        e.aviso = null
        setAviso(null)
        mudarFase('explodiu')
        return
      }
      if (e.ateTique <= 0) {
        e.ateTique = intervaloTique(e.restante, e.total)
        efeito('tique')
        setTique((n) => n + 1)
      }
      if (porToque && e.fase === 'colocar' && agora - e.desde > LEVAR_A_TESTA) abrirCarta()
    }, 40)
    return () => clearInterval(t)
  }, [acesa, porToque, partida, mudarFase, abrirCarta])

  const fim = useRef(aoExplodir)
  fim.current = aoExplodir
  useEffect(() => {
    if (fase !== 'explodiu') return
    const e = v.current
    const t = setTimeout(() => fim.current({ quem: e.quem, palavra: e.palavra, acertos: e.acertos }), BUM)
    return () => clearTimeout(t)
  }, [fase])

  const nome = nomeDe(partida, quem)
  const bomba = <span key={tique} className="pavio"><IconeRegra nome="bomba" /></span>

  switch (fase) {
    case 'posicionar':
      return (
        <Palco lado={lado} classe="palco-espera">
          <p className="vez-de">{nome}</p>
          <div className="posicionar"><TextoGigante>{porToque ? 'Mostre a tela para a turma' : 'Celular na testa!'}</TextoGigante></div>
          <p className="instrucao">
            {negado && 'O sensor não foi permitido, então vamos de toque. '}
            {semSensor && 'Não achei o sensor deste aparelho. Vamos de toque! '}
            {porToque ? 'Lado esquerdo pula, lado direito acertou.' : 'Tela virada para a turma. A bomba acende sozinha.'}
          </p>
          <div className="linha-botoes">
            <Botao tipo="leve" onClick={aoSair}>Sair</Botao>
            {porToque ? <Botao onClick={contar}>Acender</Botao> : <Botao tipo="leve" onClick={() => setPorToque(true)}>Jogar tocando na tela</Botao>}
          </div>
        </Palco>
      )
    case 'contagem':
      return <Palco lado={lado} classe="palco-contagem"><span key={numero} className="numero">{numero || 'JÁ!'}</span></Palco>
    case 'pausa':
      return (
        <Palco lado={lado} classe="palco-espera">
          <p className="vez-de">A bomba está com {nome}</p>
          <div className="posicionar"><TextoGigante>Pausa</TextoGigante></div>
          <div className="linha-botoes">
            <Botao tipo="leve" onClick={aoSair}>Desarmar e sair</Botao>
            <Botao onClick={() => mudarFase('colocar')}>Continuar</Botao>
          </div>
        </Palco>
      )
    case 'explodiu':
      return (
        <Palco lado={lado} classe="palco-bum">
          <strong className="bum">BUM!</strong>
          <span className="aviso-extra">Explodiu com {nome}</span>
        </Palco>
      )
    case 'passar':
      return (
        <Palco lado={lado} classe="palco-passar">
          <p className="vez-de">{bomba} Bomba pausada. Passe para</p>
          <div className="posicionar"><TextoGigante>{nome}</TextoGigante></div>
          <button type="button" className="peguei" onPointerDown={() => mudarFase('colocar')}>Peguei!</button>
        </Palco>
      )
    case 'colocar':
      return (
        <Palco lado={lado} classe="palco-passar">
          <p className="vez-de">{bomba} {nome}, o tempo volta com a palavra</p>
          <div className="posicionar"><TextoGigante>{porToque ? 'Vire para a turma!' : 'Na testa!'}</TextoGigante></div>
        </Palco>
      )
  }
  if (aviso) {
    return (
      <Palco lado={lado} classe={`palco-${aviso}`}>
        <Icone nome={aviso} />
        <strong className="aviso">{aviso === 'acerto' ? 'Passa!' : 'Pulou!'}</strong>
      </Palco>
    )
  }
  return (
    <Palco lado={lado} classe="palco-carta palco-bomba">
      <div className="barra">
        {bomba}
        <button type="button" className="pausar" onClick={pausar} aria-label="Pausar"><Icone nome="pausa" /></button>
        <span className="pontos">{nome}</span>
      </div>
      <div className="palavra" key={palavra}><TextoGigante>{palavra}</TextoGigante></div>
      {porToque && (
        <div className="toques">
          <button type="button" onPointerDown={() => responder('pulo')}><Icone nome="pulo" />Pular</button>
          <button type="button" onPointerDown={() => responder('acerto')}>Acertou<Icone nome="acerto" /></button>
        </div>
      )}
    </Palco>
  )
}

function Vidas({ tem, de }: { tem: number; de: number }) {
  return (
    <span className="vidas" role="img" aria-label={`${tem} ${tem === 1 ? 'vida' : 'vidas'}`}>
      {Array.from({ length: de }, (_, i) => (
        <svg key={i} viewBox="0 0 100 100" className={i < tem ? 'cheia' : ''} aria-hidden="true"><path d="M50 88C18 62 8 46 8 31c0-25 32-30 42-7 10-23 42-18 42 7 0 15-10 31-42 57z" /></svg>
      ))}
    </span>
  )
}

export function BombaVez({ partida, aoVoltar, aoComecar }: { partida: PartidaBomba; aoVoltar: () => void; aoComecar: () => void }) {
  const equipes = partida.tipo === 'equipes'
  return (
    <Tela titulo={partida.explosoes ? `Bomba ${partida.explosoes + 1}` : 'Bomba'} aoVoltar={aoVoltar} classe="bomba-vez" rodape={<Botao onClick={aoComecar}>Estou com a bomba</Botao>}>
      <div><p className="texto-grande">A bomba começa com</p><p className="nome-da-vez">{nomeDe(partida, partida.portador)}</p></div>
      {partida.explosoes === 0 ? (
        <ol className="passos">
          <li><b>1</b><span><strong>Acerte a palavra</strong>{equipes ? 'A sua equipe dá as dicas.' : 'Todo mundo dá as dicas. Enrolar de propósito não vale!'}</span></li>
          <li><b>2</b><span><strong>Passe a bomba</strong>O tempo para na troca. Quem recebe toca em "Peguei!" e põe o celular na testa.</span></li>
          <li><b>3</b><span><strong>Fuja da explosão</strong>O tempo é secreto e volta a correr com a palavra. Explodiu com você? Perde uma vida.</span></li>
        </ol>
      ) : (
        <ul className="lista-vidas">
          {partida.participantes.map((p) => <li key={p.id} className={partida.restam[p.id] ? '' : 'fora'}><span>{p.nome}{!partida.restam[p.id] && <small>{equipes ? 'saiu do jogo' : 'saiu, mas ajuda nas dicas'}</small>}</span><Vidas tem={partida.restam[p.id]} de={partida.vidas} /></li>)}
        </ul>
      )}
    </Tela>
  )
}

export function BombaExplodiu({ partida, aoConfirmar }: { partida: PartidaBomba; aoConfirmar: (quem: string | null) => void }) {
  const e = partida.pendente!
  const [quem, setQuem] = useState<string | null>(e.quem)
  return (
    <Tela titulo="Bum!" rodape={<Botao onClick={() => aoConfirmar(quem)}>Confirmar</Botao>}>
      <div className="exemplo"><span>A bomba explodiu com</span><b>{nomeDe(partida, e.quem)}</b>{e.palavra && <span>A palavra era {e.palavra}</span>}</div>
      <h2 className="rotulo">Quem perde uma vida?</h2>
      <div className="quem-perde" role="radiogroup" aria-label="Quem perde uma vida?">
        {vivos(partida).map((p) => (
          <button type="button" key={p.id} role="radio" aria-checked={quem === p.id} onClick={() => setQuem(p.id)}><span>{p.nome}</span><Vidas tem={partida.restam[p.id] - (quem === p.id ? 1 : 0)} de={partida.vidas} /></button>
        ))}
        <button type="button" role="radio" aria-checked={quem === null} onClick={() => setQuem(null)}><span>Ninguém, foi engano</span></button>
      </div>
    </Tela>
  )
}

export function BombaFim({ partida, aoInicio, aoRevanche }: { partida: PartidaBomba; aoInicio: () => void; aoRevanche: () => void }) {
  const ordem = ordemFinal(partida)
  const acertos = (id: string) => partida.acertos[id] ?? 0
  const maximo = Math.max(...ordem.map((p) => acertos(p.id)))
  const rapidos = ordem.filter((p) => acertos(p.id) === maximo)
  return (
    <Tela titulo="Fim de jogo" classe="final" rodape={<div className="linha-botoes"><Botao tipo="leve" onClick={aoInicio}>Início</Botao><Botao onClick={aoRevanche}>Revanche</Botao></div>}>
      <div className="campeao"><span>Quem sobreviveu</span><strong>{acabouBomba(partida) && ordem[0].nome}</strong></div>
      <ol className="placar">
        {ordem.map((p, i) => (
          <li key={p.id} className={i ? '' : 'lider'}>
            <span className="lugar">{i + 1}º</span>
            <span className="quem">{p.nome}<small>{acertos(p.id)} {acertos(p.id) === 1 ? 'acerto' : 'acertos'}</small></span>
            <Vidas tem={partida.restam[p.id]} de={partida.vidas} />
          </li>
        ))}
      </ol>
      <section className="premios">
        <h2 className="rotulo">Prêmios da noite</h2>
        <ul>
          {partida.restam[ordem[0].id] === partida.vidas && <li><b>Blindagem Total</b><strong>{ordem[0].nome}</strong><span>não perdeu nenhuma vida</span></li>}
          {maximo >= 3 && rapidos.length <= 2 && <li><b>Mão Rápida</b><strong>{rapidos.map((p) => p.nome).join(' e ')}</strong><span>passou a bomba {maximo} vezes</span></li>}
          {ordem.length > 2 && <li><b>Primeiro a Voar</b><strong>{ordem[ordem.length - 1].nome}</strong><span>saiu antes de todo mundo</span></li>}
        </ul>
      </section>
    </Tela>
  )
}
