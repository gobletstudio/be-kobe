import { makeLife, audienceSize } from '../life.js'
import { mats, matSeats } from '../viewing.js'
import { makeHotelPeople } from '../hotel-people.js'
import { family, female, male } from '../names-data.js'
import { photoNames } from '../poses.js'
import { haircut } from '../coiffure.js'

const seed = 341
const life = makeLife(seed)
const people = life.actors
const visibleHair = people.filter(p => p.hat < 0)
const kimono = people.filter(p => p.kimono >= 0)
const unique = arr => new Set(arr).size
// Compare position arrays byte for byte. Accommodate styles sharing a base mesh.
const cuts = []
for (let id = 0; id < 50; id++) {
  const a = haircut(id).attributes.position.array
  const v = Buffer.from(a.buffer, a.byteOffset, a.byteLength)
  if (!cuts.some(c => c.equals(v))) cuts.push(v)
}
console.log(JSON.stringify({
  seed, parkPool: people.length, audienceSize, hotelPool: makeHotelPeople(life).length,
  sites:life.sites.length, groups:mats.length, matPlaces:mats.flatMap((_,i)=>matSeats(i)).length,
  photoPoses:photoNames.length, familyNames:family.length, givenNames:unique([...female,...male]),
  distinctHairMeshes:cuts.length, parkHairIdsWithoutHats:unique(visibleHair.map(p=>p.hair)),
  kimonoWearers:kimono.length, kimonoPatterns:unique(kimono.map(p=>p.kimono))
}, null, 2))
