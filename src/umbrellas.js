import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cartoonPrint } from './cartoon-print.js'
import { souvenirPrint } from './souvenir-print.js'

const { PI, sin, cos } = Math
// Dimensions from the grip in metres, before applying the individual rig scale.
const patterns = {
  coffee: {
    radius: 0.551,
    depth: 0.29,
    arc: 1.11,
    trim: 0xe5b874,
    frame: 0x926631,
    grip: 0x714831,
    lining: 0x254e45,
    print: souvenirPrint,
  },
  kobe: {
    radius: 0.572,
    depth: 0.31,
    arc: 1.19,
    trim: 0xe7523b,
    frame: 0x7085a2,
    grip: 0x143359,
    lining: 0x30537d,
    print: souvenirPrint,
  },
  cat: {
    radius: 0.5,
    depth: 0.32,
    arc: 1.235,
    trim: 0xfff1c9,
    frame: 0xb78078,
    grip: 0xc74765,
    lining: 0xffc6c8,
    print: cartoonPrint,
  },
  whale: {
    radius: 0.535,
    depth: 0.315,
    arc: 1.25,
    trim: 0xa7f3eb,
    frame: 0x6ba6b7,
    grip: 0x144d81,
    lining: 0x94d8ed,
    print: cartoonPrint,
  },
  black: {
    radius: 0.521,
    depth: 0.219,
    arc: 0.865,
    trim: 0x121215,
    frame: 0x2c2d31,
    grip: 0x19191b,
    fabric: 0x1c1c1f,
    compact: true,
  },
  white: {
    radius: 0.548,
    depth: 0.264,
    arc: 1.05,
    trim: 0xffffff,
    frame: 0xe1e1e1,
    grip: 0xffffff,
    fabric: 0xffffff,
    petals: true,
    ribs: 12,
  },
  clear: { radius: 0.542, depth: 0.37, arc: 1.33, trim: 0xe3f4fb, frame: 0x9caebe, grip: 0xf5fafc, clear: true },
  mist: {
    radius: 0.514,
    depth: 0.339,
    arc: 1.25,
    trim: 0xe8dcff,
    frame: 0x939bcc,
    grip: 0xa79bd2,
    clear: true,
    stars: true,
    ribs: 10,
  },
}

// Clear vinyl has two surfaces. Use the incidence angle for a bright silhouette,
// plus moving highlights and stronger colour near the binding on the tinted one.
function vinyl(stars) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    defines: stars ? { STARS: 1 } : {},
    vertexShader: `
      varying vec3 vN, vEye;
      varying vec2 vPanel;
      void main(){
        vec4 mv = modelViewMatrix*vec4(position,1.);
        vEye=-mv.xyz;
        vN=normalMatrix*normal;
        vPanel=vec2(uv.x*4.,1.-uv.y);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 vN, vEye;
      varying vec2 vPanel;
      float sparkle(vec2 p, float r){
        vec2 d=abs(p)/r;
        float f=sqrt(d.x)+sqrt(d.y);
        return 1.-smoothstep(.87,1.12,f);
      }
      void main(){
        vec3 N=normalize(vN), V=normalize(vEye);
        float rim=pow(1.-abs(dot(N,V)),2.6);
        vec3 R=reflect(-V,N);
        float t=vPanel.y, u=fract(vPanel.x);
        float edge=smoothstep(.39,.5,abs(u-.5))*t;
        float x=R.x+.26*R.y;
        float gleam=(1.-smoothstep(.045,.106,abs(x-.55)))+
                     .62*(1.-smoothstep(.009,.029,abs(x-.706)));
        gleam*=smoothstep(-.14,.42,R.y)*(1.-smoothstep(.6,.92,R.y));
        vec3 col=mix(vec3(.42,.73,.9),vec3(.92,.98,1.),.4*edge+.5*gleam+.46*rim);
        float alpha=.128+.45*rim+.27*gleam+.11*edge;
        #ifdef STARS
          float fade=smoothstep(.35,1.,t);
          col=mix(vec3(.5,.87,.96),vec3(.62,.42,.91),fade);
          float star=sparkle(vec2(u-.47,t-.833),.081)+sparkle(vec2(u-.766,t-.718),.043)
                    +sparkle(vec2(u-.165,t-.9),.028);
          col=mix(col,vec3(1.,.965,.812),star);
          alpha+=.26*fade+star*.88;
        #endif
        gl_FragColor=vec4(col, min(1.,alpha));
        #include <colorspace_fragment>
      }`,
  })
}

function cloth(style, kind) {
  const opts = { side: T.DoubleSide, vertexColors: true, color: style.fabric || 0xffffff }
  if (style.print) {
    const map = new T.CanvasTexture(style.print(kind))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    map.wrapS = T.RepeatWrapping
    opts.map = map
  }
  const material = style.compact
    ? new T.MeshPhongMaterial({ ...opts, specular: 0x303033, shininess: 14 })
    : new T.MeshLambertMaterial(opts)
  if (style.lining) {
    // The underside is a separate plain lining, so lettering never reads backwards.
    material.onBeforeCompile = (shader) => {
      shader.uniforms.lining = { value: new T.Color(style.lining) }
      shader.fragmentShader =
        'uniform vec3 lining;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = lining;',
        )
    }
  }
  return material
}

const templates = new Map()
export function makeParasol(kind) {
  if (!templates.has(kind)) templates.set(kind, buildParasol(kind))
  return templates.get(kind).clone()
}

