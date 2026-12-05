// Site-wide copy and settings. Brand basics are tracked in docs/brand.md.

export const site = {
  /** Services are sold under Kate's own name. */
  name: 'Kate Chalmers',
  role: 'Product development for sustainable womenswear',
  tagline: 'From sketch to factory-ready, with fewer physical samples.',
  description:
    'Tech packs, 3D digital samples and product development for small sustainable womenswear labels.',
  email: 'hello@example.com',
};

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/services/', label: 'Services' },
  { href: '/samples/', label: 'Sample room', flag: 'sampleRoom' as const },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
];

export interface Service {
  id: string;
  name: string;
  price: string;
  priceNote: string;
  summary: string;
  includes: string[];
  available: string;
  featured?: boolean;
}

/** Prices from the business plan, in NZD. */
export const services: Service[] = [
  {
    id: 'tech-pack',
    name: 'Tech pack',
    price: '$350',
    priceNote: 'NZD per style',
    summary: 'A factory-ready tech pack your manufacturer can quote and sample from.',
    includes: ['Illustrator flats, front and back', 'Spec sheet and points of measure', 'Bill of materials', 'Construction notes', 'One round of revisions'],
    available: 'Available now',
  },
  {
    id: '3d-sample',
    name: '3D sample',
    price: '$450',
    priceNote: 'NZD per style',
    summary: 'A realistic 3D garment for line reviews, pre-orders and pitches, before a physical sample exists.',
    includes: ['CLO3D garment from your pattern or tech pack', '3 colourway renders', 'Turntable video', 'Interactive 3D link for your team'],
    available: 'From mid-2027',
    featured: true,
  },
  {
    id: 'bundle',
    name: 'Tech pack + 3D sample',
    price: '$700',
    priceNote: 'NZD per style',
    summary: 'Everything above, for styles going from idea to pre-order.',
    includes: ['Full tech pack', '3D sample with 3 colourways', 'Turntable video'],
    available: 'From mid-2027',
  },
  {
    id: 'development',
    name: 'Full development',
    price: 'Quoted',
    priceNote: 'per project',
    summary: 'Pattern, 3D sample, fabric and factory sourcing, and sample follow-up.',
    includes: ['Pattern (graded by a specialist)', 'Fabric and trim sourcing', 'Factory introductions and sample follow-up'],
    available: 'From 2028',
  },
];

export const terms = [
  'Fixed prices per style. Discounts for 3 or more styles sharing a block or fabric.',
  '50% deposit to start, 50% on delivery.',
  'You own the final designs. Kate keeps her underlying blocks and templates.',
  'Your designs stay confidential until you launch.',
];
