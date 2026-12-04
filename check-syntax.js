const fs = require('node:fs');
const path = require('node:path');

const roots = ['src', 'tests'];
const archivos = [];
for (const root of roots) {
  for (const dir of ['src', 'tests']) {
    // collect recursively
  }
}
function recolectar(dir) {
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entrada.name);
    if (entrada.isDirectory()) recolectar(full);
    else if (entrada.name.endsWith('.js')) archivos.push(full);
  }
}
recolectar('src');
recolectar('tests');

let fallos = 0;
for (const archivo of archivos) {
  try {
    require('node:child_process').execFileSync('node', ['--check', archivo], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    console.log('OK  ' + archivo);
  } catch (e) {
    fallos++;
    console.log('ERR ' + archivo);
    console.log(e.stdout || e.message || String(e));
  }
}
console.log('\nTotal archivos:', archivos.length);
console.log('Fallos de sintaxis:', fallos);
process.exit(fallos > 0 ? 1 : 0);
