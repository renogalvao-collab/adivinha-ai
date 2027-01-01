import { acusar, quemDaDicas, sortearImpostor } from '../src/logica/impostor'
import { acabouBomba, confirmarExplosao, intervaloTique, minutosPrevistos, pavioPara, vidasPara, novaBomba, ordemFinal, proximo, sortearPavio } from '../src/logica/bomba'
import { describe, expect, it } from 'vitest'
import { TEMAS, DIFICULDADES, type Tema } from '../src/dados/temas'
import { contar, corrigir, type Registro, type Resultado } from '../src/logica/contagem'
import { montarBaralho, sortear, type Usadas } from '../src/logica/sorteio'
import { DetectorInclinacao, estaNaTesta, lerOrientacao } from '../src/logica/inclinacao'
import { REGRAS } from '../src/dados/regras'
import { sortearRegra } from '../src/logica/regras'
import { premiar } from '../src/logica/premios'
import { comoTema, deTexto, juntarPalavras, nomeLivre, paraTexto } from '../src/logica/turma'
import { acabou, classificacao, confirmarRodada, daVez, type Partida } from '../src/logica/partida'

const jogo = (s: string): Registro[] =>
  [...s].map((c, i) => ({ palavra: `p${i}`, resultado: ({ A: 'acerto', P: 'pulo', T: 'tempo' } as Record<string, Resultado>)[c], naTela: c === 'T' }))

describe('contagem', () => {
  it('conta acertos e todas as palavras que apareceram', () => expect(contar(jogo('AAAPAT'))).toEqual({ acertos: 4, total: 6 }))
  it('acertos seguidos não valem mais', () => expect(contar(jogo('AAAAA')).acertos).toBe(5))
  it('rodada vazia', () => expect(contar([])).toEqual({ acertos: 0, total: 0 }))
  it('corrigir muda os acertos e mantém o total', () => {
    const r = corrigir(jogo('AAP'), 2)
    expect(contar(r)).toEqual({ acertos: 3, total: 3 })
    expect(corrigir(r, 2)[2].resultado).toBe('pulo')
  })
  it('a palavra que sobrou na tela pode virar acerto e voltar', () => {
    const r = corrigir(jogo('T'), 0)
    expect(r[0].resultado).toBe('acerto')
    expect(corrigir(r, 0)[0].resultado).toBe('tempo')
  })
})

describe('sorteio', () => {
  const tema = (id: string, ps: string[]): Tema => ({ id, nome: id, ordem: 1, cor: '', palavras: { facil: ps, media: [], dificil: [] } })
  it('não repete até acabar, mesmo misturando temas', () => {
    const b = montarBaralho(TEMAS, ['facil', 'media', 'dificil'])
    const unicas = new Set(b.map((c) => c.palavra.toLowerCase())).size
    let u: Usadas = {}
    const saiu = new Set<string>()
    for (let i = 0; i < unicas; i++) {
      const s = sortear(b, u)
      u = s.usadas
      saiu.add(s.carta.palavra.toLowerCase())
    }
    expect(saiu.size).toBe(unicas)
  })
  it('recomeça depois do fim sem repetir a última em seguida', () => {
    const b = montarBaralho([tema('t', ['a', 'b', 'c'])], ['facil'])
    for (let n = 0; n < 50; n++) {
      let u: Usadas = {}
      const o: string[] = []
      for (let i = 0; i < 6; i++) { const s = sortear(b, u); u = s.usadas; o.push(s.carta.palavra) }
      expect(new Set(o.slice(0, 3)).size).toBe(3)
      expect(new Set(o.slice(3)).size).toBe(3)
      expect(o[3]).not.toBe(o[2])
    }
  })
  it('palavra igual em dois temas sai uma vez só', () => {
    const b = montarBaralho([tema('t', ['Pato']), tema('u', ['pato', 'x'])], ['facil'])
    const s1 = sortear(b, {}, () => 0)
    expect(sortear(b, s1.usadas).carta.palavra).toBe('x')
  })
  it('acabar um tema não apaga o histórico de outro', () => {
    const b = montarBaralho([tema('t', ['a'])], ['facil'])
    expect(sortear(b, { t: ['a'], z: ['k'] }).usadas.z).toEqual(['k'])
  })
})

describe('temas', () => {
  it.each(TEMAS)('$nome tem 100 palavras sem repetição', (t) => {
    const todas = DIFICULDADES.flatMap((d) => t.palavras[d.id])
    expect(todas).toHaveLength(100)
    expect(new Set(todas.map((p) => p.toLowerCase())).size).toBe(100)
  })
})

