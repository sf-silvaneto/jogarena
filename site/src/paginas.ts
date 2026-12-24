import type { ComponentType } from 'react';
import { Brasa } from './paginas/Brasa';
import { Inicio } from './paginas/Inicio';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Sobre } from './paginas/Sobre';

export interface Pagina {
  Componente: ComponentType;
  /** Caminho do arquivo gerado dentro de public/. */
  arquivo: string;
  /** Endereço oficial. Sem ele, a página fica fora dos buscadores e do sitemap. */
  endereco?: string;
  titulo: string;
  descricao: string;
  /** Imagem do link compartilhado, em 1200x630. */
  capa?: string;
  capaTexto?: string;
}

const capaDoSite = { capa: 'img/capa-jogarena.jpg', capaTexto: 'Jogarena: um cachorro caramelo atrás de um álbum de figurinhas de jogos' };

export const paginas: Record<string, Pagina> = {
  inicio: {
    Componente: Inicio, arquivo: 'index.html', endereco: '/', ...capaDoSite,
    titulo: 'Jogarena: jogos grátis no navegador',
    descricao: 'Jogos grátis em português, direto no navegador, sem baixar nada. Comece por Brasa, defesa de torre em 3D.',
  },
  brasa: {
    Componente: Brasa, arquivo: 'jogos/brasa/index.html', endereco: '/jogos/brasa/', capa: 'img/capa-brasa-link.jpg', capaTexto: 'Cena do jogo Brasa: torres acesas ao longo de uma estrada de pedra, à noite',
    titulo: 'Brasa: como jogar | Jogarena',
    descricao: 'Comandos, torres e terras de Brasa, jogo grátis de defesa de torre em 3D no navegador.',
  },
  sobre: {
    Componente: Sobre, arquivo: 'sobre/index.html', endereco: '/sobre/', ...capaDoSite,
    titulo: 'Sobre, contato e privacidade | Jogarena',
    descricao: 'O que é a Jogarena, como falar com a gente, o que fica guardado no seu aparelho e quem criou os jogos.',
  },
  erro: {
    Componente: NaoEncontrada, arquivo: '404.html',
    titulo: 'Página não encontrada | Jogarena',
    descricao: 'Esta página não existe.',
  },
};
