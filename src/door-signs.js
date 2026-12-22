import * as T from 'three'
import { canvas, texture } from './surfaces.js'

const plate = new T.PlaneGeometry(1, 0.375)
const faces = new Map()

function enamel(text) {
  if (faces.has(text)) return faces.get(text)
  const c = canvas(1024, 384)
  const closed = text === 'CLOSED'
  c.fillStyle = '#e2c997'
  c.beginPath()
  c.roundRect(0, 0, 1024, 384, 39)
  c.fill()
  const paint = c.createLinearGradient(0, 0, 0, 384)
  paint.addColorStop(0, closed ? '#ac3c38' : '#12767d')
  paint.addColorStop(1, closed ? '#81242a' : '#064550')
  c.fillStyle = paint
  c.beginPath()
  c.roundRect(9, 9, 1006, 366, 30)
  c.fill()
  c.strokeStyle = '#ffe9bd'
  c.lineWidth = 4
  c.beginPath()
  c.roundRect(29, 29, 966, 326, 20)
  c.stroke()
  c.fillStyle = '#fff8e7'
  for (const x of [62, 962]) {
    c.beginPath()
    c.arc(x, 192, 9, 0, Math.PI * 2)
    c.fill()
  }
  c.font = 'bold 184px Arial, sans-serif'
  c.textAlign = 'center'
  if (closed) {
    for (let i = 0; i < 6; i++) c.fillText(text[i], 512 + (i - 2.5) * 142, 258)
  } else {
    c.beginPath()
    c.roundRect(126, 82, 220, 220, 28)
    c.fill()
    c.fillText(text, 632, 258, 498)
    c.fillStyle = '#084e56'
    c.fillText('F', 236, 258)
  }
  const mat = new T.MeshBasicMaterial({ map: texture(c.canvas), color: 0xeeeeee, alphaTest: 0.46 })
  faces.set(text, mat)
  return mat
}
function place(parent, x, y, z, yaw, width, text) {
  const sign = new T.Mesh(plate, enamel(text))
  sign.name = text
  sign.scale.setScalar(width)
  sign.position.set(x, y, z)
  sign.rotation.y = yaw
  parent.add(sign)
  return sign
}
export function addClosed(parent, x, y, z, yaw = 0, width = 0.4) {
  return place(parent, x, y, z, yaw, width, 'CLOSED')
}
export function addLiftHint(parent, x, y, z, upper) {
  return place(parent, x, y, z, upper ? 0 : Math.PI, 0.42, upper ? '↓ 1F' : '↑ 2F')
}
