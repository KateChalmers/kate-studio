import { type MeshData, strap, tube } from './geometry.ts';

export interface FabricLook {
  roughness: number;
  /** 0–1: how strong the soft sheen of the fibre is. */
  sheen: number;
  sheenRoughness: number;
  /** Normal map strength for the weave. */
  weave: number;
}

export interface SampleColourway {
  name: string;
  /** sRGB hex. */
  hex: string;
}

export interface SampleGarment {
  slug: string;
  title: string;
  fabric: FabricLook;
  colourways: SampleColourway[];
  pieces: () => { name: string; mesh: MeshData }[];
}

const LINEN: FabricLook = { roughness: 0.92, sheen: 0.25, sheenRoughness: 0.7, weave: 0.9 };
const TENCEL: FabricLook = { roughness: 0.78, sheen: 0.6, sheenRoughness: 0.45, weave: 0.35 };
const HEMP: FabricLook = { roughness: 0.95, sheen: 0.2, sheenRoughness: 0.8, weave: 1.0 };

export const SAMPLE_GARMENTS: SampleGarment[] = [
  {
    slug: 'linen-midi-skirt',
    title: 'Linen midi skirt',
    fabric: LINEN,
    colourways: [
      { name: 'oat', hex: '#CDBFA6' },
      { name: 'sage', hex: '#8E9C80' },
      { name: 'clay', hex: '#B0644A' },
    ],
    pieces: () => [
      {
        name: 'waistband',
        mesh: tube([
          { y: 1.035, rx: 0.132, rz: 0.1 },
          { y: 1.0, rx: 0.133, rz: 0.101 },
        ], 96, 2),
      },
      {
        name: 'skirt',
        mesh: tube([
          { y: 1.0, rx: 0.132, rz: 0.1 },
          { y: 0.84, rx: 0.185, rz: 0.135, fold: 0.01, folds: 9 },
          { y: 0.58, rx: 0.25, rz: 0.21, fold: 0.05, folds: 9 },
          { y: 0.34, rx: 0.31, rz: 0.27, fold: 0.09, folds: 9 },
        ]),
      },
    ],
  },
  {
    slug: 'tencel-wrap-dress',
    title: 'Tencel wrap dress',
    fabric: TENCEL,
    colourways: [
      { name: 'ink', hex: '#23304A' },
      { name: 'rust', hex: '#9A4A2C' },
      { name: 'sand', hex: '#D9C7A7' },
    ],
    pieces: () => [
      {
        name: 'bodice',
        mesh: tube([
          { y: 1.32, rx: 0.15, rz: 0.1 },
          { y: 1.25, rx: 0.17, rz: 0.125 },
          { y: 1.16, rx: 0.142, rz: 0.104 },
          { y: 1.03, rx: 0.13, rz: 0.096 },
        ]),
      },
      {
        name: 'tie',
        mesh: tube([
          { y: 1.04, rx: 0.136, rz: 0.102 },
          { y: 1.012, rx: 0.137, rz: 0.103 },
        ], 96, 2),
      },
      {
        name: 'skirt',
        mesh: tube([
          { y: 1.03, rx: 0.13, rz: 0.096 },
          { y: 0.87, rx: 0.188, rz: 0.138, fold: 0.012, folds: 7 },
          { y: 0.62, rx: 0.235, rz: 0.19, fold: 0.04, folds: 7 },
          { y: 0.42, rx: 0.275, rz: 0.225, fold: 0.065, folds: 7 },
        ]),
      },
      { name: 'strap-left', mesh: strap([[-0.085, 1.31, 0.09], [-0.095, 1.43, 0.02], [-0.09, 1.31, -0.09]]) },
      { name: 'strap-right', mesh: strap([[0.085, 1.31, 0.09], [0.095, 1.43, 0.02], [0.09, 1.31, -0.09]]) },
    ],
  },
  {
    slug: 'hemp-wide-leg-trouser',
    title: 'Hemp wide-leg trouser',
    fabric: HEMP,
    colourways: [
      { name: 'natural', hex: '#C9B99A' },
      { name: 'charcoal', hex: '#3B3A38' },
      { name: 'olive', hex: '#5E6340' },
    ],
    pieces: () => [
      {
        name: 'waistband',
        mesh: tube([
          { y: 1.06, rx: 0.15, rz: 0.11 },
          { y: 1.02, rx: 0.152, rz: 0.112 },
        ], 96, 2),
      },
      {
        name: 'seat',
        mesh: tube([
          { y: 1.02, rx: 0.152, rz: 0.112 },
          { y: 0.9, rx: 0.188, rz: 0.135 },
          { y: 0.76, rx: 0.186, rz: 0.122 },
        ]),
      },
      ...(['left', 'right'] as const).map((side) => {
        const cx = side === 'left' ? -0.088 : 0.088;
        return {
          name: `leg-${side}`,
          mesh: tube([
            // Leg tops start inside the seat so the join is hidden.
            { y: 0.86, rx: 0.098, rz: 0.118, cx },
            { y: 0.5, rx: 0.115, rz: 0.125, cx: cx * 1.15, fold: 0.015, folds: 5 },
            { y: 0.04, rx: 0.135, rz: 0.13, cx: cx * 1.3, fold: 0.03, folds: 5 },
          ], 64),
        };
      }),
    ],
  },
];
