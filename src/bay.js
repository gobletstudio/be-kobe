import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { randomize } from './surfaces.js'
import { makeClouds } from './clouds.js'
import { makeLunar } from './lunar.js'
function sunlight() {
  return {
    uDawn: { value: 0 },
    uDay: { value: 1 },
    uSun: { value: new T.Vector3() },
    uDusk: { value: 0 },
    uNight: { value: 0 },
    uHaze: { value: new T.Color() },
  }
}
function light(unis, phase) {
  unis.uDawn.value = phase.dawn
  unis.uSun.value.copy(phase.direction)
  unis.uDay.value = phase.day
  unis.uDusk.value = phase.dusk
  unis.uNight.value = phase.night
  unis.uHaze.value.copy(phase.haze)
}

// Repeatable small eddies. Each channel has its own phases so that the
// two sky coordinates do not kink along the same contours.
function eddies() {
  const n = 256,
    r = randomize(741)
  const pixel = new Uint8Array(n * n * 2)
  const base = Float32Array.from(pixel, () => r() - 0.5)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      for (let c = 0; c < 2; c++) {
        const at = (x, y) => base[((x & 255) + (y & 255) * 256) * 2 + c]
        let v = 0
        for (let s = 16; s >= 1; s /= 2) {
          let i = x - (x % s),
            j = y - (y % s)
          let u = (x % s) / s,
            w = (y % s) / s
          u *= u * (3 - 2 * u)
          w *= w * (3 - 2 * w)
          const a = at(i, j) * (1 - u) + at(i + s, j) * u
          const b = at(i, j + s) * (1 - u) + at(i + s, j + s) * u
          v += ((1 - w) * a + w * b) * Math.pow(s, 0.62)
        }
        pixel[(y * n + x) * 2 + c] = Math.min(255, Math.max(0, 127 + 21 * v))
      }
  const t = new T.DataTexture(pixel, n, n, T.RGFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}

export function addSky(scene, renderer, lite) {
  const clouds = makeClouds(renderer, lite),
    lunar = makeLunar()
  const sky = new T.Mesh(
    new T.SphereGeometry(995, 56, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        ...sunlight(),
        clouds: { value: clouds },
        flow: { value: eddies() },
        lunar: { value: lunar },
        time: { value: 0 },
      },
      vertexShader: `varying vec3 ray;
 void main(){ray=position;vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `
 uniform sampler2D clouds,lunar,flow;
 uniform vec3 uSun,uHaze;
 uniform float uDay,uDusk,uNight,uDawn;
 float specks(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
 uniform float time;
 varying vec3 ray;
 // atan wraps horizontally. Explicit LOD avoids a line at the meridian.
 vec4 layer(vec3 q,float turn,float lod){
    q=normalize(q);
    float a=atan(q.x,-q.z)+turn;
    vec2 st=vec2(.5+a*.15915494,asin(clamp(q.y,0.,1.))*.63661977);
    return textureLod(clouds,st,lod);
 }
 void main(){
 vec3 d=normalize(ray);
 float up=clamp(d.y,0.,1.);
 float cone=max(0.,dot(uSun,d));
 float glow=pow(cone,6.);
 float edge=1.-smoothstep(0.,.6,up);
 float low=1.-smoothstep(-.045,.48,up);
 float nearLight=pow(cone,9.);
 float twilight=1.-smoothstep(-.10,.087,uSun.y);
 // Wind shear is strongest overhead. Distort the direction in Cartesian
 // coordinates to keep the cloud cover continuous at the zenith and the seam.
 vec3 wind=sin(d.zxy*11.+d.yzx*5.+time*vec3(.14,.12,.087));
 wind+=.28*sin(d.xyz*33.+d.zxy*19.-time*.26);
 vec3 q=d+wind*vec3(.006,.0038,.007)+vec3(.073,0.,-.042)*up*sin(time*.036);
 float lod=max(.36,log2(max(.01,length(fwidth(d))*310.)));
 float rot=time*.0049;
 mat2 drift=mat2(cos(rot),sin(rot),-sin(rot),cos(rot));
 vec2 f=drift*q.xz/(1.+up);
 vec2 swirl=texture2D(flow,f*3.83+time*.0026).rg-.5;
 swirl+=.36*(texture2D(flow,f*11.7-time*.0041).rg-.5);
 q+=vec3(swirl.x,swirl.y,.64*swirl.x-.36*swirl.y)*(.010+up*.024);
 vec4 bank=layer(q,time*.0049+1.56,lod);
 float veil=layer(d+.01*wind,time*.0024-.6,lod+.45).a;
 float side=dot(vec2(-d.z,d.x),uSun.xz);
 float c=mix(bank.r,smoothstep(.155,.795,bank.r),.805);
 float lit=clamp(mix(bank.g,bank.b,.5+.49*side)/max(.035,bank.r),0.,1.);
 float silver=clamp(4.*c*(1.-c),0.,1.);
 float rim=silver*(.63+.37*lit)+.17*c*smoothstep(.52,.96,lit);
 float scattered=.117*veil;
 vec3 clearBlue=mix(vec3(.401,.707,.962),vec3(.073,.437,.90),smoothstep(.0,.25,up));
 clearBlue=mix(clearBlue,vec3(.006,.074,.367),smoothstep(.12,.8,up));
 clearBlue+=vec3(.18,.12,.066)*glow;
 vec3 dayCloud=mix(vec3(.203,.358,.554),vec3(.986,.997,1.),smoothstep(.009,1.,lit));
 dayCloud+=vec3(.125,.11,.087)*rim;
 dayCloud=mix(dayCloud,vec3(.85,.907,.99),.35*(1.-smoothstep(.04,.24,up)));
 vec3 daySky=mix(mix(clearBlue,vec3(.89,.95,1.),scattered),dayCloud,c);
 // Rose and apricot at dawn, lavender and amber at sunset.
 vec3 zenith=mix(vec3(.048,.05,.222),vec3(.046,.19,.424),uDawn);
 vec3 middle=mix(vec3(.46,.076,.13),vec3(.38,.236,.47),uDawn);
 vec3 belt=mix(vec3(.866,.132,.041),vec3(.981,.364,.20),uDawn);
 vec3 evening=mix(zenith,middle,pow(low,1.7));
 evening=mix(evening,belt,exp(-up*12.)*.89);
 evening+=vec3(.29,.12,.052)*nearLight*low;
 vec3 shadow=mix(vec3(.06,.035,.145),vec3(.28,.085,.17),edge);
 shadow=mix(shadow,shadow*vec3(.74,1.56,1.42)+vec3(.065,.049,.088),uDawn);
 vec3 fireCloud=mix(vec3(.961,.188,.043),vec3(1.,.491,.363),uDawn);
 float fireFill=-.035+.32*low+.19*nearLight+.52*lit-.36*twilight;
 vec3 shadedCloud=mix(shadow,fireCloud,clamp(fireFill,0.,1.));
 evening=mix(evening,fireCloud,veil*(.12+.25*nearLight));
 evening=mix(evening,shadedCloud,c*.99);
 evening+=mix(vec3(.96,.368,.053),vec3(1.,.56,.334),uDawn)*rim*(.08+.775*nearLight)*(.45+.63*edge);
 evening+=vec3(.272,.091,.016)*pow(cone,34.);
 evening*=1.-twilight*.54;
 float moon=distance(d,-uSun);
 float moonlight=exp(-moon*3.6);
 vec3 night=mix(vec3(.0013,.0027,.018),vec3(.035,.057,.157),edge*edge*edge);
 night+=vec3(.043,.006,.031)*edge*smoothstep(.3,.95,cone);
 night+=vec3(.021,.037,.092)*moonlight;
 night+=vec3(.014,.022,.054)*(.36*veil+c*(.23+.52*lit)+rim*(.64+1.98*moonlight));
 // Stable, scattered stars with a faint warm/cool variation.
 vec2 sp=d.xz*(172./(1.+up*.82));
 float flux=specks(sp);
 vec2 ds=abs(fract(sp)-.19-.62*vec2(specks(sp+3.),specks(sp-6.)));
 float star=step(.981,flux)*(1.-smoothstep(.02,.171,length(ds)))*(.07+.92*smoothstep(.981,1.,flux));
 if(flux>.999)star+=exp(-23.*min(ds.x,ds.y)-7.*length(ds));
 night+=mix(vec3(.46,.66,1.),vec3(1.,.77,.57),specks(sp+13.))*.64*star*(1.-c)*smoothstep(.035,.234,up)*(.81+.19*sin(time*1.65+flux*3000.));
 vec3 color=mix(night,daySky,uDay);
 color=mix(color,evening,uDusk*.982);
 color=mix(color,uHaze,.48*(1.-smoothstep(-.012,.048,up)));
 float sep=distance(d,uSun);
 float size=.013+mix(.017,.013,uDawn)*uDusk;
 float sunVisible=smoothstep(-size-.008,.018,uSun.y);
 float lens=1.-smoothstep(size-.001,size+.001,sep);
 float horizon=smoothstep(-.003,.003,d.y);
 vec3 fire=mix(vec3(1.,.95,.82),mix(vec3(1.,.315,.033),vec3(1.,.59,.217),uDawn),uDusk);
 float scatter=.14*glow+.43*exp(-sep*12.)+.64*exp(-sep*49.);
 color+=fire*sunVisible*scatter*(1.-c*.63)*(1.-.56*uDawn*uDusk);
 color*=1.-uDawn*uDusk*.22*exp(-8.*sep);
 color+=fire*sunVisible*exp(-sep*5.8-abs(d.y-uSun.y)*218.)*uDusk*.157;
 vec3 white=mix(vec3(1.,.943,.39),vec3(1.,.996,.724),smoothstep(-.022,.047,d.y));
 color=mix(color,white,lens*horizon*(1.-.7*c));
 if(uNight>.0){
   vec3 pole=-uSun;
   vec3 right=normalize(cross(pole,vec3(0.,1.,0.)));
   vec2 pos=vec2(dot(d,right),dot(d,cross(right,pole)))/.0188;
   float radius=length(pos);
   float edgeWidth=clamp(fwidth(radius)*.66,.008,.15);
   vec3 ice=vec3(.59,.805,1.);
   float humidity=.76+.25*c;
   color+=uNight*ice*humidity*(.096*exp(-moon*11.)+.36*exp(-moon*49.)+.065*exp(-abs(moon-.019)*220.));
   if(moon<.0225){
    vec3 n=normalize(vec3(pos,sqrt(max(.00001,1.-dot(pos,pos)))));
    float albedo=textureLod(lunar,pos*.5+.5,clamp(log2(158.*edgeWidth),0.,5.)).r;
    float phase=max(.0,dot(n,normalize(vec3(-.31,.185,.926))));
    float rock=max(.12,albedo*1.08-.075);
    vec3 face=rock*vec3(1.035,1.067,1.128)*(.26+.69*pow(phase,.55))+.03*ice;
    color=mix(color,face,uNight*(1.-smoothstep(1.-edgeWidth,1.+edgeWidth,radius))*(1.-.38*c));
   }
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sky.renderOrder = 990
  sky.frustumCulled = false
  scene.add(sky)
  return (t, phase) => {
    sky.material.uniforms.time.value = t
    light(sky.material.uniforms, phase)
  }
}
function normals() {
  const m = 256,
    d = new Uint8Array(m * m * 4),
    r = randomize(874),
    v = new Float32Array(m * m)
  for (let i = 0; i < v.length; i++) v[i] = r()
  function h(x, y, s) {
    return v[((x + s) & 255) + ((y & 255) << 8)]
  }
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      let u = 0,
        w = 0
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          let p = h(x + i, y + j, 0) * Math.exp(-(i * i + j * j) * 0.47)
          u += p * i
          w += p * j
        }
      let n = (y * m + x) * 4
      d[n] = T.MathUtils.clamp(127 + u * 98, 0, 255)
      d[n + 1] = T.MathUtils.clamp(127 + w * 98, 0, 255)
      d[n + 2] = v[y * m + x] * 255
      d[n + 3] = 255
    }
  let t = new T.DataTexture(d, m, m)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 1
  t.needsUpdate = true
  return t
}
export function addBay(scene, lite) {
  const water = new Water(new T.PlaneGeometry(2800, 2800), {
    textureWidth: lite ? 384 : 896,
    textureHeight: lite ? 224 : 504,
    waterNormals: normals(),
    clipBias: 0.002,
    alpha: 1,
  })
  water.rotation.x = -Math.PI / 2
  water.position.y = -1.1
  const mat = water.material
  mat.fragmentShader = `
 uniform sampler2D mirrorSampler,normalSampler;
 uniform float time;
 uniform vec3 eye,uSun,uHaze;
 uniform float uDay,uDusk,uNight,uDawn;

 varying vec4 mirrorCoord;
 varying vec4 worldPosition;
 void main(){
 vec2 p=worldPosition.xz;
 vec3 v=eye-worldPosition.xyz;
 float dist=length(v);
 v/=dist;
 vec2 t=time*vec2(-.026,.036);
 p+=vec2(sin(p.y*2.07+p.x*.9+.34*time),cos(1.49*p.x-.55*p.y-.28*time))*.108;
 vec3 a=texture2D(normalSampler,p*vec2(.041,.082)+t*.19).rgb;
 vec3 b=texture2D(normalSampler,p*vec2(.115,.18)-t*.65).rgb;
 vec3 c=texture2D(normalSampler,p*.015+vec2(.006,.009)*time).rgb;
 vec3 ripple=texture2D(normalSampler,p*vec2(.041,.021)+t*.17).rgb;
 vec2 q=(a.xy-.5)*.475+(b.xy-.5)*.38+(c.xy-.5)*.28;
 q+=.18*(ripple.xy-.5);q.y+=sin(p.y*3.5+time*1.85+p.x*.56)*.018+sin(p.x*14.+time*3.+c.x*12.)*.066;

 vec3 n=normalize(vec3(q.x,.96,q.y));
 vec2 coord=mirrorCoord.xy/mirrorCoord.w;
 coord+=vec2(q.x*.072,q.y*.168)*clamp(55./dist,.12,1.);
 vec3 reflection=texture2D(mirrorSampler,clamp(coord,.001,.999)).rgb;
 float f=clamp(dot(n,v),0.,1.);
 float fresnel=.15+.51*pow(1.-f,5.);
 vec3 water=mix(vec3(.003,.078,.14),vec3(.014,.235,.288),.20+.22*c.y+.28*q.y);
 water*=mix(vec3(.016,.056,.132),vec3(1.),uDay);
 vec3 color=mix(water,reflection*mix(vec3(.46,.71,.89),vec3(.97,.84,.91),max(uDusk,uNight)),fresnel);
 color+=vec3(.06,.096,.125)*max(0.,q.y)*(.11+uDay*.89);
 float speck=pow(clamp(.38+ripple.x*.36+(b.z-.5)*.65+q.y*1.38,0.,1.),17.);
 vec3 l=mix(uSun,-uSun,step(.7,uNight));
 float gloss=pow(max(0.,dot(normalize(v.xz),-normalize(l.xz))),38.);
 vec3 flash=mix(mix(vec3(1.,.97,.84),vec3(1.,.42,.105),uDusk),vec3(.38,.54,.92),uNight);
 float sunSpec=pow(max(0.,dot(reflect(-l,n),v)),166.);
 float dayLum=.10+.9*max(uDay,uDusk);
 float surf=smoothstep(-.031,.034,uSun.y);
 float sunStrength=mix(surf,.22,smoothstep(.7,1.,uNight));
 color+=sunStrength*flash*(1.-.46*uDusk)*(speck*(.043+gloss*(1.9+2.6*uDusk))+sunSpec*3.+gloss*uDusk*(.069+.22*b.x))*dayLum;

 vec3 offshore=mix(vec3(.012,.034,.067),vec3(.058,.24,.409),uDay);
 offshore=mix(offshore,vec3(.258,.154,.214),uDusk*.85);
 vec3 seaFar=mix(offshore,reflection,.28);
 color=mix(color,seaFar,smoothstep(165.,870.,dist)*.82);
 // The glitter path follows the sun horizontally. Capillary ripples
 // break it into staggered dashes that spread out towards the camera.
 float az=dot(normalize(-v.xz),normalize(uSun.xz));
 float lean=normalize(v.xz).y*uSun.x-normalize(v.xz).x*uSun.z;
 float width=.026+.14*clamp(v.y*2.2,0.,1.);
 float wander=.12*q.x+.10*q.y+.014*sin(worldPosition.z*5.+1.74*time);
 float slope=(lean+wander)/width;
 float shine=exp(-slope*slope)*smoothstep(.76,.99,az);
 float sunOnWater=surf*uDusk*(1.-.35*smoothstep(90.,480.,dist));
 float bright=smoothstep(.42,.68,.5*q.x+.27*q.y+.49*b.z+.26*ripple.y+.06*c.x);
 float skyFire=pow(max(az,0.),8.);
 vec3 seaTint=mix(vec3(.047,.023,.084),vec3(.014,.078,.17),uDawn);
 vec3 crest=mix(vec3(.54,.073,.018),vec3(.37,.179,.237),uDawn);
 vec3 sunsetTint=mix(seaTint,crest,skyFire*.82);
 color=mix(color,sunsetTint*(.53+.78*b.y),uDusk*(.43+.24*bright));
 vec3 molten=mix(vec3(1.,.23,.013),vec3(1.,.54,.242),uDawn);
 color+=molten*skyFire*sunOnWater*(.096+.16*q.x+.1*b.z);
 float streak=smoothstep(.28,.77,bright+.19*sin(54.*p.y+q.x*18.+time*1.2));
 color+=sunOnWater*shine*(molten*(.13+streak*1.63)+vec3(1.,.85,.51)*pow(streak,3.)*1.55);

 // Only the depth-tested planar reflection can contribute firework light.
 if(uNight>.0){
  float k=.28+.62*bright;
  color+=reflection*smoothstep(.42,.92,max(max(reflection.r,reflection.g),reflection.b))*.24*k*uNight;
  color+=vec3(.18,.34,.68)*uNight*pow(gloss,4.)*k*(.08+bright*.19);
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`
    .replaceAll('pow(to.x/17.,2.)', 'to.x*to.x/289.')
    .replaceAll('pow(to.y/3.38,2.)', 'to.y*to.y/11.4244')
  Object.assign(mat.uniforms, sunlight())
  scene.add(water)
  const draw = water.onBeforeRender
  let prev = -10,
    lastSun = new T.Vector3(),
    cam = new T.Vector3(),
    dir = new T.Quaternion()
  water.onBeforeRender = function (r, s, c, ...rest) {
    let now = mat.uniforms.time.value
    if (
      lastSun.distanceToSquared(mat.uniforms.uSun.value) < 0.000009 &&
      now >= prev &&
      now - prev < (mat.uniforms.uNight.value > 0.82 ? 0.048 : 0.13) &&
      cam.distanceToSquared(c.position) < 0.0015 &&
      dir.angleTo(c.quaternion) < 0.0035
    )
      return
    prev = now
    lastSun.copy(mat.uniforms.uSun.value)
    cam.copy(c.position)
    dir.copy(c.quaternion)
    draw.call(this, r, s, c, ...rest)
  }
  return (t, phase) => {
    light(mat.uniforms, phase)
    mat.uniforms.time.value = t
  }
}
export function horizon(scene) {
  const rng = randomize(12),
    layers = []
  for (let layer = 0; layer < 4; layer++) {
    const points = [],
      cols = [],
      idx = [],
      N = 1070,
      radius = 742 - layer * 75
    const stripe = 6
    const base = new T.Color([0x718e9e, 0x5f7986, 0x465f69, 0x395444][layer]),
      sea = new T.Color([0xaccbe2, 0x8cbbd6, 0x81acc7, 0x6698b0][layer])
    for (let i = 0; i <= N; i++) {
      const a = (2 * Math.PI * i) / N,
        s = Math.sin(a),
        c = Math.cos(a),
        north = 0.67 * s - 0.742 * c,
        inland = T.MathUtils.smoothstep(north, 0.016, 0.91)
      const u = a + 0.27 * layer
      const h =
        (0.023 + 0.005 * Math.sin(u * 11) + 0.004 * Math.sin(u * 56) + 0.003 * Math.cos(u * 85) + rng() * 0.002) *
          (1 - 0.21 * layer) +
        inland *
          (0.156 -
            0.023 * layer +
            0.018 * Math.sin(9 * u) +
            0.01 * Math.cos(27 * u) +
            0.004 * Math.sin(85 * u) +
            rng() * 0.005)
      for (let j = 0; j <= stripe; j++) {
        const v = j / stripe
        let r = radius - (1 - v) * 52
        const shade = 0.93 + 0.095 * Math.cos(46 * u + v * 5.1) + 0.073 * Math.cos(106 * u + v * 14) + rng() * 0.153
        let g = sea
          .clone()
          .lerp(base, inland)
          .multiplyScalar(shade * (0.73 + v * 0.26))
        const coast = T.MathUtils.smoothstep(north, 0.04, 0.38)
        points.push(r * s, -7 + v * (7 + radius * h) * coast, -r * c)
        cols.push(g.r, g.g, g.b)
        if (j > 0 && i > 0 && north > 0.035) {
          let b = (stripe + 1) * i + j
          idx.push(b - 1, b, b - 1 - stripe, b - 1, b - 1 - stripe, b - 2 - stripe)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    geo.setIndex(idx)
    const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
    mat.onBeforeCompile = (s) => {
      s.vertexShader =
        'varying vec3 hill;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhill=position;')
      s.fragmentShader =
        `varying vec3 hill;
 float hashHill(vec2 v){vec3 p=fract(v.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float hnoise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hashHill(i),hashHill(i+vec2(1,0)),f.x),mix(hashHill(i+vec2(0,1)),hashHill(i+vec2(1,1)),f.x),f.y);}
 ` +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 vec2 uvh=vec2(atan(hill.x,hill.z)*600.,hill.y);
 float groves=.85*hnoise(uvh*.46)+.57*hnoise(uvh*1.3)+.23*hnoise(uvh*3.7);
 float ridges=hnoise(uvh*.054+vec2(uvh.y*.067,0.))+.52*hnoise(uvh*.17);
 float k=smoothstep(-.35, .52,normalize(hill).z);
 outgoingLight*=mix(.95,clamp(.57+.215*groves+.27*ridges,.78,1.31),k);
 outgoingLight.g*=mix(1.,.96+.065*groves,k);
 #include <opaque_fragment>`,
        )
    }
    const mesh = new T.Mesh(geo, mat)
    scene.add(mesh)
    layers.push(mat)
  }
  return (phase) => {
    for (const mat of layers) mat.color.copy(phase.light).multiplyScalar(0.43 + 0.57 * phase.day)
  }
}
export function gulls(scene, life) {
  const group = new T.Group()
  scene.add(group)
  const steel = new T.MeshLambertMaterial({ color: 0xeef6ff, side: T.DoubleSide })
  const ink = new T.MeshLambertMaterial({ color: 0x34495c, side: T.DoubleSide })
  function wingSegment(points, mat) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex([0, 1, 2, 2, 3, 0])
    g.computeVertexNormals()
    return new T.Mesh(g, mat)
  }
  const birds = []
  for (let i = 0; i < 14; i++) {
    const b = new T.Group()
    group.add(b)
    const body = new T.Mesh(new T.SphereGeometry(1, 8, 5), steel)
    body.scale.set(0.063, 0.075, 0.31)
    b.add(body)
    const head = new T.Mesh(body.geometry, steel)
    head.position.set(0, 0.06, -0.24)
    head.scale.set(0.063, 0.075, 0.085)
    b.add(head)
    life?.registerGull(head)
    const bill = new T.Mesh(new T.ConeGeometry(0.027, 0.11, 5), new T.MeshLambertMaterial({ color: 0xda7d1c }))
    bill.rotation.x = -Math.PI / 2
    bill.position.set(0, 0.056, -0.35)
    b.add(bill)
    const wings = []
    for (let side of [1, -1]) {
      const pivot = new T.Group()
      pivot.scale.x = side
      b.add(pivot)
      const upper = wingSegment([0, 0, -0.15, 0.49, 0.05, -0.19, 0.46, 0.047, 0.064, 0, 0, 0.122], steel)
      const outer = new T.Group()
      outer.position.set(0.465, 0.048, 0)
      upper.add(outer)
      outer.add(wingSegment([0.01, 0, -0.18, 0.335, -0.016, -0.017, 0.31, -0.018, 0.111, -0.01, 0, 0.063], steel))
      outer.add(wingSegment([0.33, -0.016, -0.021, 0.53, -0.03, 0.16, 0.49, -0.03, 0.166, 0.3, -0.018, 0.11], ink))
      pivot.add(upper)
      wings.push([upper, outer])
    }
    birds.push({ b, wings })
  }
  return (t, hide) => {
    group.visible = !hide
    if (hide) return
    birds.forEach(({ b, wings }, i) => {
      let a = t * (i < 6 ? 0.098 : 0.142) + i * 0.399 + 0.54,
        rad = i < 6 ? 40 + (i % 4) * 4 : 21 + (i % 4) * 2
      b.position.set(
        -27 + rad * Math.cos(a),
        9 + Math.sin(i * 22) * 3 + Math.cos(t * 0.46 + i) * 0.84,
        -23 - rad * Math.sin(a),
      )
      if (i > 5)
        b.position.set(-13 + rad * Math.cos(a), 6.3 + 2.1 * Math.sin(a * 2 + i) + (i % 3), -12 - rad * Math.sin(a))
      if (i >= 11) {
        const j = i - 11
        a = 0.237 * t - 1.02 - 0.158 * j
        b.position.set(
          -27 * Math.cos(a) + 1.6 * j,
          8.1 + 1.45 * j + 1.2 * Math.sin(1.6 * a + j),
          -38 - 9.7 * Math.sin(a) + 1.2 * j,
        )
        b.rotation.y = Math.atan2(-27 * Math.sin(a), 9.7 * Math.cos(a))
        b.rotation.x = 0.082 * Math.cos(a * 1.6 + j)
      } else b.rotation.y = a
      if (i===10 && life?.gull) {
        const {x,z,start}=life.gull, age=life.time-start
        const approach=T.MathUtils.smoothstep(age,0,1.25)*(1-T.MathUtils.smoothstep(age,4,7.5))
        const u=x+0.45*(age-2.6), v=z-0.36*age
        b.position.lerp(new T.Vector3(-1.014+0.918*u+0.396*v,0.73+0.46*(age-2.4)**2,-12.01-0.396*u+0.918*v),approach)
        b.rotation.y+=( -0.49-b.rotation.y)*approach
      }
      b.rotation.z = 0.15 * Math.sin(0.44 * t + i * 0.7)
      const f = t * 7.3 + i * 1.8,
        sway = 0.08 + Math.max(0, Math.cos(t * 1.51 + i * 2)) * 0.33
      for (const [wing, end] of wings) {
        wing.rotation.z = 0.16 + sway * Math.sin(f)
        end.rotation.z = -0.31 + sway * 0.73 * Math.sin(f - 0.8)
      }
    })
  }
}