describe('inclinação', () => {
  it('lê igual nos dois sentidos de rotação', () => {
    for (const g of [-90, 90]) {
      expect(lerOrientacao(0, g).angulo).toBeCloseTo(0)
      expect(estaNaTesta(lerOrientacao(0, g))).toBe(true)
    }
    expect(lerOrientacao(0, -90).ladoX).toBeCloseTo(1)
    expect(lerOrientacao(0, 90).ladoX).toBeCloseTo(-1)
    // tela para o teto, dos dois lados
    expect(lerOrientacao(0, 40).angulo).toBeCloseTo(50)
    expect(lerOrientacao(0, -40).angulo).toBeCloseTo(50)
    // tela para o chão: o navegador vira beta para 180
    expect(lerOrientacao(180, 40).angulo).toBeCloseTo(-50)
    expect(lerOrientacao(-180, -40).angulo).toBeCloseTo(-50)
  })
  it('celular em pé ou deitado na mesa não conta como testa', () => {
    expect(estaNaTesta(lerOrientacao(90, 0))).toBe(false)
    expect(estaNaTesta(lerOrientacao(0, 0))).toBe(false)
  })

  /** Alimenta o detector a 60 leituras por segundo. */
  const simular = (d: DetectorInclinacao, trechos: [angulo: number, ms: number][]) => {
    const eventos: string[] = []
    let t = 0
    for (const [a, ms] of trechos) for (const fim = t + ms; t < fim; t += 16) { const m = d.amostra(a, t); if (m) eventos.push(m) }
    return eventos
  }
  it('cima é acerto, baixo é pulo', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [60, 300], [0, 300], [-60, 300]])).toEqual(['acerto', 'pulo'])
  })
  it('ficar inclinado conta uma vez só', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [60, 3000]])).toEqual(['acerto'])
  })
  it('exige voltar ao neutro: passar do ponto ou voltar pela metade não conta', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [60, 300], [30, 300], [60, 300]])).toEqual(['acerto'])
    expect(simular(new DetectorInclinacao(), [[0, 300], [60, 300], [0, 40], [-60, 300]])).toEqual(['acerto'])
  })
  it('ignora trancos rápidos e começar já inclinado', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [60, 32], [0, 300]])).toEqual([])
    expect(simular(new DetectorInclinacao(), [[60, 500]])).toEqual([])
  })
  it('usa a calibração de quem segura torto', () => {
    const d = new DetectorInclinacao()
    d.calibrar([14, 15, 15, 16, 80])
    expect(simular(d, [[15, 300], [45, 300], [55, 300]])).toEqual(['acerto'])
  })
})

describe('partida', () => {
  const p: Partida = { tipo: 'individual', participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }], temas: [], dificuldades: [], rodadas: 1, vez: 0, placar: {}, pendente: null }
  it('alterna a vez, soma e termina', () => {
    const p1 = confirmarRodada(p, jogo('AAAAAPPPT'))
    expect(daVez(p1).id).toBe('b')
    const p2 = confirmarRodada(p1, jogo('AAAAAP'))
    expect(acabou(p1)).toBe(false)
    expect(acabou(p2)).toBe(true)
    expect(classificacao(p2).map((c) => c.posicao)).toEqual([1, 1])
  })
  it('vence quem acerta mais, mesmo vendo mais palavras, e soma as rodadas', () => {
    let q: Partida = { ...p, rodadas: 2 }
    for (const s of ['AAAPPPPPPPPT', 'AAAAT', 'AAAAPT', 'A']) q = confirmarRodada(q, jogo(s))
    expect(classificacao(q).map((c) => [c.participante.id, c.acertos, c.total])).toEqual([['a', 7, 18], ['b', 5, 6]])
  })
})

describe('modo Caos', () => {
  const sortear = (n: number) => { const o: string[] = []; for (let i = 0; i < n; i++) o.push(sortearRegra(REGRAS, o[i - 1]).id); return o }
  it('são 8 regras, com chances somando 100', () => {
    expect(REGRAS).toHaveLength(8)
    expect(REGRAS.reduce((s, r) => s + r.chance, 0)).toBe(100)
    expect(new Set(REGRAS.map((r) => r.cor + r.icone)).size).toBe(8)
  })
  it('cerca de 40% das cartas são Livres e todas as regras aparecem', () => {
    const o = sortear(20000)
    const parte = (id: string) => o.filter((x) => x === id).length / o.length
    expect(parte('livre')).toBeGreaterThan(0.38)
    expect(parte('livre')).toBeLessThan(0.42)
    for (const r of REGRAS.slice(1)) expect(parte(r.id)).toBeGreaterThan(0.06)
  })
  it('regra maluca não sai duas vezes seguidas', () => {
    expect(sortear(5000).some((x, i, o) => x !== 'livre' && x === o[i - 1])).toBe(false)
  })
})

