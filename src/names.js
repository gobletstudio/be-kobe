import { family, female, male } from './names-data.js'

const pets =
  'モモ ソラ マロン チョコ ハナ タロウ コムギ ポチ ミルク マル サクラ コタロウ ムギ リク ナナ ユズ レオ ハル シロ クロ ココ プリン キナコ アキ モチ ポン タマ ラテ メイ アンズ ルイ カイ クルミ ヒナ スズ ゴマ サチ フク ミカン テン'.split(
    ' ',
  )
const birds =
  'ミナト ナギ シオ ツキ カゼ アオ ウミ アサヒ ヨル ユウヒ ホシ トビ ウタ ヒカリ アワ シズク スナ ハマ シブキ サンゴ イソ ミサキ ツバサ カモメ'.split(
    ' ',
  )

// A separate stream keeps identities independent of movement, cards and dialogue.
export function roster(random) {
  const people = new Set()
  const dogs = new Set()
  const available = birds.slice()
  const index = (list) => Math.floor(random() * list.length)
  function assign(a) {
    const given = a.female ? female : male
    let name
    do name = (a.household?.surname ?? family[index(family)]) + ' ' + given[index(given)]
    while (people.has(name))
    people.delete(a.displayName)
    dogs.delete(a.petName)
    a.petName = null
    people.add(name)
    a.displayName = name
  }
  // Build the family before anyone arrives, including children who arrive
  // earlier than the adult carrying their mat. Adult-only groups are friends.
  function households(order) {
    const groups = new Map()
    for (const { a, s } of order) {
      const wasFamily = a.household
      a.household = null
      if (wasFamily) assign(a)
      if (s.kind !== 'mat') continue
      if (!groups.has(s.mat)) groups.set(s.mat, [])
      groups.get(s.mat).push(a)
    }
    for (const group of groups.values()) {
      const adult = group.find((a) => !a.child)
      if (!adult || !group.some((a) => a.child)) continue
      const other = group.find((a) => !a.child && a.female !== adult.female)
      const household = {
        surname: adult.displayName.split(' ')[0],
        parents: [adult.id, other?.id].filter(Number.isInteger),
      }
      for (const a of group) {
        a.household = household
        if (a !== adult) assign(a)
      }
    }
  }
  function companion(a) {
    if (a.petName) return
    const choices = pets.filter((n) => !dogs.has(n))
    a.petName = choices.length ? choices[index(choices)] : pets[index(pets)]
    dogs.add(a.petName)
  }
  return { assign, households, companion, gull: () => available.splice(index(available), 1)[0] }
}
