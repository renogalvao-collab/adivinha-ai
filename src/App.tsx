import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DURACOES } from './config'
import { TEMAS } from './dados/temas'
import { AJUSTES_PADRAO, guardar, ler, type Ajustes } from './aparelho/guardar'
import { usarAjustes } from './aparelho/efeitos'
import { pedirPermissao } from './aparelho/sensor'
import { entrarNoPalco, sairDoPalco } from './aparelho/tela'
import { montarBaralho, sortear, type Usadas } from './logica/sorteio'
import { acabou, confirmarRodada, daVez, NOMES_MODO, type Modo, type Partida } from './logica/partida'
import type { Registro } from './logica/contagem'
import { comoTema, type MeuTema } from './logica/turma'
import { EditarTema, Turma } from './telas/Turma'
import { confirmarExplosao, acabouBomba, novaBomba, nomeDe, vidasPara, type Explosao, type PartidaBomba } from './logica/bomba'
import { BombaExplodiu, BombaFim, BombaRodada, BombaVez } from './telas/Bomba'
import { acusar, sortearImpostor } from './logica/impostor'
import { Acusar, ImpostorVez, Papeis, Revelar } from './telas/Impostor'
import type { Guiado } from './dados/guias'
import { ComoJoga, GuiaDoModo } from './telas/ComoJoga'
import { Rodada } from './telas/Rodada'
import { AjustesTela, Inicio, Jogadores, Modos, Regras, nomear, Placar, PREPARO_PADRAO, ResultadoTela, Temas, Tutorial, Vez, type Preparo } from './telas/Menus'

type NomeTela = 'inicio' | 'tutorial' | 'ajustes' | 'turma' | 'editar' | 'modos' | 'regras' | 'jogadores' | 'temas' | 'vez' | 'rodada' | 'resultado' | 'placar' | 'bombaVez' | 'bomba' | 'bombaExplodiu' | 'bombaFim' | 'papeis' | 'acusar' | 'revelar' | 'comoJoga' | 'guia'
/** Para onde vai o botão "voltar" do Android. Ausente = fica onde está. */
const VOLTAR: Partial<Record<NomeTela, NomeTela>> = { tutorial: 'inicio', ajustes: 'inicio', editar: 'turma', modos: 'turma', jogadores: 'inicio', temas: 'jogadores', vez: 'inicio', placar: 'inicio', rodada: 'vez', bombaVez: 'inicio', bomba: 'bombaVez', bombaFim: 'inicio', papeis: 'vez', acusar: 'resultado', comoJoga: 'inicio' }

const NENHUMA: string[] = []

