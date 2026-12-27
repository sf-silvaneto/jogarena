import { useEffect, useRef, useState } from 'react';

// Muda quando os vídeos são gravados de novo: o navegador guarda /img/ por um dia.
const VERSAO = 2;
/** Quem escolheu "Menos movimento" no site, ou poupar internet, fica com a foto. */
const semTrailer = () => document.documentElement.dataset.calmo !== undefined || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** Um trecho de partida por cima da foto, na tira e no álbum. Só baixa se o mouse parar ali: quem passa direto não gasta nada. */
export function useTrailer(id: string) {
  const [trailer, setTrailer] = useState(false), [rodando, setRodando] = useState(false), espera = useRef(0);
  // Com as animações do aparelho desligadas, a pessoa precisa parar por mais tempo: assim o vídeo nunca começa sem querer.
  const mostrar = () => { clearTimeout(espera.current); if (!semTrailer()) espera.current = window.setTimeout(() => setTrailer(true), matchMedia('(prefers-reduced-motion:reduce)').matches ? 600 : 220); };
  const parar = () => { clearTimeout(espera.current); setTrailer(false); setRodando(false); };
  useEffect(() => () => clearTimeout(espera.current), []);
  const video = trailer && <video className={rodando ? 'trailer rodando' : 'trailer'} src={`/img/${id}-trailer.mp4?v=${VERSAO}`} muted loop autoPlay playsInline disablePictureInPicture aria-hidden="true" tabIndex={-1} onPlaying={() => setRodando(true)} onError={parar} />;
  return { video, mostrar, parar };
}
