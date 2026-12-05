import type { Document } from '@gltf-transform/core';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

/** Size budget per garment (≤ 5 MB, interactive in under 3 s on 4G). */
export const MAX_GARMENT_BYTES = 5 * 1024 * 1024;

export async function optimise(doc: Document): Promise<void> {
  await MeshoptEncoder.ready;
  await doc.transform(dedup(), weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
}
