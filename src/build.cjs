const fs = require('fs'),
  esbuild = require('esbuild')
const html = fs.readFileSync('index.html', 'utf8').replace('/* GAMES */', () => fs.readFileSync('games.css', 'utf8'))
const bundle = esbuild.buildSync({
  entryPoints: ['main.js'],
  write: false,
  bundle: true,
  minify: true,
  legalComments: 'none',
  format: 'iife',
  target: 'es2020',
}).outputFiles[0].text
const license = fs.readFileSync('node_modules/three/LICENSE', 'utf8')
const namesLicense = fs.readFileSync('Gimei-LICENSE.txt', 'utf8')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/BE-KOBE-v0.5.0.html',
  html.replace(
    '<!-- BUNDLE -->',
    () =>
      '<!-- Gimei | https://github.com/willnet/gimei\n' +
      namesLicense +
      ' -->\n<!-- Three.js | ' +
      license +
      ' -->\n<script>' +
      bundle.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  ),
)
