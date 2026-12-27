// As contas da cordilheira em volta, sem three.js, para rodar fora da pagina (ranges-worker.js) ou nela.
export function randomStream(seed) {
  return function () {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

export function gridSampler({positions, worldX, worldD, half, halfX, halfD, midD}) {
  const { max, abs } = Math;
  const stride = half*2+1, row = stride*3;
  function altitude(x,d) {
    const r = max(0,abs(x)-halfX,abs(d-midD)-halfD) | 0;
    const a = half + x*worldX[r], b = half + (d-midD)*worldD[r];
    const i = a | 0, j = b | 0;
    const k = (i + j * stride)*3 + 1;
    const lo = positions[k] + (a-i)*(positions[k+3]-positions[k]);
    const hi = positions[k+row] + (a-i)*(positions[k+row+3]-positions[k+row]);
    return lo + (b-j)*(hi-lo);
  }
  return altitude;
}

export function survey(input, randomStream, gridSampler) {
  const {halfX, halfD, midD, daySun, dawnSun, groveWidth, groveDepth, treeStep, inversionCells} = input;
  const {W, H, X0, D0, heights} = input;
  const { abs, min, max, floor, sqrt } = Math;
  const clamp = (v,a=0,b=1)=>min(b,max(a,v));
  function smooth(a,b,v) {
    const t=clamp((v-a)/(b-a));
    return t*t*(3-2*t);
  }
  // Match terrain.js lattice interpolation exactly at the perimeter.
  function height(x,d) {
    const ix=clamp(x+X0,0,W-1.00001),iz=clamp(d+D0,0,H-1.00001);
    const i=ix|0,j=iz|0,u=ix-i,v=iz-j,p=j*W+i;
    const a=heights[p],b=heights[p+1],c=heights[p+W],e=heights[p+W+1];
    return (a+(b-a)*u)*(1-v)+(c+(e-c)*u)*v;
  }
  // A short table of gradients keeps the mountain deterministic across machines.
  const gradients = new Float32Array(65536);
  const random = randomStream(50181);
  for (let i = 0; i < gradients.length; ++i) gradients[i] = Math.cos(6.283185 * random());

  function noise(x, d) {
    const i = floor(x), j = floor(d);
    const u = x - i, v = d - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    const k = (i + j * 317) & 65535;
    const p = gradients[k] * u + gradients[(k + 5350) & 65535] * v;
    const q = gradients[(k + 1) & 65535] * (u - 1) + gradients[(k + 5351) & 65535] * v;
    const r = gradients[(k + 317) & 65535] * u + gradients[(k + 5667) & 65535] * (v - 1);
    const s = gradients[(k + 318) & 65535] * (u - 1) + gradients[(k + 5668) & 65535] * (v - 1);
    return (p + a * (q - p)) * (1 - b) + (r + a * (s - r)) * b;
  }

  function ridge(x, d) {
    return sqrt(x * x + d * d + 16900) + (abs(x) + abs(d)) * .088 - 55;
  }

  function river(d) {
    return -.364*(d-4370) + 255*Math.sin(d*.0026+.34)
      -132*Math.sin(d*.0048+.61) - 53*Math.sin(d*.0096-.38);
  }

  // Tilted, warped rock folds above a broad glacial trough. Hand-placed massifs
  // frame both ends of the run and leave openings onto two further ranges.
  function rangeHeight(x, d, boundary, spacing) {
    const far = smooth(3450, 8400, boundary);
    const reach = smooth(6900, 17200, boundary);
    const u = x + 270 * noise(x / 798, d / 1140) + (1 - reach) * 66 * noise(d / 278, x / 390);
    const v = d + 310 * noise(d / 1120, x / 1694) + (1 - reach) * 65 * noise(x / 420, d / 328);
    const folded = 1 - abs(noise(u / 2960, v / 3210));
    const background = -1790 + folded * folded * 1320 + 1560 * noise((u + v) / 4720, (v - u) / 5300)
      + min(1460, .131 * (boundary - 7300)) + 655 * noise(v / 7870, u / 5580);
    let h = -2025 + far * (background + 2025);
    if (v > 6770 && abs(u) < 10900) {
      // A wide headwall above the glacier. Its shoulders step down to the
      // right, leaving a view through the pass to the outermost range.
      const peaks = max(h,
        910 - ridge((u+1430)*.34, (v-11940+u*.21)*.73),
        705 - ridge((u-550)*.47, (v-11810+u*.12)*.66),
        380 - ridge((u-2820)*.41, (v-13100+u*.15)*.73),
        1620 - ridge((u-5150)*.37, (v-16320+u*.19)*.49),
        -200 - ridge((u+2010+v*.071)*.49, (v-9630-u*.31)*.57));
      h += (peaks-h) * smooth(6770, 8320, v) * smooth(10900, 7200, abs(u));
    }
    let trough = 0;
    if (far < 1) {
      // The three long spurs on the sunward side catch the last light at dawn.
      h = max(h,
        121 - ridge((u + 1840 + v * .47) * .79, (v - 430) * .39),
        -428 - ridge((u + 2910 - v * .23) * .57, (v - 1860) * .44),
        114 - ridge((u - 1890 - v * .33) * .79, (v - 1050) * .46),
        -37 - ridge((u - 1460 - v * .5) * .67, (v - 1620) * .67),
        -403 - ridge((u - 2650 + v * .15) * .48, (v - 2350) * .63),
        869 - ridge((u - 4970 + v * .12) * .64, (v - 6770) * .78),
        451 - ridge((u - 4860 - v * .04) * .35, (v - 5860) * .66),
        70 - ridge((u - 3820 + v * .16) * .48, (v - 7430) * .69),
        45 - ridge((u + 5920 - v * .23) * .52, (v - 4960) * .59),
        408 - ridge((u + 6590 - v * .37) * .48, (v - 6870) * .75),
        -741 - ridge((u + 2260 + v * .02) * .27, (v - 7620) * .63),
        -844 - ridge((u + 2460 - v * .05) * .39, (v - 4170) * .57),
        460 - ridge((u + 1170 - v * .39) * .74, (v + 3540) * .52),
        285 - ridge((u - 2540 - v * .32) * .51, (v + 4380) * .62)
      );
      // The valley steps down over glacial shelves to a much lower forest floor.
      if (v > 450 && abs(u) < 3800) {
        const bench = -865 - .34 * (v - 1800) - 174 * smooth(2960, 3830, v)
          - .089 * abs(u + .19 * v) + 93 * noise(u / 512, v / 618);
        const lip = max(bench, -1170 - ridge((u - 1110) * .33, (v - 3100) * .42));
        h += max(0, lip - h) * smooth(450, 1350, v) * smooth(3800, 2600, abs(u));
      }
      // Cut the U-shaped valley as a single, broad trough. The outlet curves
      // behind the left spur and hides the end of the forest in the distance.
      if (d>2800 && d<9030 && abs(x)<5500) {
        const centre = -.364*(d-4370)+255*Math.sin(d*.0026+.34);
        const width = 1540+446*smooth(3400,5910,d);
        const radius = abs(x-centre+96*noise(x/487,d/920))/width;
        const bed = -1410 - 406*smooth(2900,6330,d) - 164*smooth(6320,8520,d)
          + 285*radius*radius + 65*noise(u/613,v/962);
        trough = smooth(2800,4500,d)*smooth(9030,6310,d)*smooth(1.43,.51,radius);
        h += (bed-h)*trough;
      }
    }
    const ice = smooth(-1580, 150, h);
    let a = (u - v * .52) / 1280, b = (v + u * .52) / 1110;
    let relief = 0, amplitude = 516, frequency = 1125, weight = 1;
    // Eroded low places are comparatively smooth. The summits carry folded
    // ridges down to the scale of individual rock fins.
    while (frequency > spacing && frequency > 8) {
      const crest = .29 - abs(noise(a, b));
      // At the horizon the rings stretch radially. Fade the shortest
      // wavelengths there to keep single triangles off the skyline.
      const wide = reach * smooth(518, 80, frequency);
      relief += amplitude * weight * crest * (1 - .86 * wide);
      weight = clamp(.67 + crest * 1.4, .22, 1);
      const t = a * 1.79 - b * 1.04;
      b = b * 1.79 + a * 1.04 + 33.1;
      a = t - 12.9;
      amplitude *= .48;
      frequency *= .485;
    }
    h += 30 + (relief - 73) * (.303 + .74 * ice + .046 * far) * (1-.75*trough);
    if (trough > 0 && d > 3460 && d < 7980) {
      const bank = abs(x-river(d));
      const water = -1556 - .122*(d-3600);
      const flats = water + .069*bank + (38 + 21*noise(u/177,v/239))*smooth(154,654,bank);
      const terrace = max(flats, h);
      const channel = flats + (terrace-flats)*smooth(124,622,bank);
      h += (channel-h) * smooth(3460,4180,d) * smooth(7980,6700,d) * smooth(1240,784,bank);
    }
    if (boundary >= 1050) return h;
    // Extend the edge gradient before introducing the next spur. Softening the
    // edge profile as the slope runs out avoids extruded ridges at the joins.
    const px = clamp(x, -halfX, halfX), pd = midD + clamp(d - midD, -halfD, halfD);
    const sx = Math.sign(x - px), sd = Math.sign(d - pd);
    const perimeter = height(px, pd);
    const pitch = clamp(perimeter - height(px - sx * 30, pd - sd * 30), -32, 17);
    const profile = (height(px - 48 * sd, pd + 48 * sx) +
                     height(px + 48 * sd, pd - 48 * sx) + perimeter) / 3;
    const t = clamp(boundary / 60);
    const shoulder = perimeter + pitch * (2 - t) * t - .32;
    const variation = noise(x / 86, d / 126) + .36 * noise(d / 43, x / 28);
    const apron = profile - boundary * .57 + relief * smooth(0, 550, boundary) * .46;
    const roll = shoulder + (apron - shoulder) * smooth(16, 268 + 90 * variation, boundary)
      + smooth(0, 80, boundary) * 19 * variation;
    let join = roll + (h - roll) * smooth(43, 1050, boundary);
    // A side gully carries the shade of the east spur down to the lower bowl.
    if (x > halfX && x < halfX + 408) {
      const side = x - halfX;
      const arc = side + smooth(0, 42, side) * (variation*43 + 9*noise(x/62, d/39));
      const gully = smooth(18, 97, arc) * smooth(408, 157, side);
      const runout = d - side*.45 + 45*variation;
      join -= gully * smooth(455, 635, runout) * smooth(932, 765, runout) *
        (55 + 32*noise(d/104, x/67) + 23*noise(x/63, d/52));
    }
    return join;
  }

  // Concentric rectangular rings. The inverse lookup also allows rapid shadow
  // tests along the two sun directions at load time.
  function relief() {
    const half = 320, inner = 64, stride = 2 * half + 1;
    const radius = 20480, growth = 3.31, factor = radius / Math.expm1(growth);
    const positions = new Float32Array(stride * stride * 3);
    const normals = new Int16Array(stride * stride * 3);
    const illumination = new Int16Array(stride * stride * 3);
    const ringX = new Float32Array(half + 1), ringD = new Float32Array(half + 1);
    const worldX = new Float32Array(radius + 2), worldD = new Float32Array(radius + 2);
    for (let i = 0; i <= half; i++) {
      const f = max(0, (i - inner) / (half - inner));
      const metres = factor * Math.expm1(f * growth);
      ringX[i] = (halfX + metres) / max(i, inner);
      ringD[i] = (halfD + metres) / max(i, inner);
    }
    for (let i = 0; i < worldX.length; i++) {
      const r = inner + (half - inner) * Math.log1p(i / factor) / growth;
      worldX[i] = r / (i + halfX);
      worldD[i] = r / (i + halfD);
    }
    for (let j = -half; j <= half; j++) {
      for (let i = -half; i <= half; i++) {
        const k = 3 * ((j + half) * stride + i + half);
        const r = max(abs(i), abs(j)), x = ringX[r] * i, d = midD + ringD[r] * j;
        const boundary = max(abs(x) - halfX, abs(d - midD) - halfD);
        positions[k] = x;
        positions[k + 1] = r < inner ? height(x, d) : rangeHeight(x, d, boundary, ringX[r]);
        positions[k + 2] = -d;
      }
    }
    function occlusion(x, y, z, dx, up, sideways) {
      let shade = -1;
      // The shadow of the skiable ridge reaches the east apron. Trace that
      // shadow on the actual metre lattice to avoid losing narrow rock fins.
      const near = x > halfX && x < 1024 && z < 345 && z > -1660;
      for (let t = dx * 1.25; t < 7200 && y + up * t < 2200; t = near && t < 980 ? t+6 : t * 1.33 + dx) {
        const u = x - t, v = -z - midD - t * sideways;
        const dist = max(0, abs(u) - halfX, abs(v) - halfD) | 0;
        if (dist >= radius - 1) break;
        if (!dist && near) {
          shade = max(shade, (height(u, midD+v) - y - up*t) / (7 + t*.014));
          if (shade > 1) return 32767;
          continue;
        }
        const a = half + u * worldX[dist], b = half + v * worldD[dist];
        const i = a | 0, j = b | 0;
        const k = 3 * (j * stride + i) + 1;
        const low = positions[k] + (a - i) * (positions[k + 3] - positions[k]);
        const high = positions[k + 3 * stride] +
          (a - i) * (positions[k + 3 * stride + 3] - positions[k + 3 * stride]);
        const cover = low + (b - j) * (high - low) - (y + up * t);
        shade = max(shade, cover / (dx * .92 + t * .013));
        if (shade > 1) return 32767;
      }
      return shade * 32767;
    }
    const row = stride * 3;
    for (let j = -half; j <= half; j++) {
      for (let i = -half; i <= half; i++) {
        const ring = max(abs(i), abs(j));
        if (ring < inner) continue;
        const k = 3 * ((j + half) * stride + i + half);
        const w = i === -half ? k : k - 3, e = i === half ? k : k + 3;
        const n = j === -half ? k : k - row, s = j === half ? k : k + row;
        const x = positions[k], y = positions[k + 1], z = positions[k + 2];
        const ax = positions[e] - positions[w], ay = positions[e+1] - positions[w+1], az = positions[e+2] - positions[w+2];
        const bx = positions[s] - positions[n], by = positions[s+1] - positions[n+1], bz = positions[s+2] - positions[n+2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const scale = 32767 / sqrt(nx * nx + ny * ny + nz * nz);
        normals[k] = nx * scale; normals[k+1] = ny * scale; normals[k+2] = nz * scale;
        const dx = ringX[ring];
        illumination[k] = occlusion(x, y, z, dx, -daySun.y/daySun.x, -daySun.z/daySun.x);
        illumination[k+1] = occlusion(x, y, z, dx, -dawnSun.y/dawnSun.x, -dawnSun.z/dawnSun.x);
        const curve = (4 * y - positions[w+1] - positions[e+1] - positions[s+1] - positions[n+1]) / dx;
        illumination[k+2] = clamp(curve * .34, -1, 1) * 32767;
      }
    }

    const peaks=[];
    for (let k = row; k < positions.length - row; k += 3) {
      const x = positions[k], y = positions[k + 1], z = positions[k + 2];
      if (y < -70 || abs(x) > 9800 || abs(z) > 13700) continue;
      if (max(abs(x),abs(z)) > 7800 && y < 468) continue;
      if (y < positions[k - 2] || y < positions[k + 4] ||
          y < positions[k + 1 - row] || y < positions[k + 1 + row]) continue;
      peaks.push({ x, y, z });
    }
    // The outermost field tiles change resolution with the camera. Tuck each
    // range mesh one ring under that edge to seal even deep concavities at
    // grazing incidence. Keep these vertices at their true heights until the
    // visibility sweeps and summit search have finished.
    for (let j = -inner+1; j < inner; j++) {
      for (let i = -inner+1; i < inner; i++) {
        const ring = max(abs(i), abs(j));
        if (ring < inner-2) continue;
        const k = 3*((j+half)*stride+i+half);
        positions[k+1] -= 12;
        normals[k+1] = 32767;
      }
    }
    // In low-angle shots the nearest side ridges break the sky just behind
    // the skis. Resample both knife edges at higher resolution. Snap the
    // outside row to the coarse vertices so its silhouette remains sealed.
    const crests=[];
    // Ring spacing is wider across the spur than along its crest.
    const left = 128, right = 160, extent = 46, across = 3, along = 2;
    for (const start of [-right,left]) {
      const w = (right-left)*across, h = 2*extent*along, span = w+1;
      const count = (w+1)*(h+1);
      const points = new Float32Array(count*3), faces = new Int16Array(count*3);
      const light = new Int16Array(count*3), triangles = new Uint16Array(6*w*h);
      const line = 3*span;
      for (let j=0;j<=h;j++) for (let i=0;i<=w;i++) {
        const edge = min(i,w-i,j,h-j);
        const u = edge ? i/across : Math.round(i/across);
        const v = edge ? j/along : Math.round(j/along);
        const ix = start+floor(u), iz = floor(v)-extent;
        const k=3*((iz+half)*stride+ix+half), dst=3*(j*span+i);
        const a=u-floor(u), b=v-floor(v);
        for(let q=0;q<3;q++){
          const s=k+q;
          points[dst+q]=((1-a)*positions[s]+a*positions[s+3])*(1-b)+
            ((1-a)*positions[s+row]+a*positions[s+row+3])*b;
          faces[dst+q]=normals[s];
          light[dst+q]=((1-a)*illumination[s]+a*illumination[s+3])*(1-b)+
            ((1-a)*illumination[s+row]+a*illumination[s+row+3])*b;
        }
        if(edge){
          const x=points[dst],d=-points[dst+2], boundary=abs(x)-halfX;
          const y=rangeHeight(x,d,boundary,ringX[abs(ix)]/along);
          points[dst+1]+=smooth(0,5,edge)*(y-points[dst+1]);
        }
        if(i<w&&j<h){
          const index=6*(j*w+i),o=dst/3;
          triangles[index]=o;triangles[index+1]=o+1;triangles[index+2]=o+span;
          triangles[index+3]=o+span;triangles[index+4]=o+1;triangles[index+5]=o+span+1;
        }
      }
      for(let j=1;j<h;j++)for(let i=1;i<w;i++){
        const k=3*(j*span+i);
        const ax=points[k+3]-points[k-3],ay=points[k+4]-points[k-2],az=points[k+5]-points[k-1];
        const bx=points[k+line]-points[k-line],by=points[k+line+1]-points[k-line+1],bz=points[k+line+2]-points[k-line+2];
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        const scale=32767/max(.001,sqrt(nx*nx+ny*ny+nz*nz));
        faces[k]=nx*scale;faces[k+1]=ny*scale;faces[k+2]=nz*scale;
      }

      crests.push({points,faces,light,triangles});
    }
    return {positions,normals,illumination,worldX,worldD,half,halfX,halfD,midD,stride,
      peaks,crests,left,right,extent,inner};
  }
  // Project each persistent cloud bank along the sun vector. Only the broad
  // masses block the light, so we can keep the average shadow with the forest.
  function valleyShade(x, y, d, sun, warp) {
    let shade=0;
    for(let j=0;j<inversionCells.length;j++){
      const c=inversionCells[j];
      if(y>c[1])continue;
      const distance=(c[1]-y)/sun.y;
      const v=(d-distance*sun.z-c[2])/c[5];
      if(v>1.55||v< -1.55)continue;
      const u=(x+distance*sun.x-c[0])/(c[3]+.75*c[4]);
      const r=u*u+v*v;
      if(r>=2.32)continue;
      const amount=smooth(1.87,.02,r+.531*warp)*c[6]*.592;
      shade+=(1-shade)*amount;
    }
    return 255*shade;
  }

  // Find the little gullies which feed the glacial trough. Spread runoff
  // between downhill neighbours in elevation order. It gathers on the
  // concave sides of the foothills and leaves dark fingers of trees on ribs.
  function habitat(altitude) {
    const w = groveWidth/2, h = groveDepth/2, cell = 2*treeStep;
    const land = new Float32Array(w*h), flow = new Float32Array(w*h);
    const heads = new Int32Array(4600).fill(-1), next = new Int32Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=i+j*w;
      const y=altitude((i-w/2)*cell,900+j*cell);
      land[k]=y;
      if(i===0||i===w-1||j===0||j===h-1||y>25)continue;
      const z=clamp(33-floor(y),0,heads.length-1);
      next[k]=heads[z];heads[z]=k;
    }
    for(let z=0;z<heads.length;z++)for(let k=heads[z];k!==-1;k=next[k]){
      const curl=noise((k%w)*.31,(k/w|0)*.31)*.36;
      const across=land[k-1]-land[k+1],along=land[k-w]-land[k+w];
      const x=across+curl*along, d=along-curl*across;
      const u=abs(x),v=abs(d);
      if(max(u,v)<.3)continue;
      const dx=Math.sign(x),dy=Math.sign(d)*w;
      const straight=k+(u>v?dx:dy),diagonal=k+dx+dy;
      const split=min(u,v)/max(u,v),mass=1+.897*flow[k];
      if(land[straight]<land[k])flow[straight]+=mass*(1-split);
      if(land[diagonal]<land[k])flow[diagonal]+=mass*split;
    }
    const texture=new Uint8Array(groveWidth*groveDepth*4);
    for(let j=1;j<h-1;j++){
      const d=900+j*cell,axis=river(d);
      const channel=smooth(3510,4150,d)*smooth(7850,6760,d);
      for(let i=1;i<w-1;i++){
        const x=(i-w/2)*cell,k=i+j*w,y=land[k];
        if(y>-614)continue;
        const dx=(land[k-1]-land[k+1])/(2*cell);
        const dd=(land[k-w]-land[k+w])/(2*cell);
        const slope=dx*dx+dd*dd;
        const sum=flow[k-1]+flow[k+1]+flow[k-w]+flow[k+w];
        const diag=flow[k-1-w]+flow[k+1-w]+flow[k-1+w]+flow[k+1+w];
        const water=smooth(8.4,18.7,.306*flow[k]+.137*sum+.0365*diag)*smooth(.043,.177,slope);
        const pocket=noise(d/219,x/194);
        const warp=noise(x/289,d/354),far=smooth(2810,5080,d);
        const margin=smooth(961,1155,-y+148*warp+102*pocket+206*far);
        const cones=noise((d+.166*x+61*warp)/91,x/576);
        const fingers=noise((x-.134*d+75*warp)/83,d/661);
        const bands=(cones*abs(dx)+fingers*abs(dd))/(.09+abs(dx)+abs(dd));
        const scatter=noise(x/512,d/796)+.51*pocket+.25*noise(x/51,d/76)+.67*bands;
        const timber=smooth(-.223,.118,scatter)*margin*smooth(1.92,.463,slope);
        const fan=channel*smooth(183+106*pocket,43,abs(x-axis));
        const density=timber*(1-water*.923)*(1-fan);
        const p=8*(j*groveWidth+i);
        if(d>3370 && d<8420 && y< -1140) {
          texture[p]=valleyShade(x,y,d,daySun,pocket);
          texture[p+1]=valleyShade(x,y,d,dawnSun,pocket);
        }
        texture[p+2]=255*density;
        texture[p+3]=255*water;
      }
    }
    // Interpolate the stand map to the finer spacing of the tree shadows.
    const row=4*groveWidth;
    for(let j=0;j<groveDepth-1;j+=2)for(let i=0;i<groveWidth-2;i+=2){
      const p=j*row+i*4;
      for(let k=p;k<=p+3;k++)texture[k+4]=(texture[k]+texture[k+8])>>1;
    }
    for(let j=0;j<groveDepth-2;j+=2)for(let i=0;i<groveWidth;i++){
      const p=j*row+i*4;
      for(let k=p;k<=p+3;k++)texture[k+row]=(texture[k]+texture[k+2*row])>>1;
    }
    return texture;
  }

  // At the tree line the firs occupy only a few pixels. Place each tree on its
  // actual slope triangle and stamp the shadow into the valley snow once.

  function woodland({positions,normals,illumination,stride},altitude){
    const N = groveWidth, step = treeStep;
    const exposure = habitat(altitude);
    const random = randomStream(7418), trees = [], canopy = [];
    const row = stride * 3;
    function shadowStroke(u, v, h, sun, channel) {
      const reach = -h * sun.x / (step * sun.y);
      for (let s = -1; s <= reach; ++s) {
        const index = 4 * ((v + floor(-s * sun.z / sun.x)) * N + u + s) + channel;
        const ink = s === -1 ? 55 : s === 0 ? 193 : floor(118 - 53 * s / reach);
        exposure[index] = max(exposure[index], ink);
        exposure[index+4*N] = max(exposure[index+4*N], ink >> 2);
        exposure[index-4*N] = max(exposure[index-4*N], ink >> 2);
      }
    }
    for (let j = 1; j < stride-1; j++) {
      for (let i = 1; i < stride-1; i++) {
        const k = row * j + i * 3;
        const x = positions[k], y = positions[k+1], d = -positions[k+2];
        if (abs(x) > 2880 || d < 1480 || d > 5870 || y > -744 || normals[k+1] < 17700) continue;
        const f=4*(floor(x/step+N/2)+N*floor((d-900)/step));
        const density=exposure[f+2]/255;
        if (density < .019) continue;
        const area = abs((positions[k+3] - x) * (positions[k+row+2] + d) -
                         (positions[k+row] - x) * (positions[k+5] + d));
        const distance=sqrt(x*x+d*d);
        const count = floor(random() + (.0098 * density * area * smooth(6050,2970,distance)));
        for (let n = 0; n < count; ++n) {
          let a = random(), b = random(), c = k;
          const se = k + 3 + row;
          if (a + b > 1) { a = 1 - a; b = 1 - b; c = se; }
          const tx = positions[c] * (1-a-b) + a * positions[k+3] + b * positions[k+row];
          const ty = positions[c+1] * (1-a-b) + a * positions[k+4] + b * positions[k+row+1];
          const tz = positions[c+2] * (1-a-b) + a * positions[k+5] + b * positions[k+row+2];
          const h = 5.7 + random() * 8.6 + density * 5.8;
          trees.push(tx, ty, tz);
          const width = h * (.132 + .085 * random()), tone = .3 * random();
          canopy.push(h, width, tone + (illumination[k] < 0 ? .67 : .12),
            tone + (illumination[k+1] < 0 ? .63 : .09));
          const u = floor(tx / step + N / 2), v = floor((-tz - 900) / step);
          shadowStroke(u, v, h, daySun, 0);
          shadowStroke(u, v, h, dawnSun, 1);
        }
      }
    }

    return {exposure, trees:new Float32Array(trees), canopy:new Float32Array(canopy)};
  }
  // A periodic noise atlas. Filtering all four channels together keeps tiny
  // snowfields and tree cover from flickering on a moving horizon.
  function weatherMap() {
    const N = 512;
    const bytes = new Uint8Array(N * N * 4);
    const random = randomStream(7033);
    const fields = [];
    for (let n = 4; n <= N; n *= 2) {
      const layer = new Float32Array(n * n);
      for (let i = 0; i < n * n; ++i) layer[i] = random() - .5;
      fields.push(layer);
    }
    for (let j = 0; j < N; ++j) {
      for (let i = 0; i < N; ++i) {
        const k = (j * N + i) * 4;
        let sum = 0, dx = 0, dy = 0;
        for (let layer = 0, n = 4, amplitude = 1; n <= N; n *= 2, layer++, amplitude *= .605) {
          const grid = fields[layer], x = i * n / N, y = j * n / N;
          const a = floor(x), b = floor(y), u = x - a, v = y - b;
          const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
          const p = grid[b * n + a], q = grid[b * n + ((a + 1) % n)];
          const r = grid[((b+1) % n) * n + a], w = grid[((b+1) % n) * n + ((a+1) % n)];
          sum += amplitude * ((p + (q - p) * s) * (1 - t) + (r + (w - r) * s) * t);
          dx += amplitude * n * 6 * u * (1 - u) * ((q-p) * (1-t) + (w-r) * t);
          dy += amplitude * n * 6 * v * (1 - v) * ((r-p) * (1-s) + (w-q) * s);
        }
        bytes[k] = 255 * clamp(.5 + dx * .018);
        bytes[k+1] = 255 * clamp(.5 + dy * .018);
        bytes[k+2] = 255 * clamp(.5 + sum * .84);
        bytes[k+3] = 255 * random();
      }
    }

    return bytes;
  }
  // A small periodic density field. Its gradient rides in the other three
  // channels so the tops of the billows can catch the same light as the peaks.
  function vapourMap() {
    const n=64, layer=n*n, size=layer*n;
    const field=new Float32Array(size);
    const rnd=randomStream(49823);
    for(let grid=4,weight=.777;grid<=n;grid*=2,weight*=.571){
      const m=grid-1, slab=grid*grid;
      const cells=new Float32Array(slab*grid);
      for(let i=0;i<cells.length;i++)cells[i]=rnd()-.5;
      const t=new Float32Array(n);
      for(let i=0;i<n;i++){
        const q=i*grid/n-floor(i*grid/n);
        t[i]=q*q*(3-2*q);
      }
      for(let k=0;k<n;k++)for(let j=0;j<n;j++){
        const z=floor(k*grid/n),y=floor(j*grid/n);
        const s=z*slab,b=((z+1)&m)*slab,v=y*grid,w=((y+1)&m)*grid;
        const a=(1-t[k])*(1-t[j]),c=(1-t[k])*t[j];
        const d=t[k]*(1-t[j]),e=t[k]*t[j];
        const offset=k*layer+j*n;
        for(let i=0;i<n;i++){
          const x=floor(i*grid/n),u=(x+1)&m;
          const left=a*cells[s+v+x]+c*cells[s+w+x]+d*cells[b+v+x]+e*cells[b+w+x];
          const right=a*cells[s+v+u]+c*cells[s+w+u]+d*cells[b+v+u]+e*cells[b+w+u];
          field[offset+i]+=weight*(left+(right-left)*t[i]);
        }
      }
    }
    const bytes=new Uint8Array(size*4);
    const at=(x,y,z)=>field[(x&63)+(y&63)*n+(z&63)*layer];
    for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const p=4*(z*layer+y*n+x);
      bytes[p]=255*clamp(.5+at(x,y,z));
      bytes[p+1]=255*clamp(.5+1.4*(at(x-1,y,z)-at(x+1,y,z)));
      bytes[p+2]=255*clamp(.5+1.4*(at(x,y-1,z)-at(x,y+1,z)));
      bytes[p+3]=255*clamp(.5+1.4*(at(x,y,z-1)-at(x,y,z+1)));
    }

    return bytes;
  }
  const sheet=relief();
  return {...sheet, ...woodland(sheet,gridSampler(sheet)), climate:weatherMap(), vapour:vapourMap()};

}
