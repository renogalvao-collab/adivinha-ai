import { BONUS, MINIMO_IMPOSTOR } from '../logica/impostor'
import type { Ajustes } from '../aparelho/guardar'
import type { Modo } from '../logica/partida'

export type Guiado = Modo | 'turma'
export interface Guia {
  nome: string
  icone: string
  /** Uma frase: a ideia do modo. */
  ideia: string
  exemplo: { palavra: string; regra?: string; falas: { quem: string; fala: string }[]; fim: string }
  passos: { titulo: string; texto: string }[]
  vence: string
}
export const ORDEM_GUIAS: Guiado[] = ['classico', 'caos', 'bomba', 'impostor', 'turma']

export function guiaDe(modo: Guiado, ajustes: Ajustes): Guia {
  const responder = ajustes.controle === 'inclinar'
    ? 'Incline para cima se acertou. Para baixo, pula a palavra.'
    : 'Toque no lado direito da tela se acertou. No esquerdo, pula a palavra.'
  switch (modo) {
    case 'classico':
      return {
        nome: 'Clássico', icone: 'celular', ideia: 'Acerte o máximo de palavras antes de o tempo acabar.',
        exemplo: { palavra: 'Girafa', falas: [{ quem: 'Turma', fala: 'É um bicho de pescoço bem comprido!' }, { quem: 'Você', fala: 'Girafa!' }], fim: 'Acertou. Já aparece outra palavra.' },
        passos: [
          { titulo: 'Celular na testa', texto: 'A tela fica virada para a turma. Só você não vê a palavra.' },
          { titulo: 'Ouça as dicas', texto: 'A turma pode falar tudo, menos a palavra.' },
          { titulo: 'Responda', texto: responder },
          { titulo: 'Passe a vez', texto: `O tempo é de ${ajustes.duracao} segundos. No fim, confiram as palavras e passem o celular.` },
        ],
        vence: 'Quem acertar mais palavras. Cada uma vale 1 ponto.',
      }
    case 'caos':
      return {
        nome: 'Caos', icone: 'caos', ideia: 'É o Clássico, mas a turma tem que dar a dica do jeito que a regra mandar.',
        exemplo: { palavra: 'Girafa', regra: 'cantando', falas: [{ quem: 'Turma, cantando', fala: 'Que pescoço comprido ela teeem!' }, { quem: 'Você', fala: 'Girafa!' }], fim: 'Na próxima palavra, a regra pode mudar.' },
        passos: [
          { titulo: 'Escolham as regras', texto: 'São 8, como mímica, sons e vilão de novela. Liguem as que quiserem.' },
          { titulo: 'Celular na testa', texto: 'A turma vê a palavra e, embaixo dela, a regra. Você não vê nenhuma das duas.' },
          { titulo: 'Sigam a regra', texto: 'Dica fora da regra não vale. Se aparecer Livre, vale falar tudo, menos a palavra.' },
          { titulo: 'Responda', texto: `${responder} O tempo é de ${ajustes.duracaoCaos / 60} minutos.` },
        ],
        vence: 'Quem acertar mais palavras. Cada uma vale 1 ponto, em qualquer regra.',
      }
    case 'bomba':
      return {
        nome: 'Bomba', icone: 'bomba', ideia: 'Acerte logo e passe o celular antes que ele exploda na sua mão.',
        exemplo: { palavra: 'Girafa', falas: [{ quem: 'Turma', fala: 'Bicho de pescoço comprido! Rápido!' }, { quem: 'Ana', fala: 'Girafa! Toma, Beto!' }], fim: 'Agora a bomba está com o Beto.' },
        passos: [
          { titulo: 'Sentem em roda', texto: 'Escrevam os nomes na ordem da roda. A bomba passa nessa ordem.' },
          { titulo: 'Acerte a palavra', texto: `A turma dá as dicas. ${responder}` },
          { titulo: 'Passe a bomba', texto: 'O tempo para na troca. Quem recebe toca em "Peguei!" e põe o celular na testa.' },
          { titulo: 'Bum!', texto: 'O tempo é secreto. Quem estiver com a bomba na explosão perde uma vida.' },
        ],
        vence: 'Quem sobrar com vida.',
      }
    case 'impostor':
      return {
        nome: 'Impostor', icone: 'mascara', ideia: `Alguém da turma mente nas dicas. Descubra quem é. Para ${MINIMO_IMPOSTOR} pessoas ou mais.`,
        exemplo: { palavra: 'Pinguim', falas: [{ quem: 'Beto', fala: 'Vive no gelo.' }, { quem: 'Duda', fala: 'Anda engraçado.' }, { quem: 'Caio', fala: 'Voa muito alto!' }], fim: 'Pinguim não voa. O impostor é o Caio!' },
        passos: [
          { titulo: 'Papéis secretos', texto: 'O celular passa por quem dá as dicas. Cada um vê, escondido, se é ajudante ou impostor.' },
          { titulo: 'Celular na testa', texto: `Os ajudantes dão dicas certas. O impostor engana. ${responder}` },
          { titulo: 'Quem mentiu?', texto: `Depois de ${ajustes.tempoImpostor} segundos, quem adivinhou aponta o impostor.` },
        ],
        vence: `Quem somar mais pontos. Palavra certa vale 1. Descobrir o impostor vale ${BONUS}. Se ele escapar, os ${BONUS} são dele.`,
      }
    case 'turma':
      return {
        nome: 'Minha Turma', icone: 'turma', ideia: 'Joguem com palavras criadas por vocês: amigos, bordões e piadas internas.',
        exemplo: { palavra: 'Tio Zé', falas: [{ quem: 'Turma', fala: 'Ele sempre queima o churrasco!' }, { quem: 'Você', fala: 'Tio Zé!' }], fim: 'Só a turma de vocês entende.' },
        passos: [
          { titulo: 'Criem um tema', texto: 'Deem um nome, como Família, e escrevam as palavras separadas por vírgula.' },
          { titulo: 'Toquem em Jogar', texto: 'O botão fica no próprio tema.' },
          { titulo: 'Escolham o modo', texto: 'As palavras de vocês funcionam no Clássico, no Caos, na Bomba e no Impostor.' },
          { titulo: 'Mandem para os amigos', texto: 'O botão Enviar compartilha o tema por mensagem.' },
        ],
        vence: 'Depende do modo escolhido.',
      }
  }
}
