import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = (path) => readFileSync(path, 'utf8')
const embedded = {}
for (const name of readdirSync('assets')) {
  const ext = name.split('.').pop()
  embedded[name] =
    'data:image/' +
    ({ svg: 'svg+xml', jpg: 'jpeg', ico: 'x-icon' }[ext] || ext) +
    ';base64,' +
    readFileSync('assets/' + name).toString('base64')
}
const html = read('index.html')
  .replace('<script src="saver.js"></script>', () => '<script>' + read('saver.js') + '</script>')
  .replace('<link rel="stylesheet" href="../power.css" />', () => '<style>' + read('../power.css') + '</style>')
  .replace('<script src="../power.js" data-system="xp"></script>', () => '<script data-system="xp">' + read('../power.js') + '</script>')
  .replace('<script src="../webview.js"></script>', () => '<script>' + read('../webview.js') + '</script>')
  .replace(/<link rel="stylesheet" href="xp.css"\s*\/?>/, () => '<style>' + read('xp.css') + '</style>')
  .replace(/assets\/windows-off.png/g, embedded['windows-off.png'])
  .replace(
    '<script src="desktop.js"></script>',
    () =>
      '<script>window.embedded=' +
      JSON.stringify(embedded) +
      '</script>\n<script>' +
      read('desktop.js') +
      '</script>'
  )
  .replace('<script src="spider.js"></script>', () => '<script>' + read('spider.js') + '</script>')
  .replace('<script src="apps.js"></script>', () => '<script>' + read('apps.js') + '</script>')
writeFileSync('WindowsXP.html', html)
