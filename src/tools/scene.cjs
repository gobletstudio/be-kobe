// From the source directory run node tools/scene.cjs after npm ci && npm run build.
// Sample one real frame. Nothing is written to the production bundle.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { compile } = require('../build.cjs')
const { chromium } = require('playwright-core')
const read = f => fs.readFileSync(f, 'utf8')
const edition = 'cn'
const releaseFile = 'dist/BE-KOBE-v0.5.0-CN.html'
const executablePath = [
  process.env.BROWSER_PATH, process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(f => f && fs.existsSync(f))
async function sizes() {
  const b = await compile(edition)
  const {inputs, bytes} = Object.values(b.metafile.outputs)[0]
  const projectInputs = Object.keys(inputs).filter(k => !k.startsWith('node_modules/'))
  const project = projectInputs.reduce((n,f)=>n+inputs[f].bytesInOutput,0)
  // The Chinese build substitutes empty JSON objects for the translation tables.
  // Count all emitted bytes above. Skip unused dictionaries and esbuild's
  // synthetic define entries when measuring source modules on disk.
  const files = projectInputs.filter(f => !f.startsWith('locales/') && !f.startsWith('<define:'))
  const three = Object.keys(inputs).filter(k=>k.startsWith('node_modules/three/'))
    .reduce((n,f)=>n+inputs[f].bytesInOutput,0)
  const html = read(releaseFile)
  const gamesCss = read('games.css')
  const css = Buffer.byteLength(gamesCss)
  const total = fs.statSync(releaseFile).size
  const sourceBytes = files.reduce((n,f)=>n+fs.statSync(f).size,0)
  const lines = files.reduce((n,f)=>n+read(f).trimEnd().split('\n').length,0)
  const shell = total - css - bytes
  assert(html.includes(gamesCss), 'Rebuild the Chinese HTML after editing games.css')
  assert(html.includes(b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')),
    'The Chinese HTML does not match compile("cn"). Run npm run build first.')
  return {edition,releaseFile,projectModules:files.length,sourceBytes,lines,total,distribution:{
    project,three,bundler:bytes-project-three,gamesCss:css,htmlWithInlineCssAndNotices:shell
  }}
}
;(async () => {
  const files = await sizes()
  const browser = await chromium.launch({executablePath,headless:true,args:['--enable-gpu','--enable-webgl']})
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
    const code = read('main.js')
      .replace('const seed = params.has', 'params.set("seed","341"); const seed = params.has')
      .replaceAll('requestAnimationFrame(render)', 'void 0')
      .replace('render(prev)', 'render(prev);window.firstFrame={scene,renderer,state:life.snapshot()}')
    const bundle = await compile(edition, code)
    page.on('pageerror',err=>console.error(err))
    await page.setContent(read('index.html').replace('/* GAMES */',()=>read('games.css')))
    await page.addScriptTag({content:bundle.outputFiles[0].text})
    await page.waitForFunction(()=>window.firstFrame,null,{timeout:60000})
    const result=await page.evaluate(()=>{
      const {scene,renderer}=window.firstFrame
      const byType = iterable => {
        const counts={}
        for(const o of iterable)counts[o.type]=(counts[o.type]||0)+1
        return counts
      }
      const nodes=[],geometry=new Set(),materials=new Set(),maps=new Set()
      const addTexture=t=>{if(t?.isTexture)maps.add(t)}
      let instanced=0, instanceCount=0
      // Include hidden nodes. Count by object identity rather than name or texture pixels.
      scene.traverse(o=>{
        nodes.push(o)
        if(o.geometry)geometry.add(o.geometry)
        if(o.isInstancedMesh){instanced++;instanceCount+=o.count}
        for(const m of [o.material].flat())if(m?.isMaterial)materials.add(m)
      })
      for(const m of materials){
        Object.values(m).forEach(addTexture)
        for(const u of Object.values(m.uniforms||{})){
          if(Array.isArray(u?.value))u.value.forEach(addTexture)
          else addTexture(u?.value)
        }
      }
      return {seed:341,nodes:nodes.length,nodeTypes:byType(nodes),meshes:nodes.filter(n=>n.isMesh).length,
        instanced,instanceCount,geometries:geometry.size,materials:materials.size,materialTypes:byType(materials),
        textures:maps.size,canvasTextures:[...maps].filter(t=>t.isCanvasTexture).length,
        renderTargets:[...maps].filter(t=>t.isRenderTargetTexture).length,
        frame:{triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}}
    })
    console.log(JSON.stringify({files,result},null,2))
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