export function App() {
  const [tela, setTela] = useState<NomeTela>('inicio')
  const [ajustes, setAjustes] = useState<Ajustes>(() => ({ ...AJUSTES_PADRAO, ...ler('ajustes', {}) }))
  const [preparo, setPreparo] = useState<Preparo>(() => ({ ...PREPARO_PADRAO, ...ler('preparo', {}) }))
  const [partida, setPartida] = useState<Partida | null>(() => ler('partida-v2', null))
  /** Só existe uma partida por vez: começar uma encerra a outra. */
  const [bomba, setBomba] = useState<PartidaBomba | null>(() => ler('bomba-v1', null))
  const [turma, setTurma] = useState<MeuTema[]>(() => ler('turma', []))
  const [editando, setEditando] = useState('')
  const [antesDaTurma, setAntesDaTurma] = useState<NomeTela>('inicio')
  const [viuTutorial, setViuTutorial] = useState(() => ler('viuTutorial', false))
  /** Modos cuja explicação já foi vista: ela abre sozinha só na primeira vez. */
  const [guias, setGuias] = useState<Guiado[]>(() => ler('guias', []))
  const [guia, setGuia] = useState<{ modo: Guiado; volta: NomeTela; segue: NomeTela }>({ modo: 'classico', volta: 'inicio', segue: 'inicio' })
  const [sensorLiberado, setSensorLiberado] = useState(true)
  /** A partida está sendo montada a partir de um tema da turma. */
  const [pelaTurma, setPelaTurma] = useState(false)
  const antesDoModo: NomeTela = pelaTurma ? 'modos' : 'inicio'
  const antesDosJogadores: NomeTela = preparo.modo === 'caos' ? 'regras' : antesDoModo
  const depoisDoTutorial = useRef<NomeTela>('inicio')

  useEffect(() => { usarAjustes(ajustes); guardar('ajustes', ajustes) }, [ajustes])
  useEffect(() => guardar('preparo', preparo), [preparo])
  useEffect(() => guardar('turma', turma), [turma])
  useEffect(() => guardar('partida-v2', partida), [partida])
  useEffect(() => guardar('bomba-v1', bomba), [bomba])

  useEffect(() => {
    if (tela !== 'inicio' && !history.state?.jogo) history.pushState({ jogo: 1 }, '')
    if (tela !== 'rodada' && tela !== 'bomba') void sairDoPalco()
    window.scrollTo(0, 0)
    const voltou = () => {
      const destino = tela === 'jogadores' ? antesDosJogadores : tela === 'regras' ? antesDoModo : tela === 'guia' ? guia.volta : tela === 'turma' ? antesDaTurma : VOLTAR[tela]
      if (destino) setTela(destino)
      if (tela !== 'inicio' && destino !== 'inicio') history.pushState({ jogo: 1 }, '')
    }
    window.addEventListener('popstate', voltou)
    return () => window.removeEventListener('popstate', voltou)
  }, [tela, antesDosJogadores, antesDoModo, antesDaTurma, guia.volta])

  // Roda dentro do toque que escolhe o modo: é a exigência do iPhone.
  const liberarSensor = () => {
    if (ajustes.controle === 'inclinar') void pedirPermissao().then(setSensorLiberado)
  }

  const cartas = bomba ?? partida
  const baralho = useMemo(
    () => (cartas ? montarBaralho([...TEMAS, ...(cartas.temasDaTurma ?? [])].filter((t) => cartas.temas.includes(t.id)), cartas.dificuldades) : []),
    [cartas?.temas, cartas?.dificuldades, cartas?.temasDaTurma], // eslint-disable-line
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

  const explodiu = useCallback((pendente: Explosao) => {
    setBomba((b) => b && { ...b, pendente })
    setTela('bombaExplodiu')
  }, [])

  const duracaoDo = (modo?: Modo) => (modo === 'caos' ? ajustes.duracaoCaos : modo === 'impostor' ? ajustes.tempoImpostor : ajustes.duracao)
  const regrasDaBomba = (pessoas: number) => ({ vidas: ajustes.vidas || vidasPara(pessoas), pavio: ajustes.pavio })
  const comecarPartida = () => {
    const tipo = preparo.modo === 'impostor' ? 'individual' : preparo.tipo
    const base = {
      tipo,
      participantes: nomear(tipo === 'individual' ? preparo.individual : preparo.equipes, tipo),
      temas: preparo.temas, temasDaTurma: turma.filter((t) => preparo.temas.includes(t.id)).map(comoTema), dificuldades: preparo.dificuldades,
    }
    const rodadas = preparo.modo === 'impostor' ? preparo.rodadasImpostor : preparo.rodadas
    if (preparo.modo === 'bomba') {
      setPartida(null)
      setBomba(novaBomba({ ...base, ...regrasDaBomba(base.participantes.length) }))
      return setTela('bombaVez')
    }
    setBomba(null)
    setPartida({
      ...base, modo: preparo.modo, semRegras: preparo.semRegras, rodadas, duracao: duracaoDo(preparo.modo),
      vez: 0, placar: {}, pendente: null, historico: [],
    })
    setTela('vez')
  }

  const emAndamento = bomba && !acabouBomba(bomba) ? `Bomba, começa com ${nomeDe(bomba, bomba.portador)}`
    : partida && !acabou(partida) ? `${NOMES_MODO[partida.modo ?? 'classico']}, vez de ${daVez(partida).nome}` : null

  /** Primeira vez de todas: mostra o tutorial antes. */
  const seguir = (destino: NomeTela) => { depoisDoTutorial.current = destino; setTela(viuTutorial ? destino : 'tutorial') }
  const abrirGuia = (modo: Guiado, volta: NomeTela, segue: NomeTela = volta) => { setGuia({ modo, volta, segue }); setTela('guia') }
  const lerGuia = (modo: Guiado) => { if (!guias.includes(modo)) { setGuias([...guias, modo]); guardar('guias', [...guias, modo]) } }
  const escolherModo = (modo: Modo, volta: NomeTela) => {
    setPreparo((p) => ({ ...p, modo }))
    const destino = modo === 'caos' ? 'regras' : 'jogadores'
    if (guias.includes(modo)) return seguir(destino)
    setGuia({ modo, volta, segue: destino })
    seguir('guia')
  }
  const abrirTurma = () => { setAntesDaTurma(tela); setTela('turma') }
  const temaEditado = turma.find((t) => t.id === editando)

  switch (tela) {
    case 'comoJoga':
      return <ComoJoga ajustes={ajustes} aoVoltar={() => setTela('inicio')} aoBasico={() => { depoisDoTutorial.current = 'comoJoga'; setTela('tutorial') }} aoAbrir={(m) => abrirGuia(m, 'comoJoga')} />
    case 'guia': {
      const daLista = guia.volta === 'comoJoga'
      return <GuiaDoModo modo={guia.modo} ajustes={ajustes} aoVoltar={() => setTela(guia.volta)} botao={daLista ? 'Jogar agora' : 'Entendi'} aoSeguir={() => {
        lerGuia(guia.modo)
        if (!daLista) return setTela(guia.segue)
        if (guia.modo === 'turma') { setAntesDaTurma('inicio'); return setTela('turma') }
        liberarSensor()
        setPelaTurma(false)
        setPreparo({ ...preparo, modo: guia.modo })
        setTela(guia.modo === 'caos' ? 'regras' : 'jogadores')
      }} />
    }
    case 'turma':
      return <Turma aoAjuda={() => abrirGuia('turma', 'turma')} temas={turma} aoMudar={(t) => { void navigator.storage?.persist?.(); setTurma(t) }} aoJogar={(id) => { liberarSensor(); setPelaTurma(true); setPreparo({ ...preparo, temas: [id] }); setTela('modos') }} aoAbrir={(id) => { setEditando(id); setTela('editar') }} aoVoltar={() => setTela(antesDaTurma)} />
    case 'editar':
      if (!temaEditado) break
      return <EditarTema key={editando} tema={temaEditado} aoMudar={(t) => setTurma(turma.map((x) => (x.id === t.id ? t : x)))}
        aoVoltar={() => { if (!temaEditado.nome.trim() && !temaEditado.palavras.length) setTurma((l) => l.filter((x) => x.id !== editando || x.palavras.length > 0)); setTela('turma') }}
        aoApagar={() => { setTurma(turma.filter((x) => x.id !== editando)); setPreparo({ ...preparo, temas: preparo.temas.filter((x) => x !== editando) }); setTela('turma') }} />
    case 'tutorial':
      return <Tutorial aoFim={() => { setViuTutorial(true); guardar('viuTutorial', true); setTela(depoisDoTutorial.current) }} />
    case 'ajustes':
      return <AjustesTela ajustes={ajustes} aoMudar={setAjustes} aoVoltar={() => setTela('inicio')} />
    case 'jogadores':
      return <Jogadores aoAjuda={() => abrirGuia(preparo.modo, 'jogadores')} ajustes={ajustes} aoAjustar={setAjustes} preparo={preparo} aoMudar={setPreparo} aoVoltar={() => setTela(antesDosJogadores)} aoSeguir={() => setTela('temas')} />
    case 'modos':
      return <Modos ajustes={ajustes} aoVoltar={() => setTela('turma')} aoEscolher={(modo) => escolherModo(modo, 'modos')} />
    case 'regras':
      return <Regras aoAjuda={() => abrirGuia('caos', 'regras')} preparo={preparo} aoMudar={setPreparo} aoVoltar={() => setTela(antesDoModo)} aoSeguir={() => setTela('jogadores')} />
    case 'temas':
      return <Temas turma={turma} aoTurma={abrirTurma} preparo={preparo} aoMudar={setPreparo} aoVoltar={() => setTela('jogadores')} aoSeguir={comecarPartida} />
  }
  if (bomba) {
    switch (tela) {
      case 'bombaVez':
        return <BombaVez partida={bomba} aoVoltar={() => setTela('inicio')} aoComecar={() => { void entrarNoPalco(); setTela('bomba') }} />
      case 'bomba':
        return <BombaRodada partida={bomba} inclinar={ajustes.controle === 'inclinar' && sensorLiberado} negado={ajustes.controle === 'inclinar' && !sensorLiberado} novaPalavra={novaPalavra} aoExplodir={explodiu} aoSair={() => setTela('bombaVez')} />
      case 'bombaExplodiu':
        if (!bomba.pendente) break
        return <BombaExplodiu partida={bomba} aoConfirmar={(quem) => { const b = confirmarExplosao(bomba, quem); setBomba(b); setTela(acabouBomba(b) ? 'bombaFim' : 'bombaVez') }} />
      case 'bombaFim':
        return <BombaFim partida={bomba} aoInicio={() => setTela('inicio')} aoRevanche={() => { setBomba(novaBomba({ ...bomba, ...regrasDaBomba(bomba.participantes.length) })); setTela('bombaVez') }} />
    }
  }
  if (partida) {
    switch (tela) {
      case 'vez':
        if (partida.modo === 'impostor') return <ImpostorVez partida={partida} aoVoltar={() => setTela('inicio')} aoSeguir={() => { setPartida(sortearImpostor(partida)); setTela('papeis') }} />
        return <Vez partida={partida} aoVoltar={() => setTela('inicio')} aoComecar={() => { void entrarNoPalco(); setTela('rodada') }} />
      case 'papeis':
        return <Papeis partida={partida} aoVoltar={() => setTela('vez')} aoPronto={() => { void entrarNoPalco(); setTela('rodada') }} />
      case 'acusar':
        return <Acusar partida={partida} aoVoltar={() => setTela('resultado')} aoAcusar={(id) => { setPartida(acusar(partida, id, partida.pendente ?? [])); setTela('revelar') }} />
      case 'revelar':
        return <Revelar partida={partida} aoSeguir={() => setTela('placar')} />
      case 'rodada':
        return <Rodada caos={partida.modo === 'caos'} semRegras={partida.semRegras ?? NENHUMA} duracao={partida.duracao ?? DURACOES[0]} nome={daVez(partida).nome} inclinar={ajustes.controle === 'inclinar' && sensorLiberado} negado={ajustes.controle === 'inclinar' && !sensorLiberado} novaPalavra={novaPalavra} aoTerminar={terminarRodada} aoSair={() => setTela('vez')} />
      case 'resultado':
        return <ResultadoTela partida={partida} aoCorrigir={(pendente) => setPartida({ ...partida, pendente })} aoConfirmar={() => { if (partida.modo === 'impostor') return setTela('acusar'); setPartida(confirmarRodada(partida, partida.pendente ?? [])); setTela('placar') }} />
      case 'placar':
        return <Placar partida={partida} aoSeguir={() => setTela('vez')} aoInicio={() => setTela('inicio')} aoRevanche={() => { setPartida({ ...partida, duracao: duracaoDo(partida.modo), vez: 0, placar: {}, pendente: null, historico: [], impostor: undefined, bonus: {}, casos: [] }); setTela('vez') }} />
    }
  }
  return (
    <Inicio
      emAndamento={emAndamento}
      aoModo={(modo) => { liberarSensor(); setPelaTurma(false); escolherModo(modo, 'inicio') }}
      aoContinuar={() => { liberarSensor(); setTela(bomba ? (bomba.pendente ? 'bombaExplodiu' : 'bombaVez') : partida?.pendente ? 'resultado' : 'vez') }}
      aoTutorial={() => setTela('comoJoga')}
      aoTurma={abrirTurma}
      aoAjustes={() => setTela('ajustes')}
    />
  )
}
