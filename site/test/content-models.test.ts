// Every garment's content entry must match the glb the pipeline wrote: file exists, variant names and order agree.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { createIO } from '../../pipeline/src/io.ts';
import { listVariantNames } from '../../pipeline/src/merge-variants.ts';
import { MAX_GARMENT_BYTES } from '../../pipeline/src/optimise.ts';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(siteDir, 'src/content/garments');

const files = (await readdir(contentDir)).filter((f) => f.endsWith('.md'));

describe('garment content matches built models', () => {
  it('has garments', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    it(file, async () => {
      const raw = await readFile(path.join(contentDir, file), 'utf8');
      const frontmatter = parse(raw.split(/^---$/m)[1]) as { model: string; variants: { name: string }[] };
      const glb = path.join(siteDir, 'public', frontmatter.model);

      const { size } = await stat(glb);
      expect(size).toBeLessThan(MAX_GARMENT_BYTES);

      const io = await createIO();
      const doc = await io.read(glb);
      expect(listVariantNames(doc)).toEqual(frontmatter.variants.map((v) => v.name));
    });
  }
});
