// Builds every garment in pipeline/input/<slug>/ into site/public/models/<slug>.glb.
import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIO } from './io.ts';
import { listVariantNames, mergeVariants } from './merge-variants.ts';
import { MAX_GARMENT_BYTES, optimise } from './optimise.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
export const INPUT_DIR = path.resolve(here, '../input');
export const OUTPUT_DIR = path.resolve(here, '../../site/public/models');

export interface BuildReport {
  slug: string;
  bytes: number;
  variants: string[];
  triangles: number;
  overBudget: boolean;
}

export async function buildGarment(garmentDir: string, outDir: string): Promise<BuildReport> {
  const io = await createIO();
  const { doc, manifest } = await mergeVariants(io, garmentDir);
  await optimise(doc);

  await mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, `${manifest.slug}.glb`);
  await io.write(outFile, doc);
  const { size } = await stat(outFile);

  let triangles = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const count = prim.getIndices()?.getCount() ?? prim.getAttribute('POSITION')?.getCount() ?? 0;
      triangles += count / 3;
    }
  }
  return { slug: manifest.slug, bytes: size, variants: listVariantNames(doc), triangles, overBudget: size > MAX_GARMENT_BYTES };
}

async function main() {
  const entries = await readdir(INPUT_DIR, { withFileTypes: true });
  const dirs = entries.filter((e) => e.isDirectory()).map((e) => path.join(INPUT_DIR, e.name));
  if (dirs.length === 0) {
    console.error(`No garments in ${INPUT_DIR}. Run "npm run samples" first.`);
    process.exit(1);
  }
  const reports: BuildReport[] = [];
  for (const dir of dirs) reports.push(await buildGarment(dir, OUTPUT_DIR));

  console.table(
    reports.map((r) => ({
      garment: r.slug,
      size: `${(r.bytes / 1024).toFixed(0)} KB`,
      triangles: Math.round(r.triangles),
      variants: r.variants.join(', '),
      budget: r.overBudget ? 'OVER 5 MB' : 'ok',
    })),
  );
  if (reports.some((r) => r.overBudget)) {
    console.error('One or more garments are over the 5 MB budget.');
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
