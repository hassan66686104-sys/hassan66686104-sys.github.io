import fs from 'fs'
const d = new URL('../../smart-classroom/', import.meta.url).pathname
let h = fs.readFileSync(d + 'index.html', 'utf8')
h = h.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/, (_, f) => '<style data-inline>' + fs.readFileSync(d + f, 'utf8').replace(/<\/style/g, '<\\/style') + '</style>')
fs.writeFileSync(d + 'index.html', h)
