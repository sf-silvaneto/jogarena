// Small side-view collection truck used only on the drive to the pier.
export function truck(){
 const color=(id,...stops)=>'<linearGradient id="'+id+'" x2=".12" y2="1">'+stops.map((v,i)=>
  '<stop offset="'+i/(stops.length-1)+'" stop-color="#'+v+'"/>').join('')+'</linearGradient>';
 return '<svg viewBox="0 0 182 104" class="arrivalTruck" aria-hidden="true">'+
 '<defs>'+color('side','407658','255744','1b423b')+color('cab','fff395','ffc347','e58b26','b15119')+
 color('metal','f4d79e','897965','3a3837')+color('rubber','494645','201c29','242528')+
 color('glass','91d9e3','7fb5cd','42768b')+color('scoop','86a966','2d6350','0f3636')+'</defs>'+
 '<ellipse cx="91" cy="96" rx="86" ry="5" opacity=".31"/>'+
 '<path d="M4 63H147L169 68H177V83H7Z" fill="#273a37"/>'+
 '<path d="M12 69L4 51V14Q4 3 15 3H108V69Z" fill="url(#side)"/>'+
 '<path d="M1 5H111V14H1Z" fill="url(#scoop)"/>'+
 '<path d="M4 5H108" stroke="#bbcb8f" stroke-width="2"/>'+
 '<path d="M5 15H108V18H5Z" opacity=".22"/>'+
 [11,21,89,99].map(x=>'<rect x="'+x+'" y="17" width="6" height="46" rx="1" fill="#173531" opacity=".62"/>'+
  '<rect x="'+(x-1)+'" y="17" width="4.5" height="44" fill="url(#scoop)"/>').join('')+
 '<text x="57" y="52" fill="#142c24" font-family="Arial,sans-serif" font-size="30" font-weight="900" text-anchor="middle">03</text>'+
 '<text x="56" y="50" fill="#ffedbc" font-family="Arial,sans-serif" font-size="30" font-weight="900" text-anchor="middle">03</text>'+
 '<path d="M8 65H107M82 69H106" stroke="#78a269" stroke-width="1.5"/>'+
 '<path d="M112 75V24H149L165 52L172 54Q177 55 177 62V75Z" fill="url(#cab)"/>'+
 '<path d="M115 60H176V67H115Z" fill="#ffd76f"/>'+
 '<path d="M115 65H121V67H115ZM125 65H131V67H125Z" fill="#ffebe3"/>'+
 '<path d="M112 54V26H147L163 54Z" fill="#274040"/>'+
 '<path d="M116 30H132V51H116ZM136 30H145L156 51H136Z" fill="url(#glass)"/>'+
 '<path d="M117 32H131L117 45ZM137 31H144L146 35L137 42Z" fill="#fff1b2" opacity=".51"/>'+
 '<path d="M116 58H124M167 68H176M169 71H176" stroke="#644534" stroke-width="2"/>'+
 '<path d="M111 22H151L154 27H111Z" fill="#ffcf68"/>'+
 '<path d="M112 22H150" stroke="#fff7ba" stroke-width="1.9"/>'+
 '<rect x="166" y="57" width="11" height="7" rx="2" fill="#fff6cc"/>'+
 '<rect x="163" y="74" width="17" height="9" rx="3" fill="url(#metal)"/>'+
 '<rect x="77" y="71" width="29" height="13" rx="2" fill="url(#metal)"/>'+
 '<rect x="4" y="55" width="4" height="6.5" rx="1" fill="#ff4b2e"/>'+
 '<rect x="128" y="13" width="9" height="9" rx="3" fill="#ff6425"/>'+
 '<path d="M129 15H135" stroke="#ffdf7c" stroke-width="2"/>'+
 [27,61,143].map(x=>'<g transform="translate('+x+' 80)"><circle r="17" cy="-2" fill="#202220"/>'+
 '<circle r="16" fill="url(#rubber)"/><circle r="9" fill="url(#metal)"/><circle r="5" fill="#454543"/>'+
 '<circle r="3.2" fill="url(#metal)"/></g>').join('')+'</svg>';
}
