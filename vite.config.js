import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuration Vite : plugin React uniquement.
// base './' permet de servir le build depuis n'importe quel sous-dossier.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173 },
});
