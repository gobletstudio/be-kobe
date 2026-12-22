import * as T from 'three'
import { canvas, texture } from './surfaces.js'
import { makeParasol } from './umbrellas.js'

// The garden side has a solid service wall and an existing flower box below it.
// Mount the two full-size samples here without encroaching on the footpath.
export function souvenirDisplay(group, box, emit) {
  const x = 53.41,
    y = 1.98,
    w = 3.52,
    h = 2.2
  const c = canvas(1600, 1000)
  const pine = '#173d38',
    brass = '#af7c44',
    paper = '#f7eed9'
  c.fillStyle = paper
  c.fillRect(0, 0, 1600, 1000)
  c.fillStyle = pine
  c.fillRect(0, 0, 1600, 182)
  function line(x, y, len, col = brass) {
    c.fillStyle = col
    c.fillRect(x, y, len, 2)
  }
  function label(x, y, text, size, font, col) {
    c.fillStyle = col
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + size + 'px ' + font + ',serif'
    c.fillText(text, x, y)
  }
  label(800, 99, '港 の 記 念 傘', 67, '"Yu Mincho","Songti SC"', paper)
  label(284, 96, 'H A R B O R    C O F F E E', 27, 'Georgia', '#efcd91')
  label(1316, 96, 'M E R I K E N    P A R K', 27, 'Georgia', '#efcd91')
  line(36, 26, 1528)
  line(36, 156, 1528)
  for (let i = 0; i < 2; i++) {
    const cx = 425 + i * 750
    c.save()
    c.translate(cx, 551)
    c.scale(1, 0.9)
    const shadow = c.createRadialGradient(0, 0, 130, 0, 0, 321)
    shadow.addColorStop(0, 'rgba(70,36,17,.55)')
    shadow.addColorStop(0.57, 'rgba(87,48,27,.25)')
    shadow.addColorStop(1, 'rgba(100,76,40,0)')
    c.fillStyle = shadow
    c.fillRect(-338, -340, 676, 680)
    c.restore()
    line(cx - 216, 820, 432)
    label(cx, 872, i ? '神戸の港' : '珈琲の花', 48, '"Yu Mincho","Songti SC"', pine)
    label(cx, 940, i ? 'K O B E    H A R B O R' : 'C O F F E E    B L O S S O M', 24, 'Georgia', brass)
  }
  c.strokeStyle = '#c4985e'
  c.lineWidth = 2
  c.strokeRect(20, 18, 1560, 964)
  const panel = new T.MeshBasicMaterial({ map: texture(c.canvas) })
  const face = new T.Mesh(new T.PlaneGeometry(w, h), panel)
  face.position.set(x, y, 31.015)
  group.add(face)
  box(0x493325, x, y, 30.969, w + 0.17, h + 0.17, 0.081)
  box(0xc29358, x, y, 31.004, w + 0.056, h + 0.056, 0.014)
  box(0x1e3332, x, y + h / 2 + 0.125, 31.236, w + 0.25, 0.083, 0.58)
  emit(x, y + h / 2 + 0.078, 31.491, w - 0.045, 0.026, 0.037)
  const samples = []
  for (const [i, kind] of ['coffee', 'kobe'].entries()) {
    const model = makeParasol(kind)
    const canopy = model.children[0]
    // Share the fabric and geometry with pedestrians. Only the mounted samples
    // pick up the warm strip light above the sign at dusk.
    canopy.material = canopy.material.clone()
    canopy.material.emissiveMap = canopy.material.map
    canopy.material.emissive.setHex(0xffe5c3)
    samples.push(canopy.material)
    model.rotation.set(1.09, i ? -0.47 : 0, 0)
    model.position.set(x + (i - 0.5) * 1.65, 2.1, 31.59)
    model.translateY(-model.userData.crown)
    group.add(model)
  }
  return (night, power) => {
    const light = night * (0.16 + 0.47 * power)
    for (const material of samples) material.emissiveIntensity = 0.24 + light
    panel.color.setScalar(0.93 - 0.23 * night - 0.52 * night * (1 - power))
  }
}
