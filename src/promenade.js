import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas, texture, paving, planeUV, stone, ao, materialMap } from './surfaces.js'

export const bearing = 0.407
export const origin = new T.Vector3(-1.014, 0, -12.01)
export const local = (v) =>
  v
    .clone()
    .sub(origin)
    .applyAxisAngle(new T.Vector3(0, 1, 0), -bearing)
export const world = (v) =>
  v
    .clone()
    .applyAxisAngle(new T.Vector3(0, 1, 0), bearing)
    .add(origin)
function mesh(parent, geo, mat, x, y, z, cast = true) {
  const obj = new T.Mesh(geo, mat)
  obj.position.set(x, y, z)
  obj.castShadow = cast
  obj.receiveShadow = true
  parent.add(obj)
  return obj
}
function solid(parent, w, h, d, m, x, y, z, cast = true) {
  return mesh(parent, new T.BoxGeometry(w, h, d), m, x, y, z, cast)
}
const basic = (color) => new T.MeshLambertMaterial({ color })
function round(p, x, y, w, h, r, ry = r) {
  let x2 = x + w,
    y2 = y + h
  p.moveTo(x + r, y)
  p.lineTo(x2 - r, y)
  p.bezierCurveTo(x2 - 0.448 * r, y, x2, y + 0.448 * ry, x2, y + ry)
  p.lineTo(x2, y2 - ry)
  p.bezierCurveTo(x2, y2 - 0.448 * ry, x2 - 0.448 * r, y2, x2 - r, y2)
  p.lineTo(x + r, y2)
  p.bezierCurveTo(x + 0.448 * r, y2, x, y2 - 0.448 * ry, x, y2 - ry)
  p.lineTo(x, y + ry)
  p.bezierCurveTo(x, y + 0.448 * ry, x + 0.448 * r, y, x + r, y)
  p.closePath()
}
function glyph(char) {
  const p = new T.Shape()
  if (char === 'B') {
    p.moveTo(0, 0)
    p.lineTo(0, 2.04)
    p.lineTo(0.675, 2.04)
    p.bezierCurveTo(1.058, 2.04, 1.293, 1.85, 1.293, 1.515)
    p.bezierCurveTo(1.293, 1.287, 1.187, 1.12, 1.045, 1.065)
    p.bezierCurveTo(1.245, 0.994, 1.347, 0.84, 1.347, 0.579)
    p.bezierCurveTo(1.347, 0.237, 1.12, 0, 0.689, 0)
    p.lineTo(0, 0)
    for (const [y, w, h] of [
      [0.365, 0.54, 0.49],
      [1.203, 0.493, 0.48],
    ]) {
      let hole = new T.Path()
      hole.moveTo(0.405, y)
      hole.lineTo(0.405 + w * 0.48, y)
      hole.bezierCurveTo(0.405 + w * 1.18, y, 0.405 + w * 1.18, y + h, 0.405 + w * 0.48, y + h)
      hole.lineTo(0.405, y + h)
      hole.closePath()
      p.holes.push(hole)
    }
  } else if (char === 'O') {
    round(p, 0, -0.017, 1.346, 2.071, 0.668, 0.721)
    const hole = new T.Path()
    round(hole, 0.397, 0.337, 0.552, 1.363, 0.27, 0.326)
    p.holes.push(hole)
  } else {
    const verts =
      char === 'K'
        ? [
            [0, 0],
            [0, 2.04],
            [0.395, 2.04],
            [0.395, 1.218],
            [0.604, 1.218],
            [0.972, 2.04],
            [1.405, 2.04],
            [0.926, 1.04],
            [1.427, 0],
            [0.974, 0],
            [0.594, 0.837],
            [0.395, 0.837],
            [0.395, 0],
          ]
        : [
            [0, 0],
            [0, 2.04],
            [1.145, 2.04],
            [1.145, 1.686],
            [0.398, 1.686],
            [0.398, 1.208],
            [0.866, 1.208],
            [0.866, 0.843],
            [0.398, 0.843],
            [0.398, 0.356],
            [1.181, 0.356],
            [1.181, 0],
          ]
    p.moveTo(...verts[0])
    for (let pt of verts.slice(1)) p.lineTo(...pt)
    p.closePath()
  }
  return p
}
function sign(group) {
  const pigment = new T.MeshStandardMaterial({
    color: 0xfffdfa,
    roughness: 0.48,
    metalness: 0.025,
    emissive: 0x948d85,
    vertexColors: true,
  })
  const sides = new T.MeshStandardMaterial({
    color: 0xfcfdff,
    emissive: 0x797775,
    roughness: 0.4,
    metalness: 0.015,
    vertexColors: true,
  })
  const foot = basic(0x302e29)
  const layout = [
    ['B', -4.62],
    ['E', -3.064],
    ['K', -1.145],
    ['O', 0.323],
    ['B', 1.876],
    ['E', 3.445],
  ]
  for (let [ch, x] of layout) {
    const shape = glyph(ch),
      g = new T.ExtrudeGeometry(shape, {
        depth: 0.385,
        curveSegments: 20,
        bevelEnabled: true,
        bevelSegments: 4,
        bevelThickness: 0.011,
        bevelSize: 0.011,
      })
    const pos = g.attributes.position,
      cols = []
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i),
        z = pos.getZ(i),
        v = 0.943 + 0.16 * (y * 0.49) + 0.036 * Math.sin(pos.getX(i) * 3.3) - 0.23 * Math.max(0, 1 - y / 0.21)
      const ao = z > 0.352 || z < 0.004 ? 1 : 0.95
      cols.push(v * ao, v * ao, v * ao)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    const o = mesh(group, g, [pigment, sides], x, 0.455, -0.177)
    o.name = 'BE KOBE · ' + ch
    const shadow = ao(ch === 'O' ? 1.55 : 2.45, 1.1, 0.47)
    shadow.position.set(x + 0.634, 0.434, 0.02)
    group.add(shadow)
    solid(group, 0.25, 0.044, 0.23, foot, x + (ch === 'O' ? 0.66 : 0.2), 0.451, 0)
  }
  const map = stone(),
    wall = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.013, roughness: 0.74, emissive: 0x111420 })
  const base = planeUV(new RoundedBoxGeometry(13.8, 0.462, 1.17, 4, 0.124), 0.888)
  mesh(group, base, wall, 0, 0.201, 0)
  const contact = ao(18.75, 2.45, 0.63)
  contact.position.set(0, 0.004, 0)
  group.add(contact)
  for (let x of [-6.6, 6.6]) {
    const e = ao(1.6, 2.05, 0.45)
    e.position.set(x, 0.003, 0)
    group.add(e)
  }
}
export function makeFront() {
  const group = new T.Group()
  group.rotation.y = bearing
  group.position.copy(origin)
  const map = paving()
  const mat = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.021, roughness: 0.94 })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
 #include <map_fragment>
 // Inlaid tile bands use the same surface, depth and filtering as the bricks.
 float zBand=vMapUv.y*3.18;
 float gap=min(abs(zBand-4.22),min(abs(zBand-12.49),abs(zBand-18.46)));
 float aa=max(fwidth(zBand),.0001);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.695,.609),clamp((.043-gap)/aa+.5,0.,1.)*(1.-smoothstep(.125,.45,aa)));
 `,
      )
      .replace(
        '#include <lights_fragment_end>',
        `
 #include <lights_fragment_end>
 reflectedLight.indirectDiffuse *= vec3(.205,.225,.292);
 reflectedLight.directDiffuse *= vec3(1.38,1.49,1.59);
 reflectedLight.indirectSpecular *= .2;
 reflectedLight.directSpecular *= .45;
 `,
      )
  }
  const g = new T.PlaneGeometry(149, 131)
  g.rotateX(-Math.PI / 2)
  g.translate(7.5, 0, 63.05)
  planeUV(g, 1 / 3.18)
  mesh(group, g, mat, 0, 0, 0, false)
  solid(group, 149, 3.7, 0.32, basic(0x534943), 7.5, -1.862, -2.43, false)
  sign(group)
  solid(group, 0.32, 3.7, 131, basic(0x69605b), -66.84, -1.861, 63.05, false)

  return group
}
