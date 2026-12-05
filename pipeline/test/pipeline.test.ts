import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { KHRMaterialsVariants, MappingList } from '@gltf-transform/extensions';
import { buildGarment } from '../src/build.ts';
import { hexToLinear, writeSampleGarment } from '../src/generate-samples.ts';
import { createIO } from '../src/io.ts';
import { mergeVariants } from '../src/merge-variants.ts';
import { MAX_GARMENT_BYTES } from '../src/optimise.ts';
import { SAMPLE_GARMENTS } from '../src/samples/garments.ts';

let work: string;
beforeAll(async () => {
  work = await mkdtemp(path.join(tmpdir(), 'kate-pipeline-'));
});
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

describe('pipeline', () => {
  const skirt = SAMPLE_GARMENTS.find((g) => g.slug === 'linen-midi-skirt')!;

  it('merges per-colourway exports into one glb with KHR_materials_variants', async () => {
    const inputDir = await writeSampleGarment(skirt, path.join(work, 'input'));
    const report = await buildGarment(inputDir, path.join(work, 'out'));

    expect(report.variants).toEqual(['oat', 'sage', 'clay']);
    expect(report.bytes).toBeLessThan(MAX_GARMENT_BYTES);
    expect(report.overBudget).toBe(false);

    const io = await createIO();
    const doc = await io.read(path.join(work, 'out', 'linen-midi-skirt.glb'));
    const root = doc.getRoot();
    // Geometry from one export only: two pieces (waistband + skirt).
    expect(root.listMeshes()).toHaveLength(2);
    expect(root.listMaterials()).toHaveLength(3);
    expect(root.listExtensionsUsed().map((e) => e.extensionName)).toEqual(
      expect.arrayContaining(['KHR_materials_variants', 'EXT_meshopt_compression', 'KHR_materials_sheen']),
    );

    // Every primitive maps each variant to a material whose colour matches that colourway.
    const ext = root.listExtensionsUsed().find((e) => e.extensionName === 'KHR_materials_variants') as KHRMaterialsVariants;
    for (const mesh of root.listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const list = prim.getExtension<MappingList>('KHR_materials_variants');
        expect(list).toBeTruthy();
        for (const colourway of skirt.colourways) {
          const variant = ext.listVariants().find((v) => v.getName() === colourway.name)!;
          const mapping = list!.listMappings().find((m) => m.listVariants().includes(variant))!;
          const [r, g, b] = mapping.getMaterial()!.getBaseColorFactor();
          const expected = hexToLinear(colourway.hex);
          expect(r).toBeCloseTo(expected[0], 4);
          expect(g).toBeCloseTo(expected[1], 4);
          expect(b).toBeCloseTo(expected[2], 4);
        }
      }
    }
    // The shared weave texture is stored once.
    expect(root.listTextures()).toHaveLength(1);
  });

  it('rejects a colourway export whose pieces do not match the first', async () => {
    const dress = SAMPLE_GARMENTS.find((g) => g.slug === 'tencel-wrap-dress')!;
    const inputDir = await writeSampleGarment(skirt, path.join(work, 'mismatch'));
    const dressDir = await writeSampleGarment(dress, path.join(work, 'mismatch-src'));
    // Swap one colourway file for a garment with a different number of pieces.
    await writeFile(path.join(inputDir, 'sage.glb'), await readFile(path.join(dressDir, 'ink.glb')));

    const io = await createIO();
    await expect(mergeVariants(io, inputDir)).rejects.toThrow(/same garment pieces/);
  });

  it('rejects duplicate variant names', async () => {
    const inputDir = await writeSampleGarment(skirt, path.join(work, 'dupes'));
    const manifest = JSON.parse(await readFile(path.join(inputDir, 'garment.json'), 'utf8'));
    manifest.variants[1].name = 'oat';
    await writeFile(path.join(inputDir, 'garment.json'), JSON.stringify(manifest));

    const io = await createIO();
    await expect(mergeVariants(io, inputDir)).rejects.toThrow(/duplicate variant names/);
  });
});
