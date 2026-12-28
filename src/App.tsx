import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DURACOES } from './config'
import { TEMAS } from './dados/temas'
import { AJUSTES_PADRAO, guardar, ler, type Ajustes } from './aparelho/guardar'
import { usarAjustes } from './aparelho/efeitos'
import { pedirPermissao } from './aparelho/sensor'
import { entrarNoPalco, sairDoPalco } from './aparelho/tela'
import { montarBaralho, sortear, type Usadas } from './logica/sorteio'
import { acabou, confirmarRodada, daVez, type Modo, type Partida } from './logica/partida'
import type { Registro } from './logica/contagem'
import { Rodada } from './telas/Rodada'
import { AjustesTela, Inicio, Jogadores, Modos, Regras, nomear, Placar, PREPARO_PADRAO, ResultadoTela, Temas, Tutorial, Vez, type Preparo } from './telas/Menus'

type NomeTela = 'inicio' | 'tutorial' | 'ajustes' | 'modos' | 'regras' | 'jogadores' | 'temas' | 'vez' | 'rodada' | 'resultado' | 'placar'
/** Para onde vai o botão "voltar" do Android. Ausente = fica onde está. */
const VOLTAR: Partial<Record<NomeTela, NomeTela>> = { tutorial: 'inicio', ajustes: 'inicio', modos: 'inicio', regras: 'modos', jogadores: 'modos', temas: 'jogadores', vez: 'inicio', placar: 'inicio', rodada: 'vez' }

const NENHUMA: string[] = []

