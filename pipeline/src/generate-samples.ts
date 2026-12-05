// Writes placeholder "CLO-style" exports: one glb per colourway plus garment.json, into pipeline/input/<slug>/.
// These stand in for Kate's real CLO3D exports until she has some.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document } from '@gltf-transform/core';
import { KHRMaterialsSheen } from '@gltf-transform/extensions';
import { normals } from '@gltf-transform/functions';
import { createIO } from './io.ts';
import type { GarmentManifest } from './merge-variants.ts';
import { SAMPLE_GARMENTS, type SampleColourway, type SampleGarment } from './samples/garments.ts';
import { weaveNormalMap } from './samples/weave.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const INPUT_DIR = path.resolve(here, '../input');

/** sRGB hex → linear RGB, as glTF colour factors are linear. */
export function hexToLinear(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return [channel((n >> 16) & 255), channel((n >> 8) & 255), channel(n & 255)];
}

async function buildColourway(garment: SampleGarment, colourway: SampleColourway, weave: Uint8Array): Promise<Document> {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const sheenExt = doc.createExtension(KHRMaterialsSheen);

  const [r, g, b] = hexToLinear(colourway.hex);
  const weaveTexture = doc.createTexture('weave').setImage(weave).setMimeType('image/png');
  const material = doc
    .createMaterial(`${garment.slug}-${colourway.name}`)
    .setBaseColorFactor([r, g, b, 1])
    .setRoughnessFactor(garment.fabric.roughness)
    .setMetallicFactor(0)
    .setDoubleSided(true)
    .setNormalTexture(weaveTexture)
    .setNormalScale(garment.fabric.weave);
  // Sheen tinted by the fabric colour itself, so it softens the edges without washing the colour out.
  const tint = (c: number) => c * garment.fabric.sheen;
  material.setExtension(
    'KHR_materials_sheen',
    sheenExt
      .createSheen()
      .setSheenColorFactor([tint(r), tint(g), tint(b)])
      .setSheenRoughnessFactor(garment.fabric.sheenRoughness),
  );

  const scene = doc.createScene(garment.title);
  const root = doc.createNode(garment.slug);
  scene.addChild(root);

  for (const piece of garment.pieces()) {
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(piece.mesh.positions).setBuffer(buffer))
      .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(piece.mesh.uvs).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(piece.mesh.indices).setBuffer(buffer))
      .setMaterial(material);
    const mesh = doc.createMesh(piece.name).addPrimitive(prim);
    root.addChild(doc.createNode(piece.name).setMesh(mesh));
  }
  await doc.transform(normals({ overwrite: true }));
  return doc;
}

export async function writeSampleGarment(garment: SampleGarment, outRoot: string): Promise<string> {
  const io = await createIO();
  const dir = path.join(outRoot, garment.slug);
  await mkdir(dir, { recursive: true });
  const weave = weaveNormalMap();
  const manifest: GarmentManifest = { slug: garment.slug, title: garment.title, variants: [] };
  for (const colourway of garment.colourways) {
    const file = `${colourway.name}.glb`;
    await io.write(path.join(dir, file), await buildColourway(garment, colourway, weave));
    manifest.variants.push({ name: colourway.name, file });
  }
  await writeFile(path.join(dir, 'garment.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return dir;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const garment of SAMPLE_GARMENTS) {
    const dir = await writeSampleGarment(garment, INPUT_DIR);
    console.log(`wrote ${path.relative(process.cwd(), dir)} (${garment.colourways.map((c) => c.name).join(', ')})`);
  }
}