function buildParasol(kind) {
  const style = patterns[kind]
  const { radius, depth, arc, trim, frame, grip, ribs = 8, compact, petals } = style
  const top = style.clear ? 0.938 : compact ? 0.837 : 0.898
  const rows = 16,
    cols = 12
  // Surface, ribs, struts, end caps and binding all use the same pattern.
  function point(panel, u, t) {
    const angle = ((panel + u - 0.5) * 2 * PI) / ribs
    const tension = sin(PI * u) ** 2
    const r = ((radius * sin(t * arc)) / sin(arc)) * (1 - (compact ? 0.071 : 0.033) * t ** 2 * tension)
    const y =
      top -
      (depth * (1 - cos(t * arc))) / (1 - cos(arc)) +
      tension * (0.012 * t ** 1.7 + (petals ? -0.034 : 0.008) * t ** 7)
    return new T.Vector3(r * sin(angle), y, r * cos(angle))
  }
  const pos = [],
    uv = [],
    tint = [],
    indices = []
  for (let k = 0; k < ribs; k++) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          t = j / rows,
          idx = pos.length / 3
        point(k, u, t).toArray(pos, pos.length)
        uv.push(((k % 4) + u) / 4, 1 - t)
        const shade = (petals ? 0.74 : 0.89) - 0.17 * t * t - 0.14 * t * (1 - sin(PI * u)) ** 3
        tint.push(shade, shade, shade)
        if (i && j) {
          const a = idx - cols - 2
          indices.push(a, idx - 1, idx)
          if (j > 1) indices.push(a, idx, a + 1)
        }
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  for (let k = 0; k < ribs; k++)
    for (let i = 0; i <= cols; i++) geo.attributes.normal.setXYZ(k * (rows + 1) * (cols + 1) + i, 0, 1, 0)
  const root = new T.Group()
  root.name = 'parasol-' + kind
  const canopy = new T.Mesh(geo, style.clear ? vinyl(style.stars) : cloth(style, kind))
  canopy.receiveShadow = !style.clear
  root.add(canopy)
  // One merged draw for all the solid components, including the curved handle.
  const pieces = []
  const metal = new T.Color()
  function put(geometry, color) {
    const colors = new Float32Array(3 * geometry.attributes.position.count)
    metal.setHex(color)
    for (let i = 0; i < colors.length; i += 3) metal.toArray(colors, i)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(geometry)
  }
  function tube(points, r, color, segments = points.length - 1, sides = 5) {
    put(new T.TubeGeometry(new T.CatmullRomCurve3(points), segments, r, sides, false), color)
  }
  function rod(start, end, r, color, n = 10) {
    put(new T.CylinderGeometry(r, r, end - start, n).translate(0, (start + end) / 2, 0), color)
  }
  function bead(p, r, color) {
    put(new T.SphereGeometry(r, 8, 6).translate(p.x, p.y, p.z), color)
  }
  const center = (y) => new T.Vector3(0, y, 0)
  const slider = top - depth * 0.76 - 0.062
  rod(0.045, top, 0.0064, frame)
  rod(slider - 0.047, slider + 0.019, 0.0125, grip)
  rod(slider - 0.003, slider + 0.006, 0.017, trim)
  rod(top - 0.022, top + 0.011, 0.021, grip)
  rod(top + 0.01, top + (compact ? 0.025 : 0.05), 0.0085, frame)
  bead(center(top + (compact ? 0.025 : 0.05)), 0.009, grip)
  for (let k = 0; k < ribs; k++) {
    const rib = (t) => point(k, 0, t).addScaledVector(center(1), -0.004)
    tube(
      Array.from({ length: rows + 1 }, (_, i) => rib(i / rows)),
      0.0033,
      frame,
    )
    tube([center(slider), rib(0.5)], 0.0026, frame, 1)
    bead(rib(0.5), 0.0066, grip)
    tube(
      Array.from({ length: cols + 1 }, (_, i) => point(k, i / cols, 1)),
      petals ? 0.0043 : 0.0031,
      trim,
    )
    bead(rib(1), 0.0076, grip)
  }
  if (compact) {
    rod(-0.082, 0.066, 0.019, grip)
    rod(0.087, 0.255, 0.008, frame)
    rod(0.25, 0.263, 0.009, grip)
    tube(
      [
        [0, -0.08, 0],
        [0.011, -0.18, 0.021],
        [0, -0.222, 0.008],
        [-0.01, -0.2, -0.012],
        [0, -0.08, 0],
      ].map((a) => new T.Vector3(...a)),
      0.0024,
      grip,
      20,
    )
  } else {
    const hook = [center(0.064), center(-0.052)]
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * PI
      hook.push(new T.Vector3(0, -0.087 - 0.043 * sin(a), 0.043 * (1 - cos(a))))
    }
    hook.push(new T.Vector3(0, -0.057, 0.086))
    tube(hook, 0.0142, grip, 24, 9)
    bead(hook.at(-1), 0.0143, grip)
  }
  rod(0.055, 0.069, 0.016, trim)
  const hardware = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x414141 }),
  )
  root.add(hardware)
  root.userData.crown = top
  return root
}

export function makeUmbrellas(group) {
  const pools = new Map()
  return {
    begin() {
      for (const pool of pools.values()) pool.used = 0
    },
    place(kind, matrix) {
      if (!pools.has(kind)) pools.set(kind, { used: 0, models: [] })
      const pool = pools.get(kind)
      if (pool.used === pool.models.length) {
        const next = pool.used ? pool.models[0].clone() : makeParasol(kind)
        next.matrixAutoUpdate = false
        pool.models.push(next)
        group.add(next)
      }
      const root = pool.models[pool.used++]
      root.visible = true
      root.matrix.copy(matrix)
      root.matrixWorldNeedsUpdate = true
    },
    finish() {
      for (const { used, models } of pools.values())
        for (let i = used; i < models.length; i++) models[i].visible = false
    },
  }
}
