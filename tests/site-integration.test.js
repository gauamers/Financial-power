'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('index.html carrega todas as folhas CSS locais', () => {
  const links = [...index.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map(x => x[1]);
  assert.equal(links.length, 8);
  links.forEach(file => assert.ok(fs.existsSync(path.join(root, file)), 'CSS inexistente: ' + file));
});

test('ordem de scripts preserva dependências e motor transversal', () => {
  const scripts = [...index.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map(x => x[1]);
  assert.deepEqual(scripts, [
    'js/app.js',
    'js/porquinho-v13.js',
    'js/porquinho-v15.js',
    'js/financial-engine.js',
    'js/porquinho-v16.js',
    'js/responsive.js',
    'js/navigation-hub.js'
  ]);
  scripts.forEach(file => assert.ok(fs.existsSync(path.join(root, file)), 'JavaScript inexistente: ' + file));
});

test('a visão de inteligência foi integrada à nova arquitetura modular', () => {
  assert.match(index, /name="porquinho-version" content="17\.1"/);
  assert.match(index, /id="view-intelligence"/);
  assert.match(index, /id="view-forecast"/);
  assert.match(index, /id="intelligenceMount"/);
});

test('V17 inclui uma vista específica para Despesas', () => { assert.match(index, /id="view-expenses"/); });

test('OUTEXT declara viewport seguro e carrega a camada responsiva por último', () => {
  assert.match(index, /name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover"/);
  assert.match(index, /href="css\/responsive\.css"/);
  assert.match(index, /src="js\/responsive\.js"/);
  assert.ok(index.indexOf('js/responsive.js') > index.indexOf('js/porquinho-v16.js'));
  assert.ok(index.indexOf('js/navigation-hub.js') > index.indexOf('js/responsive.js'));
});

test('OUTEXT cobre reflow móvel, horizontal, tablet, quadrado, desktop compacto e ultrawide', () => {
  const css = fs.readFileSync(path.join(root, 'css/responsive.css'), 'utf8');
  [
    'max-width:380px',
    'max-width:600px',
    'max-height:520px',
    'orientation:landscape',
    'min-aspect-ratio:9/10',
    'max-width:900px',
    'min-width:1701px',
    '.outext-touch-desktop'
  ].forEach(rule => assert.ok(css.includes(rule), 'Regra OUTEXT ausente: ' + rule));
  assert.doesNotMatch(css, /user-scalable=no|maximum-scale\s*=\s*1|zoom\s*:/i);
});

test('OUTEXT recupera a composição móvel sem depender do user-agent', () => {
  const js = fs.readFileSync(path.join(root, 'js/responsive.js'), 'utf8');
  assert.match(js, /pointer:\s*coarse/);
  assert.match(js, /hover:\s*none/);
  assert.match(js, /screen\.width/);
  assert.match(js, /outext-touch-desktop/);
  assert.doesNotMatch(js, /navigator\.userAgent/);
});

test('OUTEXT mantém tipografia de campos limitada a toque móvel', () => {
  const css = fs.readFileSync(path.join(root, 'css/responsive.css'), 'utf8');
  assert.match(css, /@media\(max-width:760px\) and \(pointer:coarse\)\{input,select,textarea\{font-size:max\(16px,1em\)\}\}/);
  assert.doesNotMatch(css, /^input,select,textarea\{font-size:max\(16px,1em\)\}/m);
});

test('não existem módulos-esqueleto ou ficheiros vazios apresentados como arquitectura activa', () => {
  const unused = [
    'js/modules.js','js/calculations.js','js/charts.js','js/finance.js',
    'js/settings.js','js/storage.js','js/transactions.js','js/ui.js',
    'js/validation.js','css/components.css'
  ];
  unused.forEach(file => assert.equal(fs.existsSync(path.join(root,file)), false, 'Ficheiro morto ainda presente: '+file));
});
test('todos os scripts locais carregados têm verificação de sintaxe no workflow', () => {
  const workflow = fs.readFileSync(path.join(root,'.github/workflows/blank.yml'),'utf8');
  const scripts = [...index.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map(x=>x[1]);
  scripts.forEach(file => assert.ok(workflow.includes('node --check '+file), 'Script sem node --check: '+file));
});
