// Original pictograms for the operator's controls and the shift ledger.
const marks={
 jam:'<g fill="#ffce67">'+Array.from({length:8},(_,i)=>'<rect width="4.1" height="4.5" x="9.95" y=".8" rx=".7" transform="rotate('+45*i+' 12 12)"/>').join('')+'<circle cx="12" cy="12" r="9.1"/></g><circle cx="12" cy="12" r="6.8" fill="#562b20"/><path d="M9.84 8.98v6.04M14.16 8.98v6.04" stroke="#ffefbc" stroke-width="2.68"/>',
 escape:'<g transform="rotate(16 12 12)"><rect x="9.5" y=".5" width="5" height="3" rx=".9" fill="#ffe09d"/><rect x="5.4" y="2.8" width="13.2" height="20" rx="2" fill="#ffcf6a"/><path d="M5.4 8.4h13.2v12.4q0 2-2 2H7.4q-2 0-2-2Z" fill="#ffeec6"/><path d="M13.2 5.7 7.56 14.6h3.9l-1.2 5.8 6.37-9.26h-4.2Z" fill="#942c1a"/></g>',
 timer:'<circle fill="#fff2cb" cx="12" cy="12" r="10.6"/><circle cx="12" cy="12" r="8.6" fill="#23433d"/><path d="M12 3.3A8.7 8.7 0 0 1 20.7 12H12Z" fill="#ffcd45"/><path d="M12 6V12L16 15" stroke="#fff2cb" stroke-width="2.2"/>',
 star:'<path d="M12 1.5L15.3 8.1L22.5 9.3L17.3 14.6L18.5 22L12 18.5L5.5 22L6.7 14.6L1.5 9.3L8.7 8.1Z" fill="#ffd457" stroke="#fff0a4" stroke-width="1.4"/><path d="M12 18.5L6 21.5L12 12L18 21.5Z" fill="#f4a42b"/>',
 sorted:'<circle cx="12" cy="12" r="10.5" fill="#a8df9e"/><path d="M6.75 12.3L10.3 16L17.5 8" stroke="#1d4539" stroke-width="3"/>',
 book:'<g transform="rotate(-9 12 12)"><rect x="3" y="3" width="17.5" height="19" rx="3" fill="#ce7e35"/><rect x="4.4" y="16.5" width="16" height="4" rx="1.9" fill="#fff1c7"/><path d="M20.5 17H6.6Q4.4 17 3 18.7V4.6Q3 1.5 6.6 1.5H18.3Q20.5 1.5 20.5 4Z" fill="#ffbd43"/><path d="M6.8 2V16.5" stroke="#a6652b" stroke-width="1.25"/><path d="M13.4 4L14.9 7.1L18.2 7.7L15.8 10L16.4 13.35L13.4 11.8L10.45 13.35L11 10L8.7 7.75L12 7.15Z" fill="#fff8d4"/></g>',
 truck:'<path d="M1 5Q1 3 3 3H13Q15 3 15 5V16H1Z" fill="#f7c048"/><path d="M16.2 7H20L23.5 12V16H16.2Z" fill="#ffdf94"/><path d="M17.2 8.5H19.3L21.7 12H17.2Z" fill="#345247"/><path d="M1.5 16H22.2" stroke="#dd8d39" stroke-width="1.8"/><path d="M4 5.4V13.7M7.8 5.4V13.7M11.7 5.4V13.7" stroke="#ffe096" stroke-width="1.3"/><g fill="#25413a" stroke="#fff3cd" stroke-width="2.2"><circle cx="5.9" cy="17.6" r="2.8"/><circle cx="18.2" cy="17.6" r="2.8"/></g>',
 play:'<path d="M5 4Q5 1 8 2.7L21 10Q24 12 21 14L8 21.3Q5 23 5 20Z" fill="currentColor"/>',
 pause:'<g fill="currentColor"><rect x="5" y="3.2" width="5.4" height="17.6" rx="1.7"/><rect x="13.6" y="3.2" width="5.4" height="17.6" rx="1.7"/></g>',
 back:'<path d="M19.5 12H4L11 5M4 12L11 19" stroke="currentColor" stroke-width="3.2"/>',
 arrow:'<path d="M4.5 12H20L13 5M20 12L13 19" stroke="currentColor" stroke-width="3.2"/>',
 close:'<path d="M5 5L19 19M5 19L19 5" stroke="currentColor" stroke-width="3"/>',
 sound:'<path d="M2 8H6L11 3Q12.5 2 12.5 4V20Q12.5 22 11 21L6 16H2Q1 16 1 15V9Q1 8 2 8Z" fill="currentColor"/><path d="M16 8Q19.5 12 16 16M19 4.5Q26 12 19 19.5" stroke="currentColor" stroke-width="2.3"/>',
 muted:'<path d="M2 8H6L11 3Q12.5 2 12.5 4V20Q12.5 22 11 21L6 16H2Q1 16 1 15V9Q1 8 2 8Z" fill="currentColor"/><path d="M16 9L22 15M16 15L22 9" stroke="currentColor" stroke-width="2.5"/>'
};
export function mark(name){
 return '<svg class="mark '+name+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">'+marks[name]+'</svg>';
}
