import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { iniciarAtualizacao } from './core/atualizacao';
import { iniciarHistorico } from './core/rotas';
import { App } from './shell/App';
import './shell/estilo.css';

iniciarHistorico();
iniciarAtualizacao();

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
