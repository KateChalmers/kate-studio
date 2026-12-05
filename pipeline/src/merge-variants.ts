import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Document, Material, NodeIO, Primitive } from '@gltf-transform/core';
import { KHRMaterialsVariants } from '@gltf-transform/extensions';
import { mergeDocuments, prune, unpartition } from '@gltf-transform/functions';

/**
 * garment.json, written next to the per-colourway exports.
 * CLO exports one file per colourway; each lists the same meshes with different materials.
 */
export interface GarmentManifest {
  slug: string;
  title: string;
  /** In display order. The first variant is the default material set. */
  variants: { name: string; file: string }[];
}

export async function readManifest(garmentDir: string): Promise<GarmentManifest> {
  const raw = await readFile(path.join(garmentDir, 'garment.json'), 'utf8');
  const manifest = JSON.parse(raw) as GarmentManifest;
  if (!manifest.slug || !Array.isArray(manifest.variants) || manifest.variants.length === 0) {
    throw new Error(`${garmentDir}/garment.json needs a slug and at least one variant`);
  }
  const names = manifest.variants.map((v) => v.name);
  if (new Set(names).size !== names.length) {
    throw new Error(`${manifest.slug}: duplicate variant names in garment.json`);
  }
  return manifest;
}

/** Primitives in a stable order (scene traversal order), so variant files can be matched up. */
function listPrimitives(doc: Document): Primitive[] {
  const prims: Primitive[] = [];
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  if (!scene) throw new Error('document has no scene');
  scene.traverse((node) => {
    const mesh = node.getMesh();
    if (mesh) prims.push(...mesh.listPrimitives());
  });
  return prims;
}

/**
 * Merges one export per colourway into a single document using KHR_materials_variants.
 * Geometry comes from the first export; later exports contribute only their materials.
 */
export async function mergeVariants(io: NodeIO, garmentDir: string): Promise<{ doc: Document; manifest: GarmentManifest }> {
  const manifest = await readManifest(garmentDir);
  const [first, ...rest] = manifest.variants;

  const doc = await io.read(path.join(garmentDir, first.file));
  const baseScene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  const basePrims = listPrimitives(doc);

  const materialSets: Material[][] = [
    basePrims.map((p) => {
      const m = p.getMaterial();
      if (!m) throw new Error(`${manifest.slug}/${first.file}: a primitive has no material`);
      return m;
    }),
  ];

  for (const variant of rest) {
    const source = await io.read(path.join(garmentDir, variant.file));
    const sourcePrims = listPrimitives(source);
    if (sourcePrims.length !== basePrims.length) {
      throw new Error(
        `${manifest.slug}/${variant.file}: ${sourcePrims.length} primitives, expected ${basePrims.length}. ` +
          'Each colourway export must contain the same garment pieces.',
      );
    }
    const map = mergeDocuments(doc, source);
    materialSets.push(
      sourcePrims.map((p) => {
        const m = p.getMaterial();
        if (!m) throw new Error(`${manifest.slug}/${variant.file}: a primitive has no material`);
        return map.get(m) as Material;
      }),
    );
  }

  // Drop the scenes and geometry that came in with the extra exports; their materials stay referenced by mappings.
  for (const scene of doc.getRoot().listScenes()) {
    if (scene !== baseScene) scene.dispose();
  }
  doc.getRoot().setDefaultScene(baseScene ?? null);

  const ext = doc.createExtension(KHRMaterialsVariants);
  const variants = manifest.variants.map((v) => ext.createVariant(v.name));

  basePrims.forEach((prim, i) => {
    const list = ext.createMappingList();
    // Group variants that share a material (after dedup they may coincide).
    const byMaterial = new Map<Material, number[]>();
    materialSets.forEach((set, v) => {
      const mat = set[i];
      byMaterial.set(mat, [...(byMaterial.get(mat) ?? []), v]);
    });
    for (const [mat, idx] of byMaterial) {
      const mapping = ext.createMapping().setMaterial(mat);
      idx.forEach((v) => mapping.addVariant(variants[v]));
      list.addMapping(mapping);
    }
    prim.setExtension('KHR_materials_variants', list);
  });

  await doc.transform(prune(), unpartition());
  return { doc, manifest };
}

/** Variant names stored in a document, in order. */
export function listVariantNames(doc: Document): string[] {
  const ext = doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === 'KHR_materials_variants') as
    | KHRMaterialsVariants
    | undefined;
  return ext ? ext.listVariants().map((v) => v.getName()) : [];
}
