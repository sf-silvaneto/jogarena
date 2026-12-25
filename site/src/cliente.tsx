// Roda no navegador e dá vida ao HTML que já veio pronto do servidor.
import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { LimiteDeErro } from './LimiteDeErro';
import { paginas } from './paginas';
import './site.css';

const raiz = document.getElementById('raiz');
const pagina = paginas[raiz?.dataset.pagina ?? ''];
if (raiz && pagina) {
  hydrateRoot(raiz, <StrictMode><LimiteDeErro><pagina.Componente /></LimiteDeErro></StrictMode>);
  window.dispatchEvent(new Event('jogarena-abriu')); // public/aviso.js para de esperar
}
