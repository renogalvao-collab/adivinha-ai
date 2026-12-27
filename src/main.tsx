import { createRoot } from 'react-dom/client'
import '@fontsource/bungee/latin-400.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-900.css'
import './estilo.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)
