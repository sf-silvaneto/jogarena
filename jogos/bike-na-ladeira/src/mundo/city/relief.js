// The colour array has one spare channel. Store a signed slope for rolled
// metal and a shallow relief map for everything else. Filtering the slope
// along with the paint lets sub-pixel fluting fade on distant houses.
const depth={
  asphalt:.29,dirt:.65,concrete:.39,cobble:1.20,wood:.61,boards:.66,block:.79,
  render:.44,brick:.72,stone:1.16,tile:.87
}
export function relief(pixels,N,key){
  const metal=key==='roof'||key==='sheet'
  if(metal){
    const count=key==='roof'?22:24
    for(let u=0;u<N;u++){
      const slope=127+118*Math.sin((u+.5)*(Math.PI*2*count/N))
      for(let i=4*u+3;i<pixels.length;i+=4*N)pixels[i]=slope
    }
    return
  }
  if(!depth[key])return
  for(let i=0;i<pixels.length;i+=4){
    const l=pixels[i]*.28+pixels[i+1]*.58+pixels[i+2]*.14
    const mid=key==='render'?231:key==='boards'?222:key==='asphalt'?100:152
    pixels[i+3]=128+(l-mid)*depth[key]
  }
}

// Screen derivatives expressed in view space, using metres so mortar
// joints and tarmac grains keep their scale on every mesh. Perspective
// and the texture's own mip chain attenuate the relief with distance.
export function surfaceNormals(ids){
  return `
    #include <normal_fragment_maps>
    float layer=round(layerUV.z);
    bool tin=layer==${ids.roof}.||layer==${ids.sheet}.;
    vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);
    vec3 xSlope=cross(py,normal),ySlope=cross(normal,px);
    float invArea=1./max(1e-10,abs(dot(px,xSlope)));
    vec3 gradient=xSlope*dFdx(swatch.a)+ySlope*dFdy(swatch.a);
    vec3 roll=xSlope*dFdx(layerUV.x)+ySlope*dFdy(layerUV.x);
    if(tin){
      float rust=clamp((swatch.r-swatch.b-.04)*2.4,0.,.89);
      float bare=clamp((swatch.b-swatch.r-.012)*4.,0.,.88);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.219,.066)*swatch.r,rust);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.247,.254,.25),bare);
      vec3 tangent=roll*inversesqrt(max(dot(roll,roll),1e-23));
      normal=normalize(normal+tangent*(swatch.a-.5)*1.08);
    }else{
      vec3 slope=gradient*(invArea*.018);
      float limit=inversesqrt(1.+12.*dot(slope,slope));
      normal=normalize(normal-slope*limit);
    }
  `
}

// The sky reflects blue at a grazing angle. Cap the direct sun lobe by
// the actual direct illumination so it never shines through a shadow.
export function highlights(ids){
  return `
    #include <aomap_fragment>
    bool hard=layer==${ids.asphalt}.||layer==${ids.cobble}.||layer==${ids.concrete}.;
    if(tin||hard||room>=0.){
      vec3 viewDir=normalize(vViewPosition);
      vec3 shine=normalize(mat3(viewMatrix)*solar+viewDir);
      float lightLevel=dot(reflectedLight.directDiffuse,vec3(1.))/
        max(.08,dot(diffuseColor.rgb,vec3(1.)));
      float glint=pow(max(0.,dot(normal,shine)),tin?43.:23.);
      float rim=1.-max(0.,dot(normal,viewDir));
      vec3 sky=mix(vec3(.20,.41,.68),vec3(.19,.12,.17),dusk);
      vec3 sun=mix(vec3(1.,.94,.84),vec3(1.,.44,.18),dusk);
      float lambert=lightLevel*min(1.,glint);
      float mirror=room>=0.?.34:tin?.165:.078;
      float bounce=room>=0.?.34:tin?.38:layer==${ids.cobble}.?.125:.063;
      totalEmissiveRadiance+=sun*bounce*lambert+
        sky*mix(.016,1.,rim*rim*rim)*mirror;
    }
  `
}
