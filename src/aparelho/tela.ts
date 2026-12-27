type Orientacao = ScreenOrientation & { lock?: (o: string) => Promise<void> }

/** Android: tela cheia e horizontal travada. iPhone não permite; o Palco se adapta sozinho. */
export async function entrarNoPalco() {
  try {
    await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
  } catch { /* sem tela cheia */ }
  try {
    await (screen.orientation as Orientacao).lock?.('landscape')
  } catch { /* sem trava */ }
}
export async function sairDoPalco() {
  try {
    screen.orientation?.unlock?.()
  } catch { /* sem trava */ }
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
  } catch { /* já saiu */ }
}

/** Mantém a tela acesa. Devolve a função que libera. */
export function manterLigada(): () => void {
  let trava: WakeLockSentinel | null = null
  let ativo = true
  const pedir = async () => {
    if (!ativo || document.visibilityState !== 'visible') return
    try {
      const nova = await navigator.wakeLock?.request('screen')
      if (!ativo) void nova?.release()
      else trava = nova ?? null
    } catch { /* bateria fraca ou navegador antigo */ }
  }
  void pedir()
  document.addEventListener('visibilitychange', pedir)
  return () => {
    ativo = false
    document.removeEventListener('visibilitychange', pedir)
    void trava?.release()
  }
}
