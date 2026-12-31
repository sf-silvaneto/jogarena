// A little two-color woodcut printed in the station logbook.
export function bayPrint(){
 const posts=[55,192].map((x,i)=>{
  const y=i?72:23,w=i?10:18;
  return '<g transform="translate('+x+' '+y+') scale('+w/18+')"><path fill="#b94f35" fill-rule="evenodd" d="M0 100V0H4V5H14V0H18V100H14V84H4V100ZM4 11V32H14V11ZM4 37V56H14V37ZM4 61V79H14V61Z"/><path stroke="#efb879" stroke-width="1.5" d="M2 3V90M16 3V90"/></g>';
 }).join('');
 return '<svg class="cloud" aria-hidden="true" viewBox="0 0 200 58"><path fill="#fffefaaf" d="M0 42Q5 30 22 32Q33 11 54 21Q78 14 85 30Q105 28 109 42Z M132 23Q139 14 146 17Q153 4 169 13Q188 9 192 23Z"/></svg>'+
  '<svg aria-hidden="true" viewBox="0 0 300 144" class="bayPrint">'+
  '<circle cx="118" cy="64" r="33" fill="#f5b44b"/>'+
  '<path fill="#f8db96" d="M0 87Q47 46 91 91Q142 132 204 87L300 76V122H0"/>'+
  '<path fill="#8a9e8e" d="M93 119V104H121V97H144V103H154V78H163V101H172V92H198V99H212V69H221V103H226L232 61L239 103V84H250V70Q258 56 266 70V93H273V86H293V120Z"/>'+
  '<path d="M0 91Q44 61 55 29Q120 132 193 77Q234 101 300 102M5 100Q50 65 71 29Q124 126 202 77Q221 91 300 99" stroke="#b55737" stroke-width="2.4" fill="none"/>'+
  '<path fill="#327b75" d="M0 112L300 108V144H0Z"/>'+
  '<path stroke="#eac57e" stroke-width="2" d="M15 121H45M38 128H74M98 135H122M84 119H178M208 127H264M187 119H240M105 124H133M267 137H282"/>'+
  '<path stroke="#b05132" d="M84 66V98M100 75V99M116 85V100M132 91V101M148 94V102M164 93V103M180 86V104M220 88V103M240 94V105M260 98V105"/>'+
  '<path fill="#a6442d" d="M0 91L300 104V108L0 100Z"/>'+posts+
  '<path stroke="#477861" d="M179 34Q187 34 191 42Q196 35 204 36M212 24Q217 24 219 29Q221 25 226 25" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
}