describe('regras escolhidas pela turma', () => {
  const de = (...ids: string[]) => REGRAS.filter((r) => ids.includes(r.id))
  const tirar = (n: number, regras: typeof REGRAS) => { const o: string[] = []; for (let i = 0; i < n; i++) o.push(sortearRegra(regras, o[i - 1]).id); return o }
  it('só saem as escolhidas', () => {
    expect([...new Set(tirar(500, de('mimica', 'cantando')))].sort()).toEqual(['cantando', 'mimica'])
  })
  it('uma regra só, maluca ou Livre, funciona', () => {
    expect(new Set(tirar(50, de('sons')))).toEqual(new Set(['sons']))
    expect(new Set(tirar(50, de('livre')))).toEqual(new Set(['livre']))
  })
  it('a Livre continua em 40% mesmo com poucas regras', () => {
    const livres = tirar(20000, de('livre', 'vilao')).filter((x) => x === 'livre').length / 20000
    expect(livres).toBeGreaterThan(0.38)
    expect(livres).toBeLessThan(0.42)
  })
})

describe('prêmios', () => {
  const p: Partida = { tipo: 'individual', participantes: [{ id: 'a', nome: 'Ana' }, { id: 'b', nome: 'Beto' }], temas: [], dificuldades: [], rodadas: 1, vez: 0, placar: {}, pendente: null }
  const titulos = (x: Partida) => Object.fromEntries(premiar(x).map((y) => [y.titulo, y.quem.join()]))
  it('premia quem mereceu', () => {
    const caos = jogo('AAAA').map((r) => ({ ...r, regra: 'mimica' }))
    expect(titulos(confirmarRodada(confirmarRodada(p, jogo('APPP')), caos))).toEqual({ 'Rei do Pulo': 'Ana', 'Rei do Caos': 'Beto', Foguete: 'Beto', 'Na Mosca': 'Beto' })
  })
  it('sem motivo, sem prêmio; partida antiga não quebra', () => {
    expect(premiar(p)).toEqual([])
    expect(premiar(confirmarRodada(p, []))).toEqual([])
  })
})

describe('Minha Turma', () => {
  const familia = { id: 'm1', nome: 'Família', palavras: ['Tio Zé', 'Churrasco queimado', 'Vovó no TikTok'] }
  it('separa, limpa e não repete palavras', () => {
    expect(juntarPalavras(['Ana'], ' ana,  Tio   Zé ; Bia\n\n,Tio Zé')).toEqual(['Ana', 'Tio Zé', 'Bia'])
    expect(juntarPalavras([], 'x'.repeat(80))[0]).toHaveLength(30)
  })
  it('enviar e colar devolve o mesmo tema, mesmo com texto em volta', () => {
    const m = paraTexto(familia, 'https://exemplo')
    const esperado = { nome: 'Família', palavras: familia.palavras }
    expect(deTexto(m)).toEqual(esperado)
    expect(deTexto(`[28/12 10:03] Ana: ${m.replace(/\n/g, '\r\n')}`)).toEqual(esperado)
  })
  it('lista solta serve, texto vazio não', () => {
    expect(deTexto('Bia, Caio')).toEqual({ nome: 'Tema recebido', palavras: ['Bia', 'Caio'] })
    expect(deTexto('  \n ')).toBeNull()
  })
  it('nome repetido ganha número', () => expect(nomeLivre('família', [familia])).toBe('família 2'))
  it('entra no sorteio em qualquer dificuldade e junto com outros temas', () => {
    expect(montarBaralho([comoTema(familia)], [])).toHaveLength(3)
    expect(montarBaralho([comoTema(familia)], ['dificil'])).toHaveLength(3)
    expect(montarBaralho([comoTema(familia), TEMAS[0]], ['facil'])).toHaveLength(37)
  })
})

