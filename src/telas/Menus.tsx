import { useState, type CSSProperties } from 'react'
import { DURACOES, DURACOES_CAOS, DURACOES_IMPOSTOR, NOME_JOGO } from '../config'
import { DIFICULDADES, TEMAS, type Dificuldade } from '../dados/temas'
import { comoTema, type MeuTema } from '../logica/turma'
import type { Ajustes } from '../aparelho/guardar'
import { contar, corrigir, palavras, type Registro } from '../logica/contagem'
import { acabou, classificacao, daVez, rodadaAtual, type Modo, type Participante, type Partida } from '../logica/partida'
import { minutosPrevistos, PAVIOS, pavioPara, VIDAS, vidasPara, type Pavio } from '../logica/bomba'
import { MINIMO_IMPOSTOR, minutosImpostor } from '../logica/impostor'
import { testarSom } from '../aparelho/efeitos'
import { premiar } from '../logica/premios'
import { REGRAS, regraPorId } from '../dados/regras'
import { IconeRegra } from '../componentes/IconeRegra'
import { Botao, Escolha, Icone, Tela } from '../componentes/basicos'

const GIROS = [-7, 5, -3, 8, -5, 4]

export function Inicio({ emAndamento, aoModo, aoContinuar, aoTurma, aoTutorial, aoAjustes }: { emAndamento: string | null; aoModo: (m: Modo) => void; aoContinuar: () => void; aoTurma: () => void; aoTutorial: () => void; aoAjustes: () => void }) {
  const nome = NOME_JOGO.split(' ')
  return (
    <main className="inicio">
      <div className="letreiro">
        <h1 aria-label={NOME_JOGO}>
          {nome.map((p, i) => (
            <span key={i} aria-hidden="true" className={i % 2 ? 'torta' : 'reta'} style={{ '--letras': Math.max(p.length, 4) } as CSSProperties}>
              {[...p].map((l, j) => <i key={j} className={l.normalize('NFD').includes('\u0301') ? 'agudo' : undefined} style={i % 2 ? { rotate: `${GIROS[j % GIROS.length]}deg` } : undefined}>{l.normalize('NFD').replace('\u0301', '')}</i>)}
            </span>
          ))}
        </h1>
      </div>
      <nav>
        {emAndamento && <button type="button" className="continuar" onClick={aoContinuar}><strong>Continuar partida</strong><span>{emAndamento}</span></button>}
        <h2>Escolha o modo</h2>
        <div className="modos">
          <button type="button" className="m-classico" onClick={() => aoModo('classico')}><IconeRegra nome="celular" /><strong>Clássico</strong><span>Dicas livres, contra o relógio</span></button>
          <button type="button" className="m-caos" onClick={() => aoModo('caos')}><IconeRegra nome="caos" /><strong>Caos</strong><span>Dicas com regra maluca</span></button>
          <button type="button" className="m-bomba" onClick={() => aoModo('bomba')}><IconeRegra nome="bomba" /><strong>Bomba</strong><span>Acerte e passe antes de explodir</span></button>
          <button type="button" className="m-impostor" onClick={() => aoModo('impostor')}><IconeRegra nome="mascara" /><strong>Impostor</strong><span>Descubra quem está mentindo</span></button>
          <button type="button" className="m-turma" onClick={aoTurma}><IconeRegra nome="turma" /><strong>Minha Turma</strong><span>Jogue com palavras criadas por vocês</span></button>
        </div>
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
    { titulo: 'Celular na testa', texto: 'Segure deitado, com a tela virada para a turma. Só você não vê a palavra. Todo mundo dá dicas para você adivinhar.', arte: <div className="arte-testa"><b>GATO</b></div> },
    { titulo: 'Incline para responder', texto: 'Depois volte o celular à posição reta para ver a próxima carta.', arte: <div className="arte-inclina"><span className="sim"><Icone nome="cima" />Para cima: acertou</span><span className="nao"><Icone nome="baixo" />Para baixo: pular</span></div> },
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

function TesteDeSom() {
  const [estado, setEstado] = useState<'' | 'tocou' | 'falhou'>('')
  return (
    <>
      <Botao tipo="leve" onClick={() => void testarSom().then((ok) => setEstado(ok ? 'tocou' : 'falhou'))}>Testar som</Botao>
      {estado && <p className="nota" role="status">{estado === 'tocou'
        ? 'O jogo tocou três notas. Não ouviu? Aumente o volume agora, tire o celular do silencioso e veja se ele não está conectado a um fone ou caixa Bluetooth.'
        : 'O celular bloqueou o som. Feche o jogo por completo, abra de novo e repita o teste.'}</p>}
    </>
  )
}

const NOMES_PAVIO: Record<Pavio, string> = { curto: 'Curto', medio: 'Médio', longo: 'Longo' }
const faixa = (p: Pavio) => `entre ${PAVIOS[p][0]} e ${PAVIOS[p][1]} segundos`

/** Os mesmos controles nos Ajustes e na tela dos jogadores, onde já se sabe quantos vão jogar. */
function AjusteBomba({ ajustes, aoMudar, pessoas }: { ajustes: Ajustes; aoMudar: (a: Ajustes) => void; pessoas?: number }) {
  const pavio = ajustes.pavio === 'auto' ? pessoas && pavioPara(pessoas) : ajustes.pavio
  const vidas = ajustes.vidas || (pessoas && vidasPara(pessoas))
  return (
    <>
      <Escolha rotulo="Vidas na Bomba" opcoes={[{ id: 0, nome: 'Automático' }, ...VIDAS.map((n) => ({ id: n, nome: String(n) }))]} valor={ajustes.vidas} aoMudar={(v) => aoMudar({ ...ajustes, vidas: v })} />
      <Escolha rotulo="Tempo da Bomba" opcoes={[{ id: 'auto' as Ajustes['pavio'], nome: 'Automático' }, ...(Object.keys(PAVIOS) as Pavio[]).map((id) => ({ id, nome: NOMES_PAVIO[id] }))]} valor={ajustes.pavio} aoMudar={(p) => aoMudar({ ...ajustes, pavio: p })} />
      {pessoas && vidas && pavio
        ? <p className="previsao"><strong>Com {pessoas} participantes</strong>{vidas} {vidas === 1 ? 'vida' : 'vidas'} para cada, explode {faixa(pavio)}. Partida de uns {minutosPrevistos(pessoas, vidas, pavio)} minutos.</p>
        : <p className="nota">{pavio ? `Explode ${faixa(pavio)}.` : 'No automático, o jogo equilibra pelo número de participantes.'}</p>}
    </>
  )
}

export function AjustesTela({ ajustes, aoMudar, aoVoltar }: { ajustes: Ajustes; aoMudar: (a: Ajustes) => void; aoVoltar: () => void }) {
  const simNao = [{ id: 'sim', nome: 'Ligado' }, { id: 'nao', nome: 'Desligado' }]
  return (
    <Tela titulo="Ajustes" aoVoltar={aoVoltar}>
      <Escolha rotulo="Tempo no Clássico" opcoes={DURACOES.map((d) => ({ id: d, nome: `${d} segundos` }))} valor={ajustes.duracao} aoMudar={(duracao) => aoMudar({ ...ajustes, duracao })} />
      <Escolha rotulo="Tempo no Caos" opcoes={DURACOES_CAOS.map((d) => ({ id: d, nome: `${d / 60} minutos` }))} valor={ajustes.duracaoCaos} aoMudar={(duracaoCaos) => aoMudar({ ...ajustes, duracaoCaos })} />
      <Escolha rotulo="Tempo no Impostor, em segundos" opcoes={[...DURACOES_IMPOSTOR].sort((a, b) => a - b).map((d) => ({ id: d, nome: String(d) }))} valor={ajustes.tempoImpostor} aoMudar={(tempoImpostor) => aoMudar({ ...ajustes, tempoImpostor })} />
      <AjusteBomba ajustes={ajustes} aoMudar={aoMudar} />
      <p className="nota">Vale para a próxima partida. Uma partida já começada mantém o tempo dela.</p>
      <Escolha rotulo="Sons" opcoes={simNao} valor={ajustes.som ? 'sim' : 'nao'} aoMudar={(v) => aoMudar({ ...ajustes, som: v === 'sim' })} />
      {ajustes.som && <TesteDeSom />}
      <Escolha rotulo="Vibração" opcoes={simNao} valor={ajustes.vibracao ? 'sim' : 'nao'} aoMudar={(v) => aoMudar({ ...ajustes, vibracao: v === 'sim' })} />
      {!('vibrate' in navigator) && <p className="nota">Este aparelho não vibra pelo navegador. O jogo usa som e cor.</p>}
      <Escolha rotulo="Como responder" opcoes={[{ id: 'inclinar', nome: 'Inclinar' }, { id: 'tocar', nome: 'Tocar na tela' }]} valor={ajustes.controle} aoMudar={(controle) => aoMudar({ ...ajustes, controle })} />
    </Tela>
  )
}

export interface Preparo {
  modo: Modo
  semRegras: string[]
  tipo: Partida['tipo']
  individual: Participante[]
  equipes: Participante[]
  temas: string[]
  dificuldades: Dificuldade[]
  rodadas: number
  /** O Impostor tem contagem própria: cada vez dele é mais longa. */
  rodadasImpostor: number
}
export const PREPARO_PADRAO: Preparo = {
  modo: 'caos',
  semRegras: [],
  tipo: 'individual',
  individual: [{ id: 'j1', nome: '' }, { id: 'j2', nome: '' }],
  equipes: [{ id: 'e1', nome: 'Time Coxinha' }, { id: 'e2', nome: 'Time Pastel' }],
  temas: ['animais'],
  dificuldades: ['facil', 'media'],
  rodadas: 2,
  rodadasImpostor: 1,
}
export const nomear = (ps: Participante[], tipo: Partida['tipo']) =>
  ps.map((p, i) => ({ ...p, nome: p.nome.trim() || `${tipo === 'individual' ? 'Jogador' : 'Equipe'} ${i + 1}` }))

export function Modos({ ajustes, aoVoltar, aoEscolher }: { ajustes: Ajustes; aoVoltar: () => void; aoEscolher: (m: Modo) => void }) {
  return (
    <Tela titulo="Como vão jogar?" aoVoltar={aoVoltar}>
      <p className="nota">As palavras serão as do seu tema. Escolha como a turma dá as dicas.</p>
      <button type="button" className="modo modo-caos" onClick={() => aoEscolher('caos')}>
        <strong>Caos</strong>
        <span>Cada palavra vem com uma regra maluca para quem dá as dicas. Rodada de {ajustes.duracaoCaos / 60} minutos.</span>
        <span className="fila">{REGRAS.map((r) => <i key={r.id} style={{ background: r.cor, color: r.texto }}><IconeRegra nome={r.icone} /></i>)}</span>
      </button>
      <button type="button" className="modo modo-classico" onClick={() => aoEscolher('classico')}>
        <strong>Clássico</strong>
        <span>Só a palavra. As dicas são livres. Rodada de {ajustes.duracao} segundos.</span>
      </button>
      <button type="button" className="modo modo-bomba" onClick={() => aoEscolher('bomba')}>
        <strong>Bomba</strong>
        <span>Acertou, passa o celular. Quem estiver com ele na explosão perde uma vida.</span>
      </button>
      <button type="button" className="modo modo-impostor" onClick={() => aoEscolher('impostor')}>
        <strong>Impostor</strong>
        <span>Alguém da turma mente nas dicas. Descubra quem é. Para 4 pessoas ou mais.</span>
      </button>
    </Tela>
  )
}

export function Regras({ aoAjuda, preparo, aoMudar, aoVoltar, aoSeguir }: { aoAjuda: () => void; preparo: Preparo; aoMudar: (p: Preparo) => void; aoVoltar: () => void; aoSeguir: () => void }) {
  const fora = preparo.semRegras
  const ligadas = REGRAS.filter((r) => !fora.includes(r.id)).length
  const mudar = (semRegras: string[]) => aoMudar({ ...preparo, semRegras })
  return (
    <Tela titulo="Quais regras?" aoVoltar={aoVoltar} aoAjuda={aoAjuda} rodape={<Botao disabled={!ligadas} onClick={aoSeguir}>{ligadas ? `Jogar com ${ligadas} ${ligadas === 1 ? 'regra' : 'regras'}` : 'Escolha uma regra'}</Botao>}>
      <p className="nota">Toque para ligar ou desligar.</p>
      <ul className="regras">
        {REGRAS.map((r) => {
          const ligada = !fora.includes(r.id)
          return (
            <li key={r.id}>
              <button type="button" aria-pressed={ligada} style={ligada ? { background: r.cor, color: r.texto } : undefined} onClick={() => mudar(alternar(fora, r.id))}>
                <IconeRegra nome={r.icone} /><span><b>{r.nome}</b>{r.explicacao}</span><span className="marca">{ligada && <Icone nome="acerto" />}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <Botao tipo="leve" onClick={() => mudar(fora.length ? [] : REGRAS.map((r) => r.id))}>{fora.length ? 'Ligar todas' : 'Desligar todas'}</Botao>
    </Tela>
  )
}

export function Jogadores({ aoAjuda, ajustes, aoAjustar, preparo, aoMudar, aoVoltar, aoSeguir }: { aoAjuda: () => void; ajustes: Ajustes; aoAjustar: (a: Ajustes) => void; preparo: Preparo; aoMudar: (p: Preparo) => void; aoVoltar: () => void; aoSeguir: () => void }) {
  const impostor = preparo.modo === 'impostor'
  const rodadas = impostor ? preparo.rodadasImpostor : preparo.rodadas
  const minimo = impostor ? MINIMO_IMPOSTOR : 2
  const campo = impostor || preparo.tipo === 'individual' ? 'individual' : 'equipes'
  const lista = preparo[campo]
  const limite = campo === 'individual' ? 12 : 6
  const faltam = minimo - lista.length
  const mudar = (l: Participante[]) => aoMudar({ ...preparo, [campo]: l })
  return (
    <Tela titulo="Quem joga?" aoVoltar={aoVoltar} aoAjuda={aoAjuda} rodape={<Botao disabled={faltam > 0} onClick={aoSeguir}>{faltam > 0 ? `${faltam === 1 ? 'Falta' : 'Faltam'} ${faltam} ${faltam === 1 ? 'jogador' : 'jogadores'}` : 'Escolher temas'}</Botao>}>
      {impostor ? <p className="nota">O Impostor precisa de {MINIMO_IMPOSTOR} pessoas ou mais, cada uma por si.</p> : <Escolha rotulo="Formato" opcoes={[{ id: 'individual', nome: 'Cada um por si' }, { id: 'equipes', nome: 'Equipes' }]} valor={preparo.tipo} aoMudar={(tipo) => aoMudar({ ...preparo, tipo })} />}
      <ol className="nomes">
        {lista.map((p, i) => (
          <li key={p.id}>
            <input value={p.nome} maxLength={18} autoComplete="off" enterKeyHint="done" aria-label={`Nome ${i + 1}`}
              placeholder={campo === 'individual' ? `Jogador ${i + 1}` : `Equipe ${i + 1}`}
              onChange={(e) => mudar(lista.map((x) => (x.id === p.id ? { ...x, nome: e.target.value } : x)))}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
            {lista.length > minimo && <button type="button" aria-label={`Tirar ${p.nome || `nome ${i + 1}`}`} onClick={() => mudar(lista.filter((x) => x.id !== p.id))}><Icone nome="fechar" /></button>}
          </li>
        ))}
      </ol>
      {lista.length < limite && (
        <Botao tipo="leve" onClick={() => mudar([...lista, { id: `${campo[0]}${Date.now()}`, nome: '' }])}>{campo === 'individual' ? 'Mais um jogador' : 'Mais uma equipe'}</Botao>
      )}
      {preparo.modo === 'bomba'
        ? <><p className="nota">Coloque os nomes na ordem da roda: a bomba passa de um para o outro nessa ordem.</p><AjusteBomba ajustes={ajustes} aoMudar={aoAjustar} pessoas={lista.length} /></>
        : <Escolha rotulo="Rodadas para cada um" opcoes={[1, 2, 3, 5].map((n) => ({ id: n, nome: String(n) }))} valor={rodadas} aoMudar={(n) => aoMudar({ ...preparo, [impostor ? 'rodadasImpostor' : 'rodadas']: n })} />}
      {impostor && faltam <= 0 && <p className="previsao"><strong>Com {lista.length} participantes</strong>Cada um adivinha {rodadas} {rodadas === 1 ? 'vez' : 'vezes'}. Partida de uns {minutosImpostor(lista.length, rodadas, ajustes.tempoImpostor)} minutos.</p>}
    </Tela>
  )
}

function alternar<T>(lista: T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]
}

export function Temas({ turma, aoTurma, preparo, aoMudar, aoVoltar, aoSeguir }: { turma: MeuTema[]; aoTurma: () => void; preparo: Preparo; aoMudar: (p: Preparo) => void; aoVoltar: () => void; aoSeguir: () => void }) {
  const lista = [...turma.filter((t) => t.palavras.length).map(comoTema), ...TEMAS]
  const marcados = lista.filter((t) => preparo.temas.includes(t.id))
  const todos = marcados.length === lista.length
  const pronto = marcados.length > 0 && (preparo.dificuldades.length > 0 || marcados.every((t) => t.semDificuldade))
  return (
    <Tela titulo="Temas" aoVoltar={aoVoltar} rodape={<Botao disabled={!pronto} onClick={aoSeguir}>{pronto ? 'Começar' : marcados.length ? 'Escolha a dificuldade' : 'Escolha um tema'}</Botao>}>
      <p className="nota">Marque quantos quiser: as cartas se misturam.</p>
      <Botao tipo="leve" onClick={() => aoMudar({ ...preparo, temas: todos ? [] : lista.map((t) => t.id) })}>{todos ? 'Desmarcar todos' : 'Misturar todos'}</Botao>
      <div className="temas">
        {lista.map((t) => (
          <button type="button" key={t.id} className={t.semDificuldade ? 'tema-meu' : undefined} aria-pressed={preparo.temas.includes(t.id)} style={{ background: t.cor }} onClick={() => aoMudar({ ...preparo, temas: alternar(preparo.temas, t.id) })}>
            <span>{t.nome}{t.semDificuldade && <small>Minha Turma, {t.palavras.facil.length} {palavras(t.palavras.facil.length)}</small>}</span>
            <span className="marca">{preparo.temas.includes(t.id) && <Icone nome="acerto" />}</span>
          </button>
        ))}
      </div>
      <Botao tipo="leve" onClick={aoTurma}>{turma.length ? 'Editar Minha Turma' : 'Criar tema da turma'}</Botao>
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
      {partida.modo === 'caos' && <p className="nota">Modo Caos: a turma segue a regra que aparece embaixo da palavra.</p>}
      <p className="nota">Tempo: {partida.modo === 'caos' && (partida.duracao ?? 0) >= 120 ? `${partida.duracao! / 60} minutos` : `${partida.duracao ?? DURACOES[0]} segundos`}</p>
    </Tela>
  )
}

export function ResultadoTela({ partida, aoCorrigir, aoConfirmar }: { partida: Partida; aoCorrigir: (r: Registro[]) => void; aoConfirmar: () => void }) {
  const registros = partida.pendente ?? []
  const rodada = contar(registros)
  const nomes = { acerto: 'Acertou', pulo: 'Pulou', tempo: 'Tempo acabou' }
  return (
    <Tela titulo={daVez(partida).nome} rodape={<Botao onClick={() => aoConfirmar()}>Confirmar</Botao>}>
      <div className="total"><strong>{rodada.acertos}</strong><span>{rodada.acertos === 1 ? 'acerto' : 'acertos'} de {rodada.total} {palavras(rodada.total)}</span></div>
      {registros.length > 0 ? <p className="nota">Algo errado? Toque na palavra para corrigir.</p> : <p className="nota">Nenhuma carta nesta rodada.</p>}
      <ul className="cartas">
        {registros.map((c, i) => (
          <li key={i}>
            <button type="button" className={`c-${c.resultado}`} onClick={() => aoCorrigir(corrigir(registros, i))}>
              <Icone nome={c.resultado} />
              <span className="c-palavra">{c.palavra}<small>{nomes[c.resultado]}{c.regra && `, ${regraPorId(c.regra)?.nome ?? ''}`}</small></span>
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
  const premios = fim ? premiar(partida) : []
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
            <span className="quem">{l.participante.nome}<small>{l.total ? `acertou ${l.acertos} de ${l.total} ${palavras(l.total)}` : 'ainda não adivinhou'}{l.pontos > l.acertos && ` e ganhou +${l.pontos - l.acertos}`}</small></span>
            <b>{l.pontos}</b>
          </li>
        ))}
      </ol>
      {premios.length > 0 && (
        <section className="premios">
          <h2 className="rotulo">Prêmios da noite</h2>
          <ul>{premios.map((x) => <li key={x.titulo}><b>{x.titulo}</b><strong>{x.quem.join(' e ')}</strong><span>{x.motivo}</span></li>)}</ul>
        </section>
      )}
    </Tela>
  )
}
