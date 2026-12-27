// A continuous glaciated landscape around the competition face. The mesh spacing
// grows with distance, keeping the skyline dense without tessellating the valley
// like the skiing surface. Distances are metres, relative to the summit.
import * as THREE from 'three';
import { gridSampler, randomStream, survey } from './ranges-survey.js';
import { faultTexture, rockShader } from './bedrock.js';
import { snowLight } from './snowlight.js';
import { terrainData, clamp, smooth } from './terrain.js';

const halfX = 574, halfD = 814, midD = 624;
const { abs, min, max, floor, sqrt } = Math;
const daySun = new THREE.Vector3(-.8,.56,.285).normalize();
const dawnSun = new THREE.Vector3(-.83,.36,-.06).normalize();



const groveWidth = 1024, groveDepth = 1312, treeStep = 6.75;

const inversionCells = [
  // Centre x, altitude, d, radii x/y/z and optical density
  [-1300,-1220,4810,568,92,323,.43],
  [-810,-1310,5020,524,128,348,.67],
  [-1620,-1315,5920,643,231,497,.94],
  [-2080,-1210,6310,511,137,417,.85],
  [-1053,-1448,6920,608,207,469,1.13],
  [-502,-1351,7240,479,151,391,.71],
  [269,-1422,6240,638,121,459,.39],
  [981,-1244,5270,716,148,339,.78],
  [1270,-1228,4820,413,98,319,.49],
  [-589,-1243,3820,546,67,214,.26]
];

// The clouds need the same grid lookup once the scene is constructed.
// Keep the sampler independent of the rendering library for the survey.


// A pure numerical pass builds all large arrays in a single worker while
// the main thread sculpts tracks, crags, snow and people. Only the playable
// height field is cloned. Results transfer ownership, avoiding a second copy.


function scope() {
  const {heights,W,H,X0,D0}=terrainData();
  return {heights,W,H,X0,D0,halfX,halfD,midD,daySun,dawnSun,groveWidth,groveDepth,treeStep,inversionCells};
}

// Build the worker entirely from our own functions. This also runs from a
// single offline HTML file. Sandboxes that block workers use the same pure
// generation code synchronously, with no asset requests or separate build.
export function prepareRanges() {
  if(typeof Worker==='undefined')return {};
  const input=scope();
  // A worker's initial script fetch may wait for the main event loop. Yield
  // until it reports that it has started, then build the rest in parallel.
  let acknowledge;
  const started=new Promise(resolve=>{acknowledge=resolve;});
  const ready=new Promise(resolve=>{
    let worker, timer;
    function finish(data) {
      clearTimeout(timer);
      worker?.terminate();
      acknowledge();
      resolve(data);
    }
    try{
      worker=new Worker(new URL('./ranges-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>data===null?acknowledge():finish(data);
      worker.onerror=event=>{event.preventDefault();finish();};
      worker.onmessageerror=()=>finish();
      timer=setTimeout(finish,30000);
      worker.postMessage(input);
    }catch{finish();}
  });
  return {started,ready};
}

function landscape(material, sheet) {
  const {positions,normals,illumination,stride,crests,left,right,extent,inner,half,peaks}=sheet;
  const position = new THREE.BufferAttribute(positions, 3);
  const normal = new THREE.BufferAttribute(normals, 3, true);
  const light = new THREE.BufferAttribute(illumination, 3, true);

  const group = new THREE.Group(), patches = [];
  const ridges = new THREE.Group();
  for(const {points,faces,light,triangles} of crests){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
    geometry.setAttribute('normal',new THREE.BufferAttribute(faces,3,true));
    geometry.setAttribute('lightData',new THREE.BufferAttribute(light,3,true));
    geometry.setIndex(new THREE.BufferAttribute(triangles,1));
    geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry, material);
    mesh.renderOrder=30;
    ridges.add(mesh);
  }
  group.add(ridges);
  // Tile only for frustum culling. Vertex storage is shared, with two index
  // sets so switching quality never requires regenerating terrain.
  const tile = 80;
  const p = new THREE.Vector3();
  for (let j = -half; j < half; j += tile) {
    for (let i = -half; i < half; i += tile) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', position);
      geometry.setAttribute('normal', normal);
      geometry.setAttribute('lightData', light);
      const bounds = new THREE.Box3();
      for (let v = j; v <= j + tile; ++v) {
        for (let u = i; u <= i + tile; ++u) {
          if (abs(u) < inner-2 && abs(v) < inner-2) continue;
          const k = 3 * ((v + half) * stride + u + half);
          bounds.expandByPoint(p.fromArray(positions, k));
        }
      }
      function indices(step) {
        const indices = new Uint32Array(6 * (tile / step) ** 2);
        const cut = inner-step;
        let count = 0;
        for (let v = j; v < j + tile; v += step) {
          for (let u = i; u < i + tile; u += step) {
            if (u >= -cut && u < cut && v >= -cut && v < cut) continue;
            if (step===1 && v>=-extent && v<extent &&
                ((u>=left && u<right) || (u>=-right && u< -left))) continue;
            const a = (v + half) * stride + u + half, b = a + stride * step;
            indices[count++] = a; indices[count++] = a + step; indices[count++] = b;
            indices[count++] = b; indices[count++] = a + step; indices[count++] = b + step;
          }
        }
        return new THREE.BufferAttribute(indices.subarray(0, count), 1);
      }
      const high = indices(1), low = indices(2);
      geometry.setIndex(high);
      geometry.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 30;
      group.add(mesh);
      patches.push({geometry, high, low});
    }
  }

  return { group, ridges, patches, peaks, altitude:gridSampler(sheet) };
}

