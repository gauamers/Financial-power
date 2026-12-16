'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('index.html carrega todas as folhas CSS locais', () => {
  const links = [...index.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map(x => x[1]);
  assert.equal(links.length, 6);
  links.forEach(file => assert.ok(fs.existsSync(path.join(root, file)), 'CSS inexistente: ' + file));
});

test('ordem de scripts preserva dependências e motor transversal', () => {
  const scripts = [...index.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map(x => x[1]);
  assert.deepEqual(scripts, [
    'js/app.js',
    'js/porquinho-v13.js',
    'js/porquinho-v15.js',
    'js/financial-engine.js',
    'js/porquinho-v16.js'
  ]);
  scripts.forEach(file => assert.ok(fs.existsSync(path.join(root, file)), 'JavaScript inexistente: ' + file));
});

test('a página declara a versão publicada e não usa a vista independente do FIG', () => {
  assert.match(index, /name="porquinho-version" content="16\.5"/);
  assert.doesNotMatch(index, /id="view-intelligence"/);
});
