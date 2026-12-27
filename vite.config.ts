import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'
import { DESCRICAO, NOME_JOGO } from './src/config.ts'

export default defineConfig(({ mode }) => ({
  // Caminhos relativos: funciona no GitHub Pages, no Netlify ou em qualquer pasta.
  base: './',
  plugins: [
    react(),
    // "npm run celular" liga o HTTPS, exigido pelos sensores.
    mode === 'celular' && basicSsl(),
    { name: 'titulo', transformIndexHtml: (h: string) => h.replaceAll('%NOME%', NOME_JOGO).replaceAll('%DESCRICAO%', DESCRICAO) },
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['apple-touch-icon.png', 'icone.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
      manifest: {
        name: NOME_JOGO,
        short_name: NOME_JOGO,
        description: DESCRICAO,
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#F0264B',
        theme_color: '#F0264B',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}))
