// Roda no navegador e dá vida ao HTML que já veio pronto do servidor.
// Cada página tem o seu arquivo de entrada, feito em ferramentas/montar/construir-site.mjs: ele chama abrir() só com a própria tela.
import { StrictMode, type ComponentType } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { LimiteDeErro } from './LimiteDeErro';
import './site.css';

export function abrir(Tela: ComponentType): void {
  const raiz = document.getElementById('raiz');
  if (!raiz) return;
  hydrateRoot(raiz, <StrictMode><LimiteDeErro><Tela /></LimiteDeErro></StrictMode>);
  window.dispatchEvent(new Event('jogarena-abriu')); // public/aviso.js para de esperar
}
