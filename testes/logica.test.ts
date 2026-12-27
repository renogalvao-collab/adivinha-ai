import { describe, expect, it } from 'vitest'
import { TEMAS, DIFICULDADES, type Tema } from '../src/dados/temas'
import { corrigir, pontuar, type Registro, type Resultado } from '../src/logica/pontuacao'
import { montarBaralho, sortear, type Usadas } from '../src/logica/sorteio'
import { DetectorInclinacao, estaNaTesta, lerOrientacao } from '../src/logica/inclinacao'
import { acabou, classificacao, confirmarRodada, daVez, type Partida } from '../src/logica/partida'

const jogo = (s: string, base = 1): Registro[] =>
  [...s].map((c, i) => ({ palavra: `p${i}`, pontosBase: base, resultado: ({ A: 'acerto', P: 'pulo', T: 'tempo' } as Record<string, Resultado>)[c] }))

describe('pontuação e combo', () => {
  it('o combo começa no terceiro acerto e continua', () => {
    expect(pontuar(jogo('AA')).total).toBe(2)
    expect(pontuar(jogo('AAAA')).cartas.map((c) => c.pontos)).toEqual([1, 1, 2, 2])
  })
  it('pular zera o combo e não tira pontos', () => {
    expect(pontuar(jogo('AAAPAAA')).cartas.map((c) => c.pontos)).toEqual([1, 1, 2, 0, 1, 1, 2])
  })
  it('dobra também cartas que valem mais', () => expect(pontuar(jogo('AAA', 3)).total).toBe(12))
  it('corrigir recalcula o combo inteiro', () => {
    const r = corrigir(jogo('AAAA'), 1)
    expect(pontuar(r).cartas.map((c) => c.pontos)).toEqual([1, 0, 1, 1])
    expect(pontuar(corrigir(r, 1)).total).toBe(6)
  })
  it('a palavra que sobrou na tela pode virar acerto e voltar', () => {
    const r: Registro[] = [{ palavra: 'x', resultado: 'tempo', pontosBase: 1, naTela: true }]
    expect(corrigir(r, 0)[0].resultado).toBe('acerto')
    expect(corrigir(corrigir(r, 0), 0)[0].resultado).toBe('tempo')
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
  it.each(TEMAS)('$nome tem 60 palavras sem repetição', (t) => {
    const todas = DIFICULDADES.flatMap((d) => t.palavras[d.id])
    expect(todas).toHaveLength(60)
    expect(new Set(todas.map((p) => p.toLowerCase())).size).toBe(60)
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
  it('baixo é acerto, cima é pulo', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [-60, 300], [0, 300], [60, 300]])).toEqual(['acerto', 'pulo'])
  })
  it('ficar inclinado conta uma vez só', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [-60, 3000]])).toEqual(['acerto'])
  })
  it('exige voltar ao neutro: passar do ponto ou voltar pela metade não conta', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [-60, 300], [-30, 300], [-60, 300]])).toEqual(['acerto'])
    expect(simular(new DetectorInclinacao(), [[0, 300], [-60, 300], [0, 40], [60, 300]])).toEqual(['acerto'])
  })
  it('ignora trancos rápidos e começar já inclinado', () => {
    expect(simular(new DetectorInclinacao(), [[0, 300], [-60, 32], [0, 300]])).toEqual([])
    expect(simular(new DetectorInclinacao(), [[-60, 500]])).toEqual([])
  })
  it('usa a calibração de quem segura torto', () => {
    const d = new DetectorInclinacao()
    d.calibrar([14, 15, 15, 16, 80])
    expect(simular(d, [[15, 300], [45, 300], [55, 300]])).toEqual(['pulo'])
  })
})

describe('partida', () => {
  const p: Partida = { tipo: 'individual', participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }], temas: [], dificuldades: [], rodadas: 1, vez: 0, placar: {}, pendente: null }
  it('alterna a vez, soma e termina', () => {
    const p1 = confirmarRodada(p, 5)
    expect(daVez(p1).id).toBe('b')
    const p2 = confirmarRodada(p1, 5)
    expect(acabou(p1)).toBe(false)
    expect(acabou(p2)).toBe(true)
    expect(classificacao(p2).map((c) => c.posicao)).toEqual([1, 1])
  })
})
