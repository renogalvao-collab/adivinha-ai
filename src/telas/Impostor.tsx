import { useEffect, useState } from 'react'
import { efeito } from '../aparelho/efeitos'
import { BONUS, quemDaDicas } from '../logica/impostor'
import { contar, palavras } from '../logica/contagem'
import { daVez, rodadaAtual, type Partida } from '../logica/partida'
import { Botao, Tela } from '../componentes/basicos'
import { IconeRegra } from '../componentes/IconeRegra'

export function ImpostorVez({ partida, aoVoltar, aoSeguir }: { partida: Partida; aoVoltar: () => void; aoSeguir: () => void }) {
  return (
    <Tela titulo={`Rodada ${rodadaAtual(partida)} de ${partida.rodadas}`} aoVoltar={aoVoltar} classe="bomba-vez" rodape={<Botao onClick={aoSeguir}>Ver papéis secretos</Botao>}>
      <div><p className="texto-grande">Quem adivinha agora</p><p className="nome-da-vez">{daVez(partida).nome}</p></div>
      {partida.vez === 0 ? (
        <ol className="passos">
          <li><b>1</b><span><strong>Papel secreto</strong>O celular passa por quem dá as dicas. Cada um vê se é ajudante ou impostor.</span></li>
          <li><b>2</b><span><strong>Celular na testa</strong>Os ajudantes dão dicas certas. O impostor mente sem dar na cara.</span></li>
          <li><b>3</b><span><strong>Quem mentiu?</strong>Quem adivinhou aponta o impostor. Descobriu: +{BONUS} pontos. Errou: o impostor ganha +{BONUS}.</span></li>
        </ol>
      ) : <p className="nota">Cada palavra vale 1 ponto. Descobrir o impostor vale +{BONUS}. Se ele escapar, ganha +{BONUS}.</p>}
      <p className="nota">{daVez(partida).nome} não pode ver os papéis. Entregue o celular para {quemDaDicas(partida)[0].nome}.</p>
    </Tela>
  )
}

/** O celular passa de mão em mão. As duas cartas são iguais de longe: mesma cor e mesmo tamanho. */
export function Papeis({ partida, aoVoltar, aoPronto }: { partida: Partida; aoVoltar: () => void; aoPronto: () => void }) {
  const [n, setN] = useState(0)
  const [aberta, setAberta] = useState(false)
  const lista = quemDaDicas(partida)
  const pessoa = lista[n]
  const quem = daVez(partida).nome

  // Ninguém deve encontrar um papel aberto ao voltar para o jogo.
  useEffect(() => {
    const ocultou = () => { if (document.hidden) setAberta(false) }
    document.addEventListener('visibilitychange', ocultou)
    return () => document.removeEventListener('visibilitychange', ocultou)
  }, [])

  if (!pessoa) {
    return (
      <Tela titulo="Tudo pronto" classe="vez" rodape={<Botao onClick={aoPronto}>Estou com o celular</Botao>}>
        <p className="texto-grande">Devolva o celular para</p>
        <p className="nome-da-vez">{quem}</p>
        <p className="nota">Alguém na turma vai mentir. Preste atenção nas dicas!</p>
      </Tela>
    )
  }
  const impostor = pessoa.id === partida.impostor
  return (
    <Tela titulo={`Papel ${n + 1} de ${lista.length}`} aoVoltar={n || aberta ? undefined : aoVoltar} classe="vez"
      rodape={aberta
        ? <Botao onClick={() => { setAberta(false); setN(n + 1) }}>Esconder</Botao>
        : <Botao onClick={() => setAberta(true)}>Ver meu papel</Botao>}>
      {aberta ? (
        <div className="papel">
          <span>{pessoa.nome}, você é</span>
          <strong>{impostor ? 'Impostor' : 'Ajudante'}</strong>
          <p>{impostor ? 'Dê dicas falsas que pareçam certas. Não deixe ninguém desconfiar!' : 'Dê dicas certas para ajudar. Mas alguém da turma vai mentir!'}</p>
        </div>
      ) : (
        <>
          <p className="texto-grande">Passe o celular para</p>
          <p className="nome-da-vez">{pessoa.nome}</p>
          <p className="nota">Só {pessoa.nome} pode olhar. Os outros viram o rosto!</p>
        </>
      )}
    </Tela>
  )
}

export function Acusar({ partida, aoVoltar, aoAcusar }: { partida: Partida; aoVoltar: () => void; aoAcusar: (id: string) => void }) {
  const [quem, setQuem] = useState('')
  const lista = quemDaDicas(partida)
  const escolhido = lista.find((p) => p.id === quem)
  return (
    <Tela titulo="Quem mentiu?" aoVoltar={aoVoltar} rodape={<Botao disabled={!escolhido} onClick={() => aoAcusar(quem)}>{escolhido ? `Acusar ${escolhido.nome}` : 'Escolha alguém'}</Botao>}>
      <p className="texto-grande">{daVez(partida).nome}, aponte o impostor. Impostor, segure o riso!</p>
      <div className="quem-perde" role="radiogroup" aria-label="Quem é o impostor?">
        {lista.map((p) => <button type="button" key={p.id} role="radio" aria-checked={quem === p.id} onClick={() => setQuem(p.id)}><span>{p.nome}</span></button>)}
      </div>
    </Tela>
  )
}

export function Revelar({ partida, aoSeguir }: { partida: Partida; aoSeguir: () => void }) {
  const [aberto, setAberto] = useState(false)
  const caso = partida.casos![partida.casos!.length - 1]
  const nome = (id: string) => partida.participantes.find((p) => p.id === id)!.nome
  const descobriu = caso.acusado === caso.impostor
  const { acertos } = contar(partida.historico![partida.historico!.length - 1].registros)
  useEffect(() => {
    efeito('contagem')
    const t = setTimeout(() => { setAberto(true); efeito(descobriu ? 'acerto' : 'fim') }, 1800)
    return () => clearTimeout(t)
  }, [descobriu])
  return (
    <Tela titulo="A verdade" classe="vez" rodape={<Botao disabled={!aberto} onClick={aoSeguir}>Ver placar</Botao>}>
      <div className="papel">
        <span>O impostor era</span>
        <IconeRegra nome="mascara" />
        <strong>{aberto ? nome(caso.impostor) : '...'}</strong>
      </div>
      {aberto && (
        <>
          <p className="texto-grande" role="status">{descobriu ? `${nome(caso.quem)} descobriu!` : `${nome(caso.quem)} acusou ${nome(caso.acusado)}, e o impostor escapou!`}</p>
          <ul className="ganhos">
            <li><b>+{acertos}</b><span>{nome(caso.quem)}<small>{acertos} {palavras(acertos)} {acertos === 1 ? 'certa' : 'certas'}</small></span></li>
            <li><b>+{BONUS}</b><span>{nome(descobriu ? caso.quem : caso.impostor)}<small>{descobriu ? 'achou o impostor' : 'enganou todo mundo'}</small></span></li>
          </ul>
        </>
      )}
    </Tela>
  )
}