export function App() {
  const [tela, setTela] = useState<NomeTela>('inicio')
  const [ajustes, setAjustes] = useState<Ajustes>(() => ({ ...AJUSTES_PADRAO, ...ler('ajustes', {}) }))
  const [preparo, setPreparo] = useState<Preparo>(() => ({ ...PREPARO_PADRAO, ...ler('preparo', {}) }))
  const [partida, setPartida] = useState<Partida | null>(() => ler('partida-v2', null))
  const [viuTutorial, setViuTutorial] = useState(() => ler('viuTutorial', false))
  const [sensorLiberado, setSensorLiberado] = useState(true)
  const depoisDoTutorial = useRef<NomeTela>('inicio')

  useEffect(() => { usarAjustes(ajustes); guardar('ajustes', ajustes) }, [ajustes])
  useEffect(() => guardar('preparo', preparo), [preparo])
  useEffect(() => guardar('partida-v2', partida), [partida])

  useEffect(() => {
    if (tela !== 'inicio' && !history.state?.jogo) history.pushState({ jogo: 1 }, '')
    if (tela !== 'rodada') void sairDoPalco()
    window.scrollTo(0, 0)
    const voltou = () => {
      const destino = tela === 'jogadores' && preparo.modo === 'caos' ? 'regras' : VOLTAR[tela]
      if (destino) setTela(destino)
      if (tela !== 'inicio' && destino !== 'inicio') history.pushState({ jogo: 1 }, '')
    }
    window.addEventListener('popstate', voltou)
    return () => window.removeEventListener('popstate', voltou)
  }, [tela, preparo.modo])

  // Roda dentro do toque no botão "Jogar": é a exigência do iPhone.
  const liberarSensor = () => {
    if (ajustes.controle === 'inclinar') void pedirPermissao().then(setSensorLiberado)
  }

  const baralho = useMemo(
    () => (partida ? montarBaralho(TEMAS.filter((t) => partida.temas.includes(t.id)), partida.dificuldades) : []),
    [partida?.temas, partida?.dificuldades], // eslint-disable-line
  )
  const novaPalavra = useCallback(() => {
    const s = sortear(baralho, ler<Usadas>('usadas', {}))
    guardar('usadas', s.usadas)
    return s.carta.palavra
  }, [baralho])

  const terminarRodada = useCallback((pendente: Registro[]) => {
    setPartida((p) => p && { ...p, pendente })
    setTela('resultado')
  }, [])

  const duracaoDo = (modo?: Modo) => (modo === 'caos' ? ajustes.duracaoCaos : ajustes.duracao)
  const comecarPartida = () => {
    setPartida({
      modo: preparo.modo, semRegras: preparo.semRegras, tipo: preparo.tipo,
      participantes: nomear(preparo.tipo === 'individual' ? preparo.individual : preparo.equipes, preparo.tipo),
      temas: preparo.temas, dificuldades: preparo.dificuldades, rodadas: preparo.rodadas, duracao: duracaoDo(preparo.modo),
      vez: 0, placar: {}, pendente: null, historico: [],
    })
    setTela('vez')
  }

  const antesDosJogadores = preparo.modo === 'caos' ? 'regras' : 'modos'
  const emAndamento = partida !== null && !acabou(partida)

  switch (tela) {
    case 'tutorial':
      return <Tutorial ajustes={ajustes} aoFim={() => { setViuTutorial(true); guardar('viuTutorial', true); setTela(depoisDoTutorial.current) }} />
    case 'ajustes':
      return <AjustesTela ajustes={ajustes} aoMudar={setAjustes} aoVoltar={() => setTela('inicio')} />
    case 'jogadores':
      return <Jogadores preparo={preparo} aoMudar={setPreparo} aoVoltar={() => setTela(antesDosJogadores)} aoSeguir={() => setTela('temas')} />
    case 'modos':
      return <Modos ajustes={ajustes} aoVoltar={() => setTela('inicio')} aoEscolher={(modo) => { setPreparo({ ...preparo, modo }); setTela(modo === 'caos' ? 'regras' : 'jogadores') }} />
    case 'regras':
      return <Regras preparo={preparo} aoMudar={setPreparo} aoVoltar={() => setTela('modos')} aoSeguir={() => setTela('jogadores')} />
    case 'temas':
      return <Temas preparo={preparo} aoMudar={setPreparo} aoVoltar={() => setTela('jogadores')} aoSeguir={comecarPartida} />
  }
  if (partida) {
    switch (tela) {
      case 'vez':
        return <Vez partida={partida} aoVoltar={() => setTela('inicio')} aoComecar={() => { void entrarNoPalco(); setTela('rodada') }} />
      case 'rodada':
        return <Rodada caos={partida.modo === 'caos'} semRegras={partida.semRegras ?? NENHUMA} duracao={partida.duracao ?? DURACOES[0]} nome={daVez(partida).nome} inclinar={ajustes.controle === 'inclinar' && sensorLiberado} negado={ajustes.controle === 'inclinar' && !sensorLiberado} novaPalavra={novaPalavra} aoTerminar={terminarRodada} aoSair={() => setTela('vez')} />
      case 'resultado':
        return <ResultadoTela partida={partida} aoCorrigir={(pendente) => setPartida({ ...partida, pendente })} aoConfirmar={() => { setPartida(confirmarRodada(partida, partida.pendente ?? [])); setTela('placar') }} />
      case 'placar':
        return <Placar partida={partida} aoSeguir={() => setTela('vez')} aoInicio={() => setTela('inicio')} aoRevanche={() => { setPartida({ ...partida, duracao: duracaoDo(partida.modo), vez: 0, placar: {}, pendente: null, historico: [] }); setTela('vez') }} />
    }
  }
  return (
    <Inicio
      temPartida={emAndamento}
      aoJogar={() => { liberarSensor(); depoisDoTutorial.current = 'modos'; setTela(viuTutorial ? 'modos' : 'tutorial') }}
      aoContinuar={() => { liberarSensor(); setTela(partida?.pendente ? 'resultado' : 'vez') }}
      aoTutorial={() => { depoisDoTutorial.current = 'inicio'; setTela('tutorial') }}
      aoAjustes={() => setTela('ajustes')}
    />
  )
}
