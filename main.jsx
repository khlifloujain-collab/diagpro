import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import App from './App';

// Thème mémorisé (appliqué avant le rendu pour éviter un flash)
if (localStorage.getItem('diagpro:theme') === 'dark') document.documentElement.classList.add('dark');

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

// Service worker : uniquement en production (npm run build + npm run preview)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
