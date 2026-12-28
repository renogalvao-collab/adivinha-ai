import { useCallback, useEffect, useRef, useState } from 'react'
import { efeito } from '../aparelho/efeitos'
import { ouvirSensor } from '../aparelho/sensor'
import { manterLigada } from '../aparelho/tela'
import { DetectorInclinacao, estaNaTesta, type Movimento } from '../logica/inclinacao'
import { contar as contarPalavras, type Registro } from '../logica/contagem'
import { Botao, Icone } from '../componentes/basicos'
import { REGRAS, type Regra } from '../dados/regras'
import { sortearRegra } from '../logica/regras'
import { IconeRegra } from '../componentes/IconeRegra'
import { Palco } from '../componentes/Palco'
import { TextoGigante } from '../componentes/TextoGigante'

type Fase = 'posicionar' | 'contagem' | 'jogando' | 'pausa'
const ESPERA_SENSOR = 1500
const TEMPO_NA_TESTA = 700
const TEMPO_AVISO = 550

export function Rodada({ nome, caos, semRegras, duracao, inclinar, negado, novaPalavra, aoTerminar, aoSair }: {
  nome: string
  caos: boolean
  semRegras: string[]
  duracao: number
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
  const [regra, setRegra] = useState<Regra>()
  const [aviso, setAviso] = useState<Movimento | null>(null)
  const [segundos, setSegundos] = useState(duracao)
  const [lado, setLado] = useState<1 | -1>(1)
  const [registros, setRegistros] = useState<Registro[]>([])

  // Valores lidos a cada leitura do sensor, sem redesenhar a tela.
  const v = useRef({ fase, aviso, avisoDesde: 0, palavra: '', regra: undefined as string | undefined, registros: [] as Registro[], restante: duracao * 1000, fim: false })
  const detector = useRef(new DetectorInclinacao())
  const calibragem = useRef<number[]>([])

  const mudarFase = useCallback((f: Fase) => { v.current.fase = f; setFase(f) }, [])

  const proxima = useCallback(() => {
    v.current.aviso = null
    v.current.palavra = novaPalavra()
    if (caos) {
      const r = sortearRegra(REGRAS.filter((x) => !semRegras.includes(x.id)), v.current.regra)
      v.current.regra = r.id
      setRegra(r)
    }
    setAviso(null)
    setPalavra(v.current.palavra)
  }, [novaPalavra, caos, semRegras])

  const responder = useCallback((m: Movimento) => {
    const e = v.current
    if (e.fase !== 'jogando' || e.aviso || e.fim) return
    e.registros = [...e.registros, { palavra: e.palavra, resultado: m, regra: e.regra }]
    e.aviso = m
    e.avisoDesde = performance.now()
    setRegistros(e.registros)
    setAviso(m)
    efeito(m)
  }, [])

  /** A palavra que ficou na tela sem resposta também entra no total. */
  const encerrar = useCallback(() => {
    const e = v.current
    aoTerminar(e.aviso || !e.palavra ? e.registros : [...e.registros, { palavra: e.palavra, resultado: 'tempo', naTela: true, regra: e.regra }])
  }, [aoTerminar])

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
        encerrar()
        return
      }
      if (s !== segundoAntes && s <= 5) efeito('relogio')
      // Só aparece outra carta com o celular de volta à posição neutra.
      if (e.aviso && agora - e.avisoDesde > TEMPO_AVISO && (porToque || detector.current.armado)) proxima()
    }, 50)
    return () => clearInterval(t)
  }, [fase, porToque, proxima, encerrar])

  const { acertos } = contarPalavras(registros)
  const textoAcertos = `${acertos} ${acertos === 1 ? 'acerto' : 'acertos'}`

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
          <Botao tipo="leve" onClick={() => encerrar()}>Encerrar rodada</Botao>
          <Botao onClick={() => mudarFase('posicionar')}>Continuar</Botao>
        </div>
      </Palco>
    )
  }
  if (aviso) {
    return (
      <Palco lado={lado} classe={`palco-${aviso}`}>
        <Icone nome={aviso} />
        <strong className="aviso">{aviso === 'acerto' ? 'Acertou!' : 'Pulou!'}</strong>
        <span className="aviso-extra">{textoAcertos}</span>
      </Palco>
    )
  }
  return (
    <Palco lado={lado} classe={`palco-carta ${segundos <= 10 ? 'acabando' : ''}`} cores={regra && { fundo: regra.cor, texto: regra.texto }}>
      <div className="barra">
        <span className="relogio" aria-label={`${segundos} segundos`}>{(caos || duracao > 120) && segundos >= 60 ? `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}` : segundos}</span>
        <button type="button" className="pausar" onClick={pausar} aria-label="Pausar"><Icone nome="pausa" /></button>
        <span className="pontos">{textoAcertos}</span>
      </div>
      <div className="palavra" key={registros.length}><TextoGigante>{palavra}</TextoGigante></div>
      {regra && (
        <div className="regra" key={`r${registros.length}`} style={{ background: regra.texto, color: regra.cor }}>
          <IconeRegra nome={regra.icone} /><strong>{regra.nome}</strong>
        </div>
      )}
      {porToque && (
        <div className="toques">
          <button type="button" onPointerDown={() => responder('pulo')}><Icone nome="pulo" />Pular</button>
          <button type="button" onPointerDown={() => responder('acerto')}>Acertou<Icone nome="acerto" /></button>
        </div>
      )}
    </Palco>
  )
}
