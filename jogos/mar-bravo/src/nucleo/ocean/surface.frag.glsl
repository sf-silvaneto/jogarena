uniform sampler2D uN0, uN1, uN2, uFoam, uWash;
uniform vec2 uOrigin;
uniform float uInvSize;
varying vec3 vWorld;
varying vec4 vWater;
varying vec2 vSmall;
varying float vChop, vLight;

vec3 reflectedSky(vec3 r) {
  float t = max(.0, r.y);
  float h = smoothstep(-.16,.13,r.y);
  float s = lightPath(r,uLight);
  vec2 reflectedUV = vec2(.64+.19*r.x+.13*r.z,.13+t*.84);
  float pattern = textureLod(uSky,reflectedUV,3.5).g;
  float front = pow(s,18.);
  float bolt = pow(lightPath(r,uBolt), 60.);
  vec3 base = vec3(.026,.052,.094) + vec3(.139,.179,.228)*exp(-t*6.);
  base += vec3(.24,.32,.44)*front*exp(-abs(t-.18)*3.4);
  base += vec3(.44,.58,.74)*glint(r,uLight,58.);
  base += whiteFlash * uFlash * (.094 + bolt * .74 + glint(r,uBolt,126.)*2.1);
  // The lower hemisphere reflects the surrounding water and distant foam.
  // Keep its blue bounce in grazing reflections between overlapping swells.
  vec3 bounce = vec3(.0085,.025,.039) + vec3(.024,.031,.041)*front;
  return mix(bounce * (1.+uFlash*.8),base,h) * (.59 + pattern*.91);
}
float lamp(vec3 delta, vec3 n, vec3 eye) {
  float d = dot(delta,delta);
  vec3 light = delta * inversesqrt(.001+d);
  float a = sat(dot(n,normalize(eye + light)));
  return (pow(a,193.)*21. + pow(a,29.)*.38 + .037*sat(dot(n,light))) / (1. + d*.98);
}
void main() {
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 eye = toEye / dist;
  // At a silhouette, one pixel may straddle two surfaces metres apart.
  // A geometric derivative there can erase an entire wave band in one row
  // of pixels. Limit the sample footprint in metres before selecting mips.
  float px = dist / uSize.y;
  float area = max(length(dFdx(vWater.xy)),length(dFdy(vWater.xy)));
  float mip = log2(128. * clamp(area,.85*px,5.1*px));
  vec4 w0 = textureLod(uN0,vWater.xy/SPAN0 + .5/128.,mip-log2(SPAN0));
  vec4 w1 = textureLod(uN1,vWater.zw/SPAN1 + .5/128.,mip-log2(SPAN1));
  vec4 w2 = textureLod(uN2,vSmall/SPAN2 + .5/128.,mip-log2(SPAN2));
  vec2 n0 = (w0.rg-.5)/.31;
  vec2 n1 = (w1.rg-.5)/.31;
  vec2 n2 = (w2.rg-.5)/.31;
  // Wind and rain run across the steep face as well as over the horizontal
  // water. Give the fine ripples a vertical coordinate to break up streaks.
  vec2 windUV = vSmall + vec2(.413,-.682)*vWorld.y + .24*n1;
  vec2 tiny = textureLod(uN2, windUV.yx*.675 + uTime * vec2(.077,-.032),mip-1.05).gr - .5;
  vec2 rain = textureLod(uN2, (vSmall-.54*n1)*.928 + uTime*vec2(.072,.313),mip-.66).rg - .5;
  vec2 local = hullSpace(vWorld.xz);
  vec2 eddy = n1*.76+n2*.32;
  vec3 wake = wakeField(uWash, (vWorld.xz - uOrigin + eddy)*uInvSize);
  float speed = smoothstep(.3,9.,abs(uAxis.z));
  float rim = abs(local.x) - (2.02 - 2.*smoothstep(2.,6.65,-local.y));
  float along = 1.-smoothstep(5.8,6.9,abs(local.y));
  float side = exp(-sq((rim-.33)*.84))*along;
  float churn = max(max(wake.r,wake.g),side * (.23+.77*speed));
  float shipShadow = (1.-smoothstep(0.,2.3,rim)) * (1.-smoothstep(5.8,8.5,abs(local.y)));
  vec2 slope = n0 + n1*(.78 + .67*w0.b) + n2*(.82+.51*w1.b) + tiny*1.48 + rain*1.04;
  // At a grazing angle the horizontal ripple map is squeezed into thin
  // stripes. Resolve the wind roughness along the height of the wave front.
  vec2 longSlope = n0 + .72*n1;
  float facing = dot(eye,normalize(vec3(longSlope.x,1.,longSlope.y)));
  float grazing = (1.-smoothstep(.037,.314,facing)) * (1.-smoothstep(26.,65.,dist));
  vec2 wind = vec2(.116,-.064)*uTime;
  float level = log2(px*103.);
  vec2 frontFace = textureLod(uN2,vWorld.xy*.68+wind,level).rg-.5;
  vec2 sideFace = textureLod(uN2,vWorld.zy*.73-wind,level).gr-.5;
  vec2 face = mix(sideFace,frontFace,smoothstep(.23,.83,abs(eye.z)));
  slope = mix(slope,n0+n1+face*3.49,.802*grazing);
  slope += churn*(n1*.4 + n2*.75 + tiny*1.32);
  vec3 normal = normalize(vec3(slope.x,1.,slope.y));
  normal = normalize(normal+eye*(.27*grazing*max(0.,.174-dot(normal,eye))));
  float noV = sat(dot(normal,eye));
  vec3 refl = reflect(-eye, normal);
  float top = smoothstep(-2.8,4.3,vWorld.y);
  float curl = smoothstep(.34,.89,w0.b*.77 + w1.b*.53 + vChop*.3);
  float shadow = sat(.32 + .68*top - dot(n0,uLight.xz)*.49);
  float back = pow(sat(dot(-eye,normalize(uLight+vec3(0.,-.15,0.)))),5.);
  float sun = glint(refl,uLight,305.)*3.8 + glint(refl,uLight,1180.)*7.;
  float strike = glint(refl,uBolt,420.)*14.*uFlash;
  vec3 scatter = vec3(.0021,.009,.017) + vec3(.002,.018,.024)*top;
  scatter += vec3(.001,.071,.068) * (curl*(.39+.61*top)+.22*top) * (.47+1.5*back);
  scatter *= (.42+.69*shadow) * (1.+uFlash*(.72+2.15*curl));
  float fresnel = .023 + .92*fifth(1.-noV);
  vec3 mirror = reflectedSky(refl);
  vec3 water = mix(scatter,mirror,fresnel) + whiteFlash*(sun+strike)*(.09+fresnel);
  water *= (.49 + .58*shadow)*(.55+.45*vLight)*(1.-.78*shipShadow);

  // The breakup mask advects with the choppy displacement. Fine foam decays
  // faster than the long windrows left behind the large breaking fronts.
  vec2 foamUV = mix(vWater.xy,vWater.zw,.35) + n1*.174 + n2*.043 + vec2(.34,-.79)*uTime;
  vec2 streak = vec2(.87*foamUV.x+.49*foamUV.y, -.49*foamUV.x+.87*foamUV.y);
  float lace = texture2D(uFoam,streak*vec2(.046,.082)).r;
  float detail = texture2D(uFoam,vSmall.yx*.182 + n2*.063 + vec2(-.2,.08)*uTime).r;
  float spume = texture2D(uFoam,foamUV.yx*.043 - n0*.084).r;
  float network = sat(lace*1.02 + detail*.28 + spume*.19);
  float crowded = w0.b*.98+w1.b*.84+w2.b*.37+.077*detail;
  float cap = smoothstep(.914,1.12,crowded);
  float crest = smoothstep(.38,.74,w0.b) * smoothstep(.42,.86,top);
  float froth = crest * smoothstep(.05,.64,lace+.22*detail) * (.35+.65*fresnel);
  float remnant = w0.a*.78 + w1.a*.78 + w2.a*.43;
  float foam = sat((remnant + cap*.43 - .068)*(.021+1.47*network) +
                     cap*(.36+.42*detail+.3*spume) + .072*sat(spume*2.-.35)*network + froth*.76);
  float stream = texture2D(uFoam,vec2(foamUV.x*.124,foamUV.y*.064)+n0*.072).r;
  float wash = sat(churn * (.19 + 1.24*stream + .48*network) + wake.b * (.24 + detail*.91));
  foam = max(foam,wash);
  float diffuse = sat(dot(normal,uLight)*.58+.5);
  float aeration = (.55+.47*detail+.31*lace+.34*w2.b+.15*cap);
  vec3 bubbles = vec3(.386,.521,.69) * (.12+.374*shadow+.34*diffuse) * aeration;
  bubbles *= (.61+.39*vLight);
  bubbles += whiteFlash * uFlash * (.176+diffuse*.48);
  bubbles *= 1.-.46*shipShadow;
  water = mix(water,bubbles,foam*.93);
  // Moving bronze highlights from deck floods, wash lights and lit windows.
  if (dist < 106.) {
    float glow = lamp(uDeckL - vWorld,normal,eye) + lamp(uDeckR - vWorld,normal,eye);
    glow += .58 * lamp(uStern - vWorld,normal,eye) + .29 * lamp(uCabin - vWorld,normal,eye);
    float d = length(vWorld - uStern);
    float near = exp(-d*1.17);
    water += incandescent * (glow*(.87-.78*foam) + near*(.07+foam*.62));
    float beam = searchlight(vWorld);
    if (beam>.0005) {
      vec3 ray = normalize(uSearch-vWorld);
      float spot = pow(sat(dot(normal,normalize(eye+ray))),158.);
      water += searchColor * beam * (.047+.39*foam+(.101+foam*.86)*sat(dot(normal,ray))+spot*2.78);
    }
  }
  gl_FragColor = vec4(air(water,-eye,dist),1.);
}
