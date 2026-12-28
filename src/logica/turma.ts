import type { Tema } from '../dados/temas'

export interface MeuTema {
  id: string
  nome: string
  palavras: string[]
}
export const MAX_PALAVRA = 30
export const MAX_PALAVRAS = 300
export const MAX_NOME = 24

const chave = (p: string) => p.toLocaleLowerCase('pt-BR')
const limpar = (p: string) => p.replace(/\s+/g, ' ').trim()

/** Aceita várias palavras de uma vez, separadas por vírgula, ponto e vírgula ou linha. */
export function juntarPalavras(atuais: string[], texto: string): string[] {
  const lista = [...atuais]
  const tem = new Set(atuais.map(chave))
  for (const bruto of texto.split(/[,;\n]+/)) {
    const p = [...limpar(bruto)].slice(0, MAX_PALAVRA).join('').trim()
    if (!p || tem.has(chave(p)) || lista.length >= MAX_PALAVRAS) continue
    tem.add(chave(p))
    lista.push(p)
  }
  return lista
}

/** Texto para mandar em um aplicativo de mensagens. */
export const paraTexto = (t: MeuTema, link: string) =>
  `Adivinha Aí! Tema: ${t.nome}\n${t.palavras.join('\n')}\n\nPara jogar com este tema, copie esta mensagem inteira e cole em Minha Turma, no jogo: ${link}`

/** Lê a mensagem recebida. Uma lista solta de palavras também serve. */
export function deTexto(texto: string): Omit<MeuTema, 'id'> | null {
  const linhas = texto.replace(/\r/g, '').split('\n')
  const i = linhas.findIndex((l) => /tema:\s*\S/i.test(l))
  let corpo = linhas
  let nome = 'Tema recebido'
  if (i >= 0) {
    nome = [...limpar(linhas[i].replace(/^.*?tema:\s*/i, ''))].slice(0, MAX_NOME).join('')
    corpo = linhas.slice(i + 1)
    const fim = corpo.findIndex((l) => /^para jogar com este tema/i.test(l.trim()))
    if (fim >= 0) corpo = corpo.slice(0, fim)
  }
  const palavras = juntarPalavras([], corpo.join('\n'))
  return palavras.length ? { nome, palavras } : null
}

/** Evita dois temas com o mesmo nome: "Família" vira "Família 2". */
export function nomeLivre(nome: string, temas: MeuTema[]): string {
  const usados = new Set(temas.map((t) => chave(t.nome)))
  if (!usados.has(chave(nome))) return nome
  let n = 2
  while (usados.has(chave(`${nome} ${n}`))) n++
  return `${nome} ${n}`
}

export const comoTema = (t: MeuTema): Tema => ({
  id: t.id, nome: t.nome.trim() || 'Sem nome', ordem: 0, cor: '#1a0b3b', semDificuldade: true,
  palavras: { facil: t.palavras, media: [], dificil: [] },
})
