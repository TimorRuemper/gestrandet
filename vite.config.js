import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// base './' damit der Build auch unter einem Unterpfad läuft (GitHub Pages: /<repo>/).
// Modus "https" (npm run dev:https): selbstsigniertes Zertifikat, damit das iPhone im WLAN WebGPU bekommt
// (WebGPU gibt es nur in sicheren Kontexten; über http://192.168.x.x fällt das Spiel auf WebGL 2 zurück).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'https' ? [basicSsl()] : [],
  server: { port: 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 }
}));
