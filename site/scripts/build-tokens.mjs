// Generates src/design/tokens.css (CSS custom properties) from src/design/tokens.json (W3C/DTCG design tokens).
// Naming matches @jchalmers811/tokens: color.bg.default → --ts-color-bg-default, brand.radius-button →
// --ts-brand-radius-button. A reference such as {brand.primary} becomes var(--ts-brand-primary).
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PREFIX = 'ts';
const src = fileURLToPath(new URL('../src/design/tokens.json', import.meta.url));
const out = fileURLToPath(new URL('../src/design/tokens.css', import.meta.url));

const varName = (pathParts) => `--${PREFIX}-${pathParts.join('-')}`;

const formatValue = (value) => {
  if (Array.isArray(value)) return value.map((v) => (/\s/.test(v) ? `'${v}'` : v)).join(', ');
  const text = String(value);
  const ref = text.match(/^\{([^}]+)\}$/);
  return ref ? `var(${varName(ref[1].split('.'))})` : text;
};

const tokens = JSON.parse(await readFile(src, 'utf8'));
const known = new Set();
const lines = [];
const walk = (node, pathParts) => {
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$') || !child || typeof child !== 'object') continue;
    const here = [...pathParts, key];
    if ('$value' in child) {
      known.add(here.join('.'));
      lines.push(`  ${varName(here)}: ${formatValue(child.$value)};`);
    } else {
      walk(child, here);
    }
  }
};
walk(tokens, []);

// Fail on references to tokens that don't exist, rather than shipping a broken var().
for (const line of lines) {
  for (const [, name] of line.matchAll(/var\(--ts-([a-z0-9-]+)\)/g)) {
    const exists = [...known].some((path) => path.replaceAll('.', '-') === name);
    if (!exists) throw new Error(`tokens.json: unresolved reference to ${name} in "${line.trim()}"`);
  }
}

await writeFile(
  out,
  `/* Generated from tokens.json by scripts/build-tokens.mjs. Do not edit by hand. */\n:root {\n${lines.join('\n')}\n}\n`,
);
console.log(`tokens: wrote ${lines.length} custom properties`);
