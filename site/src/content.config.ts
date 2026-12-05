import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const garments = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/garments' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    /** Path under /public, written by the pipeline: /models/<slug>.glb */
    model: z.string().regex(/^\/models\/[a-z0-9-]+\.glb$/),
    fabric: z.object({
      fibre: z.string(),
      weightGsm: z.number().optional(),
      mill: z.string().optional(),
    }),
    /** Display order of colourways. `name` must match a KHR_materials_variants name in the glb. */
    variants: z
      .array(
        z.object({
          name: z.string(),
          label: z.string(),
          swatch: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        }),
      )
      .min(1),
    /** True for placeholder assets: shown with a "Sample asset" badge, never on the public site. */
    sample: z.boolean().default(false),
    credit: z.string().optional(),
    order: z.number().default(100),
  }),
});

export const collections = { garments };
