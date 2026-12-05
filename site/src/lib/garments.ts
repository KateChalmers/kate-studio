import { getCollection } from 'astro:content';

export async function getGarments() {
  const garments = await getCollection('garments');
  return garments.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}
