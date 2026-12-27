import { useCallback, useEffect, useRef, useState } from 'react'
import { DURACAO_CLASSICO } from '../config'
import { efeito } from '../aparelho/efeitos'
import { ouvirSensor } from '../aparelho/sensor'
import { manterLigada } from '../aparelho/tela'
import { DetectorInclinacao, estaNaTesta, type Movimento } from '../logica/inclinacao'
import { ACERTOS_PARA_COMBO, pontuar, type Registro } from '../logica/pontuacao'
import { Botao, Icone } from '../componentes/basicos'
import { Palco } from '../componentes/Palco'
import { TextoGigante } from '../componentes/TextoGigante'

type Fase = 'posicionar' | 'contagem' | 'jogando' | 'pausa'
const ESPERA_SENSOR = 1500
const TEMPO_NA_TESTA = 700
const TEMPO_AVISO = 550

export function Rodada({ nome, inclinar, negado, novaPalavra, aoTerminar, aoSair }: {
  nome: string
  inclinar: boolean
  /** A permissão do sensor foi recusada. */
  negado: boolean
  novaPalavra: () => string
  aoTerminar: (r: Registro[]) => void
  aoSair: () => void
}) {
  const [fase, setFase] = useState<Fase>('posicionar')
  const [porToque, setPorToque] = useState(!inclinar)
  const [semSensor, setSemSensor] = useState(false)
  const [numero, setNumero] = useState(3)
  const [palavra, setPalavra] = useState('')
  const [aviso, setAviso] = useState<Movimento | null>(null)
  const [segundos, setSegundos] = useState(DURACAO_CLASSICO)
  const [lado, setLado] = useState<1 | -1>(1)
  const [registros, setRegistros] = useState<Registro[]>([])

  // Valores lidos a cada leitura do sensor, sem redesenhar a tela.
  const v = useRef({ fase, aviso, avisoDesde: 0, palavra: '', registros: [] as Registro[], restante: DURACAO_CLASSICO * 1000, fim: false })
  const detector = useRef(new DetectorInclinacao())
  const calibragem = useRef<number[]>([])

  const mudarFase = useCallback((f: Fase) => { v.current.fase = f; setFase(f) }, [])

  const proxima = useCallback(() => {
    v.current.aviso = null
    v.current.palavra = novaPalavra()
    setAviso(null)
    setPalavra(v.current.palavra)
  }, [novaPalavra])

  const responder = useCallback((m: Movimento) => {
    const e = v.current
    if (e.fase !== 'jogando' || e.aviso || e.fim) return
    e.registros = [...e.registros, { palavra: e.palavra, resultado: m, pontosBase: 1 }]
    e.aviso = m
    e.avisoDesde = performance.now()
    setRegistros(e.registros)
    setAviso(m)
    efeito(m === 'pulo' ? 'pulo' : pontuar(e.registros).sequencia >= ACERTOS_PARA_COMBO ? 'combo' : 'acerto')
  }, [])

  const contar = useCallback(() => {
    if (v.current.fase !== 'posicionar') return
    calibragem.current = []
    detector.current.desarmar()
    setNumero(3)
    mudarFase('contagem')
  }, [mudarFase])

  const pausar = useCallback(() => {
    if (v.current.fase === 'jogando' || v.current.fase === 'contagem') mudarFase('pausa')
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
      if (e.fase === 'posicionar') {
        if (!estaNaTesta(l)) naTestaDesde = 0
        else if (!naTestaDesde) naTestaDesde = t
        else if (t - naTestaDesde > TEMPO_NA_TESTA) { naTestaDesde = 0; contar() }
      } else if (e.fase === 'contagem') {
        calibragem.current.push(l.angulo)
      } else if (e.fase === 'jogando') {
        const m = detector.current.amostra(l.angulo, t)
        if (m) responder(m)
      }
    })
    const espera = setTimeout(() => { if (!recebeu) { setSemSensor(true); setPorToque(true) } }, ESPERA_SENSOR)
    return () => { parar(); clearTimeout(espera) }
  }, [porToque, contar, responder])

  // 3, 2, 1
  useEffect(() => {
    if (fase !== 'contagem') return
    if (numero > 0) {
      efeito('contagem')
      const t = setTimeout(() => setNumero(numero - 1), 800)
      return () => clearTimeout(t)
    }
    efeito('ja')
    detector.current.calibrar(calibragem.current)
    if (!v.current.palavra || v.current.aviso) proxima()
    mudarFase('jogando')
  }, [fase, numero, mudarFase, proxima])

  // Relógio, e troca de carta depois do aviso
  useEffect(() => {
    if (fase !== 'jogando') return
    let antes = performance.now()
    const t = setInterval(() => {
      const e = v.current
      const agora = performance.now()
      const segundoAntes = Math.ceil(e.restante / 1000)
      e.restante -= agora - antes
      antes = agora
      const s = Math.max(0, Math.ceil(e.restante / 1000))
      setSegundos(s)
      if (e.restante <= 0) {
        if (e.fim) return
        e.fim = true
        clearInterval(t)
        efeito('fim')
        aoTerminar(e.aviso ? e.registros : [...e.registros, { palavra: e.palavra, resultado: 'tempo', pontosBase: 1, naTela: true }])
        return
      }
      if (s !== segundoAntes && s <= 5) efeito('relogio')
      // Só aparece outra carta com o celular de volta à posição neutra.
      if (e.aviso && agora - e.avisoDesde > TEMPO_AVISO && (porToque || detector.current.armado)) proxima()
    }, 50)
    return () => clearInterval(t)
  }, [fase, porToque, proxima, aoTerminar])

  const { total, sequencia, cartas } = pontuar(registros)
  const emCombo = sequencia >= ACERTOS_PARA_COMBO

  if (fase === 'posicionar') {
    return (
      <Palco lado={lado} classe="palco-espera">
        <p className="vez-de">{nome}</p>
        <div className="posicionar"><TextoGigante>{porToque ? 'Mostre a tela para a turma' : 'Celular na testa!'}</TextoGigante></div>
        <p className="instrucao">
          {negado && 'O sensor não foi permitido, então vamos de toque. Para tentar de novo, feche e abra o jogo. '}
          {semSensor && 'Não achei o sensor deste aparelho. Vamos de toque! '}
          {porToque ? 'Lado esquerdo pula, lado direito acertou.' : 'Tela virada para a turma. A contagem começa sozinha.'}
        </p>
        <div className="linha-botoes">
          <Botao tipo="leve" onClick={aoSair}>Sair</Botao>
          {porToque
            ? <Botao onClick={contar}>Começar</Botao>
            : <Botao tipo="leve" onClick={() => setPorToque(true)}>Jogar tocando na tela</Botao>}
        </div>
      </Palco>
    )
  }
  if (fase === 'contagem') {
    return <Palco lado={lado} classe="palco-contagem"><span key={numero} className="numero">{numero || 'JÁ!'}</span></Palco>
  }
  if (fase === 'pausa') {
    return (
      <Palco lado={lado} classe="palco-espera">
        <div className="posicionar"><TextoGigante>Pausa</TextoGigante></div>
        <p className="instrucao">Faltam {segundos} segundos.</p>
        <div className="linha-botoes">
          <Botao tipo="leve" onClick={() => aoTerminar(v.current.registros)}>Encerrar rodada</Botao>
          <Botao onClick={() => mudarFase('posicionar')}>Continuar</Botao>
        </div>
      </Palco>
    )
  }
  if (aviso) {
    const pontos = cartas[cartas.length - 1]?.pontos ?? 0
    return (
      <Palco lado={lado} classe={`palco-${aviso}`}>
        <Icone nome={aviso} />
        <strong className="aviso">{aviso === 'acerto' ? 'Acertou!' : 'Pulou!'}</strong>
        <span className="aviso-extra">{aviso === 'pulo' ? 'Combo zerado' : emCombo ? `Combo! +${pontos}` : `+${pontos}`}</span>
      </Palco>
    )
  }
  return (
    <Palco lado={lado} classe={`palco-carta ${segundos <= 10 ? 'acabando' : ''}`}>
      <div className="barra">
        <span className="relogio" aria-label={`${segundos} segundos`}>{segundos}</span>
        <button type="button" className="pausar" onClick={pausar} aria-label="Pausar"><Icone nome="pausa" /></button>
        <span className="pontos">{emCombo && <b className="selo-combo">COMBO ×2</b>}{total} {total === 1 ? 'ponto' : 'pontos'}</span>
      </div>
      <div className="palavra" key={registros.length}><TextoGigante>{palavra}</TextoGigante></div>
      {porToque && (
        <div className="toques">
          <button type="button" onPointerDown={() => responder('pulo')}><Icone nome="pulo" />Pular</button>
          <button type="button" onPointerDown={() => responder('acerto')}>Acertou<Icone nome="acerto" /></button>
        </div>
      )}
    </Palco>
  )
}
