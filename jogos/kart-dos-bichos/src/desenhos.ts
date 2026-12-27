// Os objetos da corrida, em desenho simples: aparecem no painel, no botao de usar e na pagina do jogo.
const svg = (dentro: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${dentro}</svg>`, T = 'stroke="#0d0a14" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const copo = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M27 14l5-11" fill="none" stroke="#e5383b" stroke-width="4" stroke-linecap="round"/><path d="M11 14h26l-4 30H15z" fill="#f6f3e6" ${T}/><path d="M13 20h22l-2.6 20H15.600z" fill="#b7d64a"/></g>`;
const pingo = (x: number, y: number) => `<path d="M${x} ${y}l-3 8" stroke="#7cc8ff" stroke-width="4" stroke-linecap="round"/>`;
export const DESENHOS: Record<string, string> = {
  cana: svg(copo(0, 0, 1)),
  cana3: svg(copo(-3, 12, .7) + copo(17, 12, .7) + copo(6, 1, .78)),
  jaca: svg(`<path d="M24 9V4" stroke="#6b4a1e" stroke-width="5" stroke-linecap="round"/><ellipse cx="24" cy="26" rx="15" ry="18" fill="#a9bb3f" ${T}/><g fill="#dbe27c"><circle cx="18" cy="17" r="2.3"/><circle cx="27" cy="15" r="2.3"/><circle cx="32" cy="22" r="2.3"/><circle cx="22" cy="24" r="2.3"/><circle cx="15" cy="27" r="2.3"/><circle cx="29" cy="30" r="2.3"/><circle cx="20" cy="33" r="2.3"/><circle cx="26" cy="38" r="2.3"/></g>`),
  coco: svg(`<circle cx="24" cy="25" r="17" fill="#8a5a34" ${T}/><path d="M11 17c8 5 18 5 26 0M8 27c10 6 22 6 32 0" fill="none" stroke="#5e3a1e" stroke-width="2.4"/><g fill="#2e1c0e"><circle cx="19" cy="17" r="2.6"/><circle cx="28" cy="16" r="2.6"/><circle cx="24" cy="23" r="2.6"/></g>`),
  piao: svg(`<path d="M24 3v8" stroke="#f6e3b8" stroke-width="6" stroke-linecap="round"/><path d="M8 18c0-10 32-10 32 0 0 9-10 16-16 26C18 34 8 27 8 18z" fill="#2a7de1" ${T}/><path d="M9 20c8 5 22 5 30 0-1 4-3.5 7-6 10H15c-3-3-5-6-6-10z" fill="#ffc933"/><path d="M15 30h18c-3 4-6 8-9 13-3-5-6-9-9-13z" fill="#e5383b"/>`),
  confete: svg(`<path d="M6 43l9-25 16 16z" fill="#ffc933" ${T}/><path d="M11 30l8 8M14 22l13 13" stroke="#e5383b" stroke-width="3"/><g><circle cx="28" cy="10" r="3" fill="#3ddc84"/><circle cx="41" cy="22" r="3" fill="#ff5fa2"/><circle cx="37" cy="7" r="2.6" fill="#fff"/><path d="M24 17c3-3 1-7 5-9M32 24c4 0 6-4 11-2" fill="none" stroke="#5bb8ff" stroke-width="3" stroke-linecap="round"/><path d="M40 33l3 5" stroke="#ff9d2e" stroke-width="4" stroke-linecap="round"/></g>`),
  chuva: svg(`<path d="M13 28a8 8 0 010-16 12 12 0 0122-2 9 9 0 011 18z" fill="#e8eef6" ${T}/>${pingo(15, 33)}${pingo(25, 33)}${pingo(35, 33)}`),
};