function forest(uniforms, {exposure,trees,canopy}) {
  const N=groveWidth;
  const shadow = new THREE.DataTexture(exposure, N, groveDepth, THREE.RGBAFormat);
  shadow.magFilter = THREE.LinearFilter;
  shadow.minFilter = THREE.LinearMipmapLinearFilter;
  shadow.generateMipmaps = true;
  shadow.needsUpdate = true;
  uniforms.treeCover = {value: shadow};
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1,-.12,0, 1,-.12,0, 0,1,0], 3));
  geometry.setAttribute('anchor', new THREE.InstancedBufferAttribute(trees, 3));
  geometry.setAttribute('canopy', new THREE.InstancedBufferAttribute(canopy, 4));
  geometry.instanceCount = trees.length / 3;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1380, -3390), 3920);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: shared + /* glsl */ `
      attribute vec3 anchor;
      attribute vec4 canopy;
      varying vec3 shade;
      varying vec2 local;
      void main() {
        vec3 eye = cameraPosition - anchor;
        vec3 side = normalize(vec3(eye.z, 0., -eye.x));
        vec3 p = anchor + side * position.x * canopy.y;
        p.y += canopy.x * position.y;
        local = position.xy;
        float sun = mix(canopy.z, canopy.w, dawn) * clamp(.73 * position.y + .28 - .3 * position.x * side.x, .0, 1.);
        vec3 green = mix(vec3(.041, .077, .096), vec3(.26, .26, .204), sun);
        shade = loft(green, eye, p.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 shade;
      varying vec2 local;
      void main() {
        float tip = fract(local.y * 5.7 + .19 * local.x);
        if (abs(local.x) > (1.-local.y) * (1.-.31 * tip)) discard;
        gl_FragColor = sRGBTransferEOTF(vec4(shade + .075 * tip, 1.));
        #include <colorspace_fragment>
      }`
  });
  const forest = new THREE.Mesh(geometry, material);
  forest.renderOrder = 31;
  return forest;
}

