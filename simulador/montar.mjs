// Junta o jogo já compilado (dist) em um arquivo só, com um sensor de mentira comandado pela página do simulador.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs'
const raiz = new URL('..', import.meta.url)
const ler = (p, cod) => readFileSync(new URL(p, raiz), cod)
const ativos = readdirSync(new URL('dist/assets', raiz))
let css = ler('dist/assets/' + ativos.find((a) => a.endsWith('.css')), 'utf8')
css = css.replace(/url\(([^)]*?([\w-]+\.woff2))\)/g, (_, __, f) => `url(data:font/woff2;base64,${ler('dist/assets/' + f, 'base64')})`)
css = css.replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, '')
const js = ler('dist/assets/' + ativos.find((a) => a.endsWith('.js')), 'utf8').replace(/<\/script/gi, '<\\/script')
const sensor = `
try { localStorage.length } catch { const m = new Map(); Object.defineProperty(window, 'localStorage', { value: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) } }) }
const empurrar = history.pushState.bind(history); history.pushState = (...a) => { try { empurrar(...a) } catch {} }
Element.prototype.requestFullscreen = undefined
if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => 'granted'
let pose = [80, 0]
addEventListener('message', e => { if (e.source === parent && Array.isArray(e.data?.pose)) pose = e.data.pose })
setInterval(() => { const e = new Event('deviceorientation'); e.beta = pose[0]; e.gamma = pose[1]; dispatchEvent(e) }, 16)
let ultima = ''
const avisar = () => { const p = document.querySelector('.palco'); const f = p ? p.className.replace('palco ', '').split(' ')[0] : 'menu'; const q = document.querySelector('.toques') || (f === 'palco-espera' && /pula,/.test(p.textContent)) ? ' toque' : ''; if (f + q !== ultima) { ultima = f + q; parent.postMessage({ fase: f, toque: !!q }, '*') } }
new MutationObserver(avisar).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
addEventListener('load', () => { ultima = ''; avisar() })`
mkdirSync(new URL('simulador/pronto', raiz), { recursive: true })
writeFileSync(new URL('simulador/pronto/jogo.html', raiz), `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Adivinha Aí!</title><style>${css}</style><script>{${sensor}}</script></head><body><div id="root"></div><script type="module">${js}</script></body></html>`)
copyFileSync(new URL('simulador/index.html', raiz), new URL('simulador/pronto/index.html', raiz))