describe('Bomba', () => {
  const nova = (vidas = 2) => novaBomba({ tipo: 'individual', participantes: ['a', 'b', 'c'].map((id) => ({ id, nome: id })), temas: ['animais'], dificuldades: ['facil'], vidas })
  const explode = (b: ReturnType<typeof nova>, quem: string, acertos = {}) => confirmarExplosao({ ...b, pendente: { quem, palavra: 'X', acertos } }, quem)
  it('tempo segue o ajuste e, no automático, o número de pessoas no jogo', () => {
    const faixa = (b: ReturnType<typeof nova>) => [sortearPavio(b, () => 0), sortearPavio(b, () => 1)]
    const com = (n: number) => novaBomba({ ...nova(), participantes: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nome: 'x' })), pavio: 'auto' })
    expect(faixa(nova())).toEqual([20000, 60000])
    expect(faixa({ ...nova(), pavio: 'longo' })).toEqual([30000, 90000])
    expect([3, 6, 10].map((n) => faixa(com(n))[1])).toEqual([40000, 60000, 90000])
    const dez = com(10)
    for (let i = 0; i < 7; i++) dez.restam[`p${i}`] = 0
    expect(faixa(dez)[1]).toBe(40000)
  })
  it('no automático a partida fica entre 3 e 25 minutos com 2 a 12 pessoas', () => {
    for (let n = 2; n <= 12; n++) {
      const m = minutosPrevistos(n, vidasPara(n), pavioPara(n))
      expect(m).toBeGreaterThanOrEqual(3)
      expect(m).toBeLessThanOrEqual(25)
    }
  })
  it('o tique acelera até o fim', () => {
    expect(intervaloTique(60, 60)).toBe(1000)
    expect(intervaloTique(0, 60)).toBe(170)
  })
  it('perde vida, sai do jogo e a bomba pula quem saiu', () => {
    let b = explode(nova(), 'b', { a: 2 })
    expect(b.restam).toEqual({ a: 2, b: 1, c: 2 })
    expect(b.portador).toBe('b')
    expect(b.pendente).toBeNull()
    b = explode(b, 'b', { a: 1 })
    expect(b.sairam).toEqual(['b'])
    expect(b.portador).toBe('c')
    expect(proximo(b, 'a')).toBe('c')
    expect(b.acertos.a).toBe(3)
    expect(acabouBomba(b)).toBe(false)
    b = explode(explode(b, 'c'), 'c')
    expect(acabouBomba(b)).toBe(true)
    expect(ordemFinal(b).map((p) => p.id)).toEqual(['a', 'c', 'b'])
  })
  it('engano não tira vida', () => {
    const b = confirmarExplosao({ ...nova(), pendente: { quem: 'c', palavra: '', acertos: {} } }, null)
    expect(b.restam).toEqual({ a: 2, b: 2, c: 2 })
    expect(b.portador).toBe('c')
  })
  it('revanche zera tudo', () => expect(novaBomba(explode(nova(), 'a')).restam).toEqual({ a: 2, b: 2, c: 2 }))
})

describe('Impostor', () => {
  const base: Partida = { modo: 'impostor', tipo: 'individual', participantes: ['a', 'b', 'c', 'd'].map((id) => ({ id, nome: id })), temas: [], dificuldades: [], rodadas: 1, vez: 1, placar: {}, pendente: null }
  const certas = [{ palavra: 'X', resultado: 'acerto' as const }, { palavra: 'Y', resultado: 'pulo' as const }]
  it('quem adivinha nunca é o impostor, e todos os outros podem ser', () => {
    expect(quemDaDicas(base).map((p) => p.id)).toEqual(['c', 'd', 'a'])
    const quem = new Set(Array.from({ length: 300 }, () => sortearImpostor(base).impostor))
    expect([...quem].sort()).toEqual(['a', 'c', 'd'])
    expect(sortearImpostor(base, () => 0.9999999).impostor).toBe('a')
  })
  it('descobriu: palavras mais 2 pontos', () => {
    const p = acusar({ ...base, impostor: 'c' }, 'c', certas)
    expect(classificacao(p)[0]).toMatchObject({ participante: { id: 'b' }, acertos: 1, total: 2, pontos: 3, posicao: 1 })
    expect(p.vez).toBe(2)
    expect(p.impostor).toBeUndefined()
  })
  it('errou: o impostor leva 2 pontos', () => {
    const p = acusar({ ...base, impostor: 'c' }, 'd', certas)
    expect(classificacao(p).map((l) => [l.participante.id, l.pontos])).toEqual([['c', 2], ['b', 1], ['a', 0], ['d', 0]])
    expect(premiar(p).find((x) => x.titulo === 'Cara de Pau')?.quem).toEqual(['c'])
  })
})