function weatherMap(bytes) {
  const N=512;
  const texture = new THREE.DataTexture(bytes, N, N, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const shared = /* glsl */ `
uniform sampler2D climate;
uniform vec3 sunDir;
uniform float dawn;
uniform float storm;
uniform float seconds;
uniform float squall;

vec3 horizon(vec3 ray) {
  float towards = max(dot(ray, sunDir), 0.);
  vec3 haze = mix(vec3(.768, .827, .878), vec3(.957, .78, .688), dawn);
  haze += pow(towards, 3.) * mix(vec3(.18, .12, .072), vec3(.31, .18, .055), dawn);
  return mix(haze, vec3(.786, .839, .887), storm);
}

// Sight lines through the same moving cloud bank, whether they end in sky
// or a mountain. The broken ceiling darkens above a brighter valley mist.
vec4 ceiling(vec3 ray) {
  vec3 p = ray + cameraPosition*.00039 + vec3(-.0042, .00057, .00093)*seconds;
  vec2 uv = vec2(p.x*.416+p.z*.141,p.y*.527+p.z*.232);
  float bank = textureLod(climate,uv,1.).b-.5;
  float rolls = textureLod(climate,uv*2.14+bank*.134+vec2(-.004,.0004)*seconds,1.).b-.5;
  vec3 low = vec3(.813,.852,.887);
  vec3 high = vec3(.531,.596,.68);
  float cloud = smoothstep(-.424,.476,ray.y+.135*bank);
  vec3 light = mix(low, high, cloud) + (.074+.164*cloud)*(bank+.51*rolls);
  // Open and close glimpses into side valleys as the cloud passes.
  float density = clamp(5.05+squall+2.55*bank+1.47*rolls,2.79,7.63);
  return vec4(light,density);
}

vec3 loft(vec3 rgb, vec3 toEye, float elevation) {
  float dist = length(toEye);
  vec3 direction = -toEye / dist;
  float blue = smoothstep(-1430., 1170., elevation);
  float opticalDepth = dist * mix(.000112, .000058, blue);
  vec3 air = horizon(direction);
  vec3 scattering = mix(vec3(.324, .432, .553),vec3(.453,.58,.742),blue);
  float glint = smoothstep(.691,1.02,rgb.g) * .18;
  air = mix(air * scattering, air, max(glint,smoothstep(4200., 22800., dist)));
  if (storm>.5) {
    vec4 cloud = ceiling(direction);
    air = cloud.rgb;
    opticalDepth *= cloud.a;
  }
  return mix(air, rgb, exp(-opticalDepth));
}
`;

const mountainVertex = /* glsl */ `
attribute vec3 lightData;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLight;
void main() {
  vWorld = position;
  vLight = lightData;
  vNormal = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

const mountainFragment = shared + /* glsl */ `
uniform sampler2D treeCover;
${rockShader}
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLight;

#ifdef HAS_APRON
uniform sampler2D fieldHorizon, fieldMantle, shelter, drift;
// The first snowfields beyond the skiable lattice share the face's optics.
// No moving actors or recorded ski tracks reach this far.
const float lensScale = 1.;
float getShadowMask() { return 1.; }
vec3 skiMarks(vec2 p, float d) { return vec3(0.); }
vec3 edgeLight(vec2 uv, vec4 light, vec4 cover, vec3 N) {
  vec2 p = vec2(vWorld.x,-vWorld.z);
  vec3 view = cameraPosition-vWorld;
  float d = length(view);
  view /= d;
${snowLight}
  float steep=max(1.-N.y,cover.r*.68);
  float stone=0.;
  if (steep>.216) {
    vec4 rock=bedrock(vWorld,N,steep,shade,lee.r,snow);
    stone=rock.a;
    snow=mix(snow,rock.rgb,stone);
  }
  vec3 overcast=vec3(.838,.872,.923)*(.68+.29*normal.y+.12*sun+.05*(rough-.5));
  return mix(snow,mix(overcast,snow*.87,stone),storm*.91);
}
#endif

void main() {
  vec3 p = vWorld;
  vec3 n = normalize(vNormal);
  vec3 view = cameraPosition - p;

  // The finest folds run obliquely down the slope. Warp exposed rock strata
  // independently of the snow, and disturb the snow line at several scales.
  vec2 uv = p.xz + p.y * vec2(.043, -.13);
  vec4 fold = texture2D(climate, uv * .00031);
  vec4 folds = texture2D(climate, uv * .00092 + fold.b * .114,-.423);
  vec4 flutes = texture2D(climate, mat2(.843, .543, -.543, .843) * uv * vec2(.0052, .0027) + vec2(folds.b, fold.b) * .19,-.381);
  vec3 q = vec3(p.x*.829 + p.z*.564, p.y - p.x*.154 + p.z*.113, p.z*.829 - p.x*.564);
  q += vec3(17.,10.,26.) * vec3(folds.b,flutes.b,fold.b);
  // Read large fractured beds from the same stone as the skiable cliffs.
  vec4 detail = texture(fracture, q * vec3(.00264,.00438,.00304),-.412);
  vec4 crags = texture(fracture, q.zxy * vec3(.0092,.0087,.0131)+detail.a*.064,-.35);
  vec4 chips = texture(fracture, q * vec3(.014,.023,.0182),-.44);
  // Narrow erosion grooves on the steep walls. Their long axis dips down
  // the face instead of following the horizontal grain of the high snow.
  vec3 seamPoint = vec3(q.x+.128*p.y,p.y,q.z-.19*p.y);
  vec4 seams = texture(fracture,seamPoint*vec3(.0041,.00086,.0047),-.52);
  // Larger ribs survive between the eroded buttresses of the high ranges.
  // Vary their exposure by rock bed, leaving snow fans on the open saddles.
  vec4 rib = texture(fracture,seamPoint*vec3(.00142,.00021,.000943)+folds.b*.049,-.419);
  float headwall = smoothstep(2020.,5870.,length(p.xz))*smoothstep(-1330.,-693.,p.y);
  headwall *= smoothstep(.123,.339,1.-n.y);
  float scoured = smoothstep(-.427,.718,.56*n.z-.927*n.x+.61*(fold.b-.5));
  headwall *= (.31+.91*scoured)*(1.-.46*smoothstep(-160.,807.,p.y));
  float band = smoothstep(.359,.691,.62*(1.-rib.a)+.23*fold.b+.15*folds.b);
  float cliff = smoothstep(.128,.57,1.-n.y);
  float drainage = (.5-seams.a)*cliff;
  vec2 ridges = folds.rg + .61 * flutes.rg - .805;
  vec3 bump = vec3(ridges.x, 0., ridges.y) * .46;
  vec3 normalCracks = .528*(detail.rgb-.5) + .48*(crags.gbr-.5) +
    .29*(chips.rgb-.5) + cliff*.49*(seams.rgb-.5)+.73*headwall*(rib.rgb-.5);
  vec3 rockNormal = normalize(n + bump * 1.7 + normalCracks - n*dot(n,normalCracks));
  float albedo = .39*detail.a + .36*crags.a + .25*chips.a;
  float snow = smoothstep(.503, .634, mix(n.y,rockNormal.y,.48) + .228 * (folds.b - .5) +
    .17 * (flutes.b - .5) + .677 * (albedo - .55) - vLight.b * .121 - .296*drainage
    + .067*smoothstep(10.,1120.,p.y)-headwall*(.029+.163*band));
  n = normalize(n + bump * mix(1.4, .57, snow)+.267*cliff*(seams.rgb-.5)+headwall*.33*(rib.rgb-.5));
  float visibility = 1. - smoothstep(-.184, .117, mix(vLight.r, vLight.g, dawn) +
    .275 * (folds.b - .5) + .26 * (flutes.b - .5)+.214*drainage);
  float cosine = dot(n, sunDir);
  float exposure = visibility * smoothstep(-.06, .31, cosine);
  float scatter = smoothstep(-.3, .6, cosine);
  float ao = 1. + clamp(vLight.b, -.67, .34) * mix(.42, .104, exposure);
  vec3 shade = mix(vec3(.211, .279, .383), vec3(.284, .276, .384), dawn);
  shade += (.146 * n.y + .035 * scatter) * vec3(.95, 1., 1.);
  vec3 bright = mix(vec3(1.024, .998, .951), vec3(1.05, .855, .684), dawn);
  bright += (cosine - mix(.63, .34, dawn)) * vec3(.28, .24, .189);
  vec3 snowLight = mix(shade, bright, exposure);
  snowLight += (.068*(detail.a-.55)+.031*(crags.g-.5)-.16*drainage)*(.65+1.-n.y);
  snowLight = mix(snowLight, vec3(.52, .60, .686) + .288 * n.y + .065 * scatter, storm);
  vec3 rock = mix(vec3(.062, .065, .077), vec3(.485, .447, .363), smoothstep(.22,.87,albedo));
  rock *= .58-.081*headwall+.73*exposure+(.27+.174*headwall)*clamp(dot(rockNormal,sunDir),0.,1.);
  rock += vec3(.03, .057, .11) * (1. - exposure);
  rock += (crags.r - .5) * .179 + (detail.b - .5) * .11 + (chips.r-.5)*.33;
  vec3 result = mix(rock, snowLight, snow) * ao;

  // Uneven tree cover in the valley, broken by avalanche tracks.
  float d = -p.z;
  vec4 forest = texture2D(climate, p.xz * .00047);
  float trees = 1. - smoothstep(-1208., -879., p.y + 329. * (forest.b - .5) + 141. * (flutes.b - .5));
  vec2 xy = p.xz + p.y * vec2(.12,.38);
  vec4 clearing = texture2D(climate, xy * vec2(.00176,.00102)+.13*fold.b,-.75);
  vec4 crowns = texture2D(climate, xy*.000419,-.72);
  vec2 standUV = vec2(.5,0.)+vec2(p.x,d-900.)/vec2(6912.,8856.);
  vec4 habitat = texture2D(treeCover,standUV,-.61);
  vec2 warp = vec2(folds.b+flutes.b-1.,clearing.b+fold.b-1.);
  habitat.ba = texture2D(treeCover,standUV+warp*vec2(.0028,.0022),-.67).ba;
  float mapped = (1.-smoothstep(2620.,3410.,abs(p.x)))*smoothstep(969.,1460.,d)*(1.-smoothstep(8510.,9640.,d));
  float stand = forest.b * .41 + fold.b*.19 + clearing.b*.282 + flutes.b*.118;
  float needle = .18*detail.g + .61*crowns.a + .105*crags.b+.105*clearing.a;
  trees *= smoothstep(.358, .503, stand+.197*(needle-.5)) * smoothstep(.62, .79, n.y);
  float bark = .35*(flutes.b-.5) + .216*(clearing.b-.5)+.81*(needle-.5);
  float grove = smoothstep(.247,.733,habitat.b+bark);
  trees = mix(trees,grove,mapped);
  vec3 fir = mix(vec3(.023,.038,.063),vec3(.13,.139,.091),exposure);
  fir += (needle-.437)*(.29+.19*exposure) + (.154*clearing.r-.062);
  fir += (.047+.073*exposure)*(1.-smoothstep(.45,.97,habitat.b));
  fir *= .79+.41*smoothstep(.14,.88,forest.b)+.26*(folds.b-.5);
  float alpine = 1.-smoothstep(-1640.,-943.,p.y+349.*(fold.b-.5)+121.*(clearing.b-.5));
  float gaps = alpine*mapped*(1.-habitat.a*.81);
  vec3 grass = mix(vec3(.144,.13,.12),vec3(.461,.355,.224),exposure);
  grass += .184*(clearing.b-.5)+.161*(needle-.5);
  float banks = smoothstep(.362,.561,folds.b*.38+forest.b*.181+clearing.b*.29+.149*needle);
  result = mix(result,grass,gaps*(.327+.672*banks));
  result = mix(result, fir, trees);
  // A braided, partly frozen river winds between the avalanche fans.
  float along = smoothstep(3580.,4810.,d)*(1.-smoothstep(6720.,7640.,d));
  if (along>.001) {
    float axis = -.364*(d-4370.) + 255.*sin(d*.0026+.34);
    float drift = 132.*sin(d*.0048+.61) + 53.*sin(d*.0096-.38);
    float u = p.x - axis + drift + 42.*(clearing.b-.5)+7.*sin(.041*d);
    float width = 37. + 91.*folds.b + 31.*sin(d*.007);
    float flats = 1.-smoothstep(.27,1.14,abs(u)/(width+22.)+.37*(clearing.b-.5));
    float shore = min(abs(u),abs(u+43.*sin(d*.0071)+17.));
    float stream = 1.-smoothstep(2.,8.+16.*flutes.b,shore);
    vec3 ice = mix(vec3(.094,.148,.19), vec3(.586,.675,.714), smoothstep(.25,.74,folds.b));
    vec3 bank = mix(snowLight*.88,ice,stream) * (.811+.29*flutes.b+.243*(needle-.5));
    result = mix(result,bank,along*flats);
  }
  float firShadow = mix(habitat.r,habitat.g,dawn) * (1. - storm * .73);
  result = mix(result, min(result * vec3(.678,.746,.823), vec3(.184,.228,.275)), firShadow);

  // A gentle shoulder on bright snow keeps the sunlit ridges from
  // clipping to the same white when the camera looks up from a chute.
  float peakLight=max(result.r,max(result.g,result.b));
  float excess=max(0.,peakLight-.873);
  result*=1.-(excess-excess/(1.+3.16*excess))/max(.873,peakLight);
  vec3 foothills = loft(result, view, p.y);
  // On the first metres of the apron mirror the competition slope's own
  // packed normals, snow and shadow maps, then taper to the large-scale model.
  float apron = max(abs(p.x) - 576., abs(p.z + 624.) - 816.);
  float haze = 1. - exp(-pow(length(view) * (.000203 + storm * .00046), 1.25));
  vec3 air = mix(vec3(.646,.772,.909), vec3(.832,.814,.839), dawn);
  air = mix(air, vec3(.815,.853,.888), storm);
  #ifdef HAS_APRON
    if (apron < 215.) {
      vec2 metres = vec2(p.x, -p.z) - vec2(0.,624.);
      vec2 rim = clamp(metres,-vec2(576.,816.),vec2(576.,816.));
      vec2 echo = clamp(2. * rim - metres, -vec2(574.,814.), vec2(574.,814.));
      vec2 disturbance = vec2(folds.b - .5, flutes.b - .5);
      echo += smoothstep(0., 82., apron) * disturbance * 49.;
      vec2 reflectUV = echo / vec2(1153.,1633.) + .5;
      vec4 slope = texture2D(fieldHorizon, reflectUV);
      vec4 cover = texture2D(fieldMantle, reflectUV);
      vec2 n2 = slope.rg * 2. - 1.;
      vec3 face = vec3(n2.x, sqrt(max(.01, 1. - dot(n2,n2))), n2.y);
      float distanceOut = apron * (.99 + .36*disturbance.x + .19*disturbance.y);
      float toRange = smoothstep(11.,83.,distanceOut);
      face = normalize(mix(face,n,toRange));
      // The sun reaches the east apron through the main ridge. Project its
      // shadow in that direction before the larger shadow map takes over.
      if (metres.x>576.) {
        float beyond = metres.x-576.;
        vec2 atRim = vec2(576.,metres.y+beyond*sunDir.z/sunDir.x);
        atRim.y += disturbance.x*smoothstep(0.,68.,beyond)*9.;
        vec2 reach = textureLod(fieldHorizon,atRim/vec2(1153.,1633.)+.5,.4).ba;
        slope.ba = mix(slope.ba, reach, smoothstep(0.,5.,beyond));
      }
      slope.ba = mix(slope.ba,vec2(visibility),smoothstep(3.,59.,distanceOut));
      cover *= 1. - smoothstep(0.,83.,distanceOut);
      vec3 bank = edgeLight(reflectUV,slope,cover,face);
      result = mix(bank,result,smoothstep(24.,146.,distanceOut));
    }
  #endif
  result = mix(mix(result, air, haze), foothills, smoothstep(0., 456., apron));
  gl_FragColor = sRGBTransferEOTF(vec4(max(result, vec3(0.)), 1.));
  #include <colorspace_fragment>
}`;

const skyVertex = /* glsl */ `
varying vec3 vRay;
void main() {
  vRay = position;
  vec4 pos = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_Position = pos.xyww;
}`;

const skyFragment = shared + /* glsl */ `
varying vec3 vRay;
void main() {
  vec3 ray = normalize(vRay);
  float h = max(.0, ray.y);
  vec3 air = horizon(ray);
  vec3 zenith = mix(vec3(.043, .157, .319), vec3(.068, .131, .248), dawn);
  vec3 result = mix(zenith, air, exp(-h * mix(vec3(6.66, 4.57, 3.43), vec3(5.15, 4.38, 3.27), dawn)));
  float angle = length(ray - sunDir);
  float halo = 1. / (1. + angle * angle * 242.);
  result=mix(result,vec3(.96,.971,.99),.29*(1.-dawn)*exp(-3.2*angle));
  result += mix(vec3(.936,.786,.614),vec3(1.19,.618,.295),dawn) *
            (.6*exp(-4.1*angle)+.8*halo+.667*exp(-34.*angle));
  result += dawn * vec3(.99,.752,.62) * exp(-77.*angle);

  // A few stretched cirrus wisps, moving more slowly than the spindrift.
  vec2 uv = ray.xz * (2.11 * inversesqrt(.131+h)) + vec2(-seconds * .00138, seconds * .00018);
  vec2 w = mat2(.926, -.374, .374, .926) * uv;
  vec4 sheet = texture2D(climate,w*vec2(.049,.087));
  w.y+=.168*(sheet.b-.5);
  vec4 filament = texture2D(climate,w*vec2(.13,.312)+sheet.b*.117);
  vec4 fibres = texture2D(climate,w*vec2(.372,.813)+filament.b*.128);
  vec4 veil = texture2D(climate,w*vec2(1.31,4.37)+.41*sheet.b+.24*filament.b);
  float cloud = smoothstep(.579,.913,sheet.b*.453+filament.b*.285+fibres.b*.144+veil.b*.118);
  result = mix(result, vec3(.985,.971,.939), cloud*(.178+.197*veil.b+.177*dawn));
  if (storm>.5) result = ceiling(ray).rgb;
  gl_FragColor = sRGBTransferEOTF(vec4(max(result, vec3(0.)), 1.));
  // Dither before the lens stores its eight-bit linear image. In the
  // dark blue zenith a single linear code step spans several display values.
  float grain=fract(52.9822*fract(dot(gl_FragCoord.yx,vec2(.06711056,.00583715))));
  gl_FragColor.rgb+=(grain-.5)/255.;
  #include <colorspace_fragment>
}`;

const cloudVertex = /* glsl */ `
attribute vec4 shape;
uniform float seconds;
varying vec2 vUv;
varying vec4 vClimate;
varying float vSpeed;
void main() {
  vUv = uv;
  vec3 eye = cameraPosition - position;
  vec3 side = normalize(vec3(eye.z, 0., -eye.x));
  float plume = step(.5, shape.w);
  vec2 local = uv - .5;
  float drift = sin(shape.w * 23. + seconds * .123);
  vSpeed = .0046*side.x;
  float spread=1.;
  if (plume > .5) {
    vec3 wind=vec3(1.,0.,-.161);
    float profile=dot(side,wind);
    spread=smoothstep(.017,.179,abs(profile));
    // Let the streamers foreshorten as we look along the gust.
    side=wind+.41*side*profile*(1.-abs(profile));
    local.x=uv.x-.064;
    local.y+=local.x*drift*.058;
    drift*=.12;
    float velocity=15.7+4.37*sin(shape.w*47.);
    vSpeed=velocity/shape.x;
  }
  vec3 p = position + side * (local.x * shape.x);
  p.y += shape.y * (local.y + .083 * drift);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  vClimate = vec4(shape.z * spread * smoothstep(528., 1250., length(eye)), shape.w, side.x, position.y);
}`;

const cloudFragment = shared + /* glsl */ `
varying vec2 vUv;
varying vec4 vClimate;
varying float vSpeed;
void main() {
  vec2 q = vUv * 2. - 1.;
  float plume = step(.5, vClimate.y);
  float seed = vClimate.y * 23.;
  float travel = seconds * vSpeed;
  float gust = sin(seed + seconds * .753 - vUv.x * 8.2);
  vec2 flow = vec2(-travel, -seconds * .0022);
  vec2 p = vUv * mix(vec2(.795,.27),vec2(1.142,.741),plume);
  p += vClimate.y * vec2(29.23, 13.41) + flow;
  vec4 a = texture2D(climate, p);
  vec4 b = texture2D(climate, p * 2.65 + a.b * .146 + (.7-.39*plume) * flow);
  vec4 c = texture2D(climate, p * 7.45 + b.b * .116 + (1.08-.29*plume) * flow);
  float textureValue = (.58 * a.b + .292 * b.b + .128 * c.b) - .5;
  vec2 warped = q * vec2(1.,1.14) + vec2(.32*(b.b-.5), .59*(a.b-.5));
  float thickness = .488 - dot(warped,warped) + textureValue * 1.96;
  float opacity = smoothstep(-.21, .79, thickness) * (1. - smoothstep(.57, 1., dot(q,q)));
  // Air picks up sheets of snow at the crest. They spread, lift and curl
  // back down as each gust loses momentum on the lee side.
  float x = max(.0,vUv.x-.041);
  float roll = sqrt(x);
  float lift = .864*roll-.386*x*x+.13*x*gust-.075;
  float width = .124+.438*roll+.171*x;
  float eddy = .387*(a.b-.5) + .144*(b.b-.5) - .092*x*gust;
  float edge = abs(q.y-lift+eddy);
  float spray = (1.-smoothstep(.14,.939,x))*smoothstep(.0,.173,x);
  spray *= 1.-smoothstep(.0,width,edge);
  spray *= smoothstep(-.289,.237,textureValue+.073*gust);
  spray *= .867+.133*cos(seconds*.613+seed);
  spray *= 1.-smoothstep(.807,1.,abs(q.y));
  opacity = mix(opacity, spray, plume) * vClimate.x;
  float altitude = smoothstep(-1550., 860., vClimate.w);
  float highlight = .49 + q.y * .39 - vClimate.z * q.x * .19 + textureValue * .58;
  highlight += dot(a.rg + .54 * b.rg - .77, vec2(.51 * vClimate.z, -.36));
  highlight = mix(highlight, .938+.072*(b.b-.5), plume);
  vec3 shade = mix(vec3(.54, .64, .748), vec3(.42, .418, .504), dawn);
  vec3 lit = mix(vec3(1.02, .994, .971), vec3(1.07, .837, .716), dawn);
  vec3 result = mix(shade, lit, clamp(highlight, .0, 1.));
  result = mix(result, vec3(.824, .871, .921), (.201 + .14 * altitude) * (1. - plume));
  gl_FragColor = sRGBTransferEOTF(vec4(result, opacity * (1. - storm * .93)));
  #include <colorspace_fragment>
}`;

function vapourMap(bytes) {
  const n=64;
  const texture=new THREE.Data3DTexture(bytes,n,n,n);
  texture.format=THREE.RGBAFormat;
  texture.wrapS=texture.wrapT=texture.wrapR=THREE.RepeatWrapping;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

// The largest banks below the tree line are shallow volumes. Only their
// bounding boxes are shaded, to spare the rest of the frame a ray march.
function inversion(uniforms,sheet) {
  const cells=inversionCells.slice();
  const box=new THREE.BoxGeometry(2,2,2);
  const geometry=new THREE.InstancedBufferGeometry();
  geometry.setIndex(box.index);
  geometry.setAttribute('position',box.attributes.position);
  const origins=[],shapes=[];
  for(const [x,y,d,w,h,l,density] of cells.sort((a,b)=>b[2]-a[2])){
    origins.push(x,y,-d);
    shapes.push(w,h,l,density);
  }
  geometry.setAttribute('centre',new THREE.InstancedBufferAttribute(new Float32Array(origins),3));
  geometry.setAttribute('extent',new THREE.InstancedBufferAttribute(new Float32Array(shapes),4));
  geometry.instanceCount=cells.length;
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(-378,-1260,-5310),3070);
  const material=new THREE.ShaderMaterial({
    uniforms:{...uniforms,vapour:{value:vapourMap(sheet.vapour)}},
    vertexShader:`
      attribute vec3 centre;
      attribute vec4 extent;
      varying vec3 local,start;
      varying vec4 scale;
      void main(){
        local=position;
        start=(cameraPosition-centre)/extent.xyz;
        scale=extent;
        vec3 p=centre+position*extent.xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      precision highp sampler3D;
      uniform sampler3D vapour;
      uniform float seconds,dawn,thin;
      uniform vec3 sunDir;
      varying vec3 local,start;
      varying vec4 scale;
      void main(){
        vec3 ray=normalize(local-start);
        vec3 mid=start-ray*dot(start,ray);
        float span=1.-dot(mid,mid);
        if(span<.012)discard;
        int count=thin>.5?5:9;
        float stepLength=2.*sqrt(span)/float(count);
        float stepMetres=stepLength*length(scale.xyz*ray);
        vec3 delta=ray*stepLength;
        vec3 p=mid+delta*(.5-.5*float(count));
        vec3 freq=vec3(.00123,.00137,.00143);
        vec3 source=cameraPosition-start*scale.xyz;
        vec3 advection=vec3(-4.3,-.47,.91)*seconds;
        vec3 low=mix(vec3(.374,.463,.559),vec3(.409,.372,.424),dawn);
        vec3 high=mix(vec3(1.02,.987,.961),vec3(1.08,.84,.683),dawn);
        float alpha=0.;
        vec3 light=vec3(0.);
        for(int i=0;i<9;i++){
          if(i>=count)break;
          vec3 uv=(source+p*scale.xyz+advection)*freq;
          vec4 roll=textureLod(vapour,uv,0.);
          vec4 wisp=textureLod(vapour,uv*3.518+.0021*advection+roll.r*.22,.44);
          float weather=.69*roll.r+.31*wisp.r;
          float volume=1.-dot(p,p);
          float mass=volume-.473-.124*p.y*p.y+3.18*(weather-.486);
          mass=smoothstep(.01,.773,mass)*smoothstep(0.,.327,volume);
          mass*=smoothstep(-.497,-.21,p.y+.281*(wisp.r-.5));
          float trans=1.-exp(-mass*scale.w*stepMetres*.00692);
          vec3 gradient=roll.gba+.627*wisp.gba-.8135;
          vec3 toward=sunDir/scale.xyz;
          vec3 sample1=p+62.*toward, sample2=p+148.*toward;
          float ridge=textureLod(vapour,uv+sunDir*freq*62.,.58).r;
          float top=textureLod(vapour,uv+sunDir*freq*148.,1.13).r;
          float cover=smoothstep(.184,1.04,1.-dot(sample1,sample1)+2.79*(ridge-.5));
          cover+=smoothstep(.184,1.04,1.-dot(sample2,sample2)+2.2*(top-.5));
          float lum=.608+.326*p.y-.156*p.x+.427*(weather-ridge)+.522*dot(sunDir,gradient);
          vec3 col=mix(low,high,smoothstep(-.093,.91,lum-.213*cover));
          light+=col*(1.-alpha)*trans;
          alpha+=(1.-alpha)*trans;
          p+=delta;
        }
        vec3 dye=light/max(.001,alpha);
        dye=mix(dye,mix(vec3(.71,.799,.876),vec3(.817,.685,.72),dawn),.186);
        gl_FragColor=sRGBTransferEOTF(vec4(dye,alpha*.929));
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.renderOrder=-39;
  return mesh;
}

// Wind pulls spindrift off local crests. Much further down, a broken inversion
// lies along the glacial trough. Several layers give it depth in moving shots.
function clouds(uniforms, peaks, altitude) {
  const random = randomStream(341235);
  const quads = [];
  const add = (x, y, z, width, vertical, opacity, plume = false) => {
    quads.push({ x, y, z, width, vertical, opacity, id: (plume ? .5 : 0) + random() * .5,
      distance: x * x + (z + midD) * (z + midD) });
  };
  function bank(x, y, d, breadth, depth, scale, count, opacity) {
    for (let i = 0; i < count; ++i) {
      const slide = random() - .5, offset = random() - .5;
      const size = scale * (.47 + random());
      add(x + slide * breadth, y + offset * scale * .104 - abs(slide) * .101 * scale,
          -(d + offset * depth), size, size * (.143 + random() * .159),
          opacity * (.45 + .53 * random()));
    }
  }
  bank(-1180, -1280, 4860, 2430, 1310, 1370, 10, .069);
  bank(920, -1350, 4150, 1480, 940, 1010, 7, .12);
  bank(-630, -1450, 6340, 3550, 1560, 1510, 14, .071);
  bank(-2930, -872, 5180, 2700, 2350, 1510, 7, .212);
  bank(1280, -660, 7910, 4090, 2930, 2110, 9, .237);
  bank(-3710, -670, -2430, 2300, 1680, 1580, 16, .55);
  bank(3640, -730, -1830, 2900, 1650, 2200, 17, .54);
  for (let i = 0; i < 15; i++) {
    const dir = (i + random() * .57) * Math.PI * 2 / 15;
    const y = 68 + random() * 940, r = 9700 + random() * 5000;
    bank(Math.cos(dir) * r, y, Math.sin(dir) * r, 4400, 3420, 2450, 9, .43);
  }
  // A low ribbon leaves the shoulder downwind of the start. The exposed
  // headwalls further away can support much longer streamers.
  add(9,-1,5,133,52,.53,true);
  add(22,-1.5,2,116,35,.61,true);
  add(31,-2.2,-3,82,43,.48,true);
  add(-43,-.57,3,34,9,.37,true);
  const exposed = [];
  for (const summit of peaks.sort((a,b) => b.y - a.y)) {
    const { x, y, z } = summit;
    if (abs(x) < 580 && abs(z) < 440 || y < 55) continue;
    const far = max(abs(x),abs(z)) > 7800;
    const separation = far ? 2180 : 912;
    if (exposed.some(p => (x-p.x) ** 2 + (z-p.z) ** 2 < separation * separation)) continue;
    exposed.push(summit);
    const lee = y-altitude(x+295, -z+47);
    const strength=(.71+.42*random()+.29*smooth(28,217,lee))*(far?1.48:1);
    for (let i = 0; i < 3; i++) {
      const reach=(i===0?880:430+random()*380)*strength;
      const wx=x-random()*24,wz=z+(random()-.5)*(i===0?18:143);
      const wy=altitude(wx,-wz);
      add(wx,wy-2,wz,reach,reach*(.199+.187*random()),.497+.231*random(),true);
    }
    // Scatter looser fragments from the shoulder below the main stream.
    const sx=x+68+random()*97, sz=z-random()*103;
    const sy=altitude(sx,-sz), reach=strength*(327+random()*356);
    if(sy>y-121)add(sx,sy,sz,reach,reach*.478,.49,true);
  }
  const positions = [], shape = [], uvs = [], indices = [];
  for (const q of quads.sort((a,b) => b.distance - a.distance)) {
    const i = positions.length / 3;
    for (let j = 0; j < 4; j++) {
      positions.push(q.x, q.y, q.z);
      shape.push(q.width, q.vertical, q.opacity, q.id);
    }
    uvs.push(0,0, 1,0, 1,1, 0,1);
    indices.push(i, i+1, i+2, i, i+2, i+3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('shape', new THREE.Float32BufferAttribute(shape, 4));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: cloudVertex, fragmentShader: cloudFragment,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true
  });
  const cloud = new THREE.Mesh(geometry, material);
  cloud.renderOrder = -40;
  cloud.frustumCulled = false;
  return cloud;
}

export function createRanges(scene, field, sheet = survey(scope(),randomStream,gridSampler)) {
  const uniforms = {
    climate: { value: weatherMap(sheet.climate) },
    fracture: field?.fracture || { value: faultTexture() },
    sunDir: field?.sunDir || { value: daySun.clone() },
    dawn: { value: 0 }, storm: { value: 0 }, seconds: { value: 0 }, squall: { value: 0 },
    thin: { value: 0 }
  };
  const sky = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: skyVertex, fragmentShader: skyFragment
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 40;
  const apron = field?.horizon && field?.mantle && field?.shelter && field?.drift;
  if (apron) {
    uniforms.fieldHorizon = field.horizon;
    uniforms.fieldMantle = field.mantle;
    uniforms.shelter = field.shelter;
    uniforms.drift = field.drift;
  }
  const material = new THREE.ShaderMaterial({
    uniforms, defines: apron ? { HAS_APRON: 1 } : {},
    vertexShader: mountainVertex, fragmentShader: mountainFragment
  });
  const terrain = landscape(material,sheet);
  const { group, ridges, patches, peaks } = terrain;
  const firs = forest(uniforms, sheet);
  const bank=inversion(uniforms,sheet);
  scene.add(group, sky, clouds(uniforms, peaks, terrain.altitude), firs, bank);
  let detail = 'high';
  function update(camera, time = 0, weather = 'day', quality = 'high') {
    uniforms.seconds.value = time;
    uniforms.dawn.value = Number(weather === 'dawn');
    uniforms.storm.value = Number(weather === 'storm');
    bank.visible=weather!=='storm';
    uniforms.thin.value=Number(quality==='low');
    uniforms.squall.value = .98*Math.cos(time*.327+.881) + .68*Math.sin(time*.487-.25);
    if (!field?.sunDir) uniforms.sunDir.value.copy(weather === 'dawn' ? dawnSun : daySun);
    if (quality !== detail) {
      detail = quality;
      firs.visible = quality !== 'low';
      ridges.visible = quality !== 'low';
      for (const patch of patches) patch.geometry.setIndex(quality === 'low' ? patch.low : patch.high);
    }
  }
  return { update };
}

