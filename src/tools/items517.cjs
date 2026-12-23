// From the source directory after npm ci, run node tools/items517.cjs.
// Read-only inspection of in-memory production modules. Supply BROWSER_PATH
// if a Chrome / Edge executable cannot be found in common install locations.
const fs = require('node:fs'), path = require('node:path')
const load = require('node:module').createRequire(path.resolve('package.json'))
const { chromium } = load('playwright-core'), esbuild = load('esbuild')
const read = (name) => fs.readFileSync(name,'utf8')
const executablePath = [
  process.env.BROWSER_PATH, process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'
].find(p=>p && fs.existsSync(p))
;(async () => {
  const browser = await chromium.launch({executablePath, headless: true})
  try {
    const p = await browser.newPage({viewport: {width: 1080,height: 640}})
    p.on('pageerror', error => console.error(error))
    const expose = {
      'books.js':'window.printThemes=library.length',
      'dogs.js':'window.breedCount=breeds.length',
      'picnic.js':'window.clothCount=fabrics.length',
      'play.js':'window.railCount=rails.length'
    }
    const bundle = await esbuild.build({
      stdin: {contents:read('main.js')
        .replace('const seed = params.has', 'params.set("seed","341"); const seed = params.has')
        .replace('await stage(1)', 'window.parts={trees:0,lamps:0,grassClumps:0,cityBuildings:0,gulls:0}; await stage(1)')
        .replace('render(prev)', 'window.samples={park,piers,cafe,vehicles,visit};return'), resolveDir: process.cwd()},
      plugins:[{name:'inspection',setup(build){
        build.onLoad({filter:/(hotel-visit|nav|play|dogs|books|picnic|park|city|bay|hanabi)\.js$/},({path})=>({
          contents:read(path)
            .replace('trees.push({ x, z, h })', 'window.parts.trees++; $&')
            .replace('function lamp(x, z) {', '$& window.parts.lamps++;')
            .replace('for (let blade = 0; blade < 4; blade++)', 'window.parts.grassClumps++; $&')
            .replace('const i = choice ?? Math.floor(rand() * 6)', 'window.parts.cityBuildings++; $&')
            .replace('life?.registerGull(head)', 'window.parts.gulls++; $&')
            .replace('const shells = []', 'window.parts.fireworks={period,anchors:bands.map(b=>b.length),cues:score.length,shapes:[...new Set(score.map(c=>c[5]))],palettes:palettes.length,limit}; $&')
            .replace('function seatAt(p, d, eye = p)', 'window.cushions=lobby.seats; function seatAt(p, d, eye = p)')
            .replace('const staffLabels =','window.samplesNav={locations,filters}; const staffLabels =')
            + '\n' + (expose[require('node:path').basename(path)] || '')
        }))
      }}],
      write:false,bundle:true,format:'iife',target:'es2020'
    })
    await p.setContent(read('index.html').replace('/* GAMES */',read('games.css')))
    await p.addScriptTag({content:bundle.outputFiles[0].text})
    await p.waitForFunction(()=>window.samples, null, {timeout:60000})
    const sample = await p.evaluate(() => {
      const {park,piers,cafe,vehicles,visit} = window.samples
      const {locations, filters} = window.samplesNav
      const {restaurant:r, suite} = visit
      const menus = {}
      const serves = [8,12,18,23].map(hour=>{
        r.update(1, 5, hour)
        const food = r.foods.filter(f=>!f.disabled)
        const names = [...new Set(food.map(f=>f.name))]
        menus[hour]=names
        return {hour, trays:food.filter(f=>f.buffet).length, island:food.filter(f=>!f.buffet).length, menu:names.length}
      })
      const machines = r.drinks.map(d=>d.name)
      return {
        parts:window.parts,
        bookThemes:window.printThemes, dogBreeds:window.breedCount, picnicPatterns:window.clothCount,
        serves, menus, machines, hotelNames:[...new Set([...Object.values(menus).flat(), ...machines])],
        seats:{
          parkBenches:park.benches.length, pierBenches:piers.benches.length, cafe:cafe.chairs.length,
          lobby:window.cushions.length, restaurant:r.seats.length, suite:suite.seats.filter(s=>!s.bed).length,
          pillows:suite.seats.filter(s=>s.bed).length
        },
        rentalBikes:vehicles.rentals.length, railRanges:window.railCount, liftsOnWalk:piers.lifts.length,
        views:locations.length, observationFilters:Object.keys(filters).length
      }
    })
    const source = name => import(require('node:url').pathToFileURL(path.resolve(name)).href)
    const {counters} = await source('market.js')
    const {mats,lawns,matSeats} = await source('viewing.js')
    const {parasolKinds} = await source('parasol-styles.js')
    const {fleetSize} = await source('transport.js')
    const {liftPlan} = await source('hotel-plan.js')
    const spots = sample.seats
    const seatTargets = 2*(spots.parkBenches + spots.pierBenches)
      + spots.cafe + spots.lobby + spots.restaurant + spots.suite
    const rows = counters.flat()
    const names = rows.map(item=>item.name)
    const kinds = new Set(rows.map(item=>item.kind))
    const actions = Object.fromEntries(['吃','喝','收好'].map(a=>[a,rows.filter(item=>item.action===a).length]))
    console.log(JSON.stringify({
      seatTargets, liftCarsInHotel:liftPlan.centers.length, fleetSize, parasols:parasolKinds.length,
      festivalMats:mats.length, festivalMatSeats:mats.reduce((n,_,i)=>n+matSeats(i).length,0), lawnMats:lawns.length,
      ...sample, saleRows:rows.length, shops:counters.length, shopSizes:counters.map(c=>c.length),
      shopTypes:kinds.size, actions, shopNames:names, hotelSize:sample.hotelNames.length,
      uniqueLabels:new Set([...sample.hotelNames,...names]).size, overlap:names.filter(n=>sample.hotelNames.includes(n))
    },null,2))
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode = 1})
