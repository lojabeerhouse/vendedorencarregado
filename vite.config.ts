import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const isProd = mode === 'production';

  return {
  plugins: [react(), tailwindcss()],
  base: '/vendedorencarregado/',
      
  // Aqui criamos a "ponte" para o seu código atual
  define: {
    'process.env.API_KEY': JSON.stringify(env.API_KEY || process.env.API_KEY)
  },

  build: {
    outDir: 'dist',
  },
});
