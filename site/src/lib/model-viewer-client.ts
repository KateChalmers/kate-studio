// Client-side setup for <model-viewer>, shared by every component that shows a garment.
import { ModelViewerElement } from '@google/model-viewer';

// Garments are Meshopt-compressed by the pipeline. model-viewer only enables its bundled Meshopt decoder once a
// location is set; it loads this (self-hosted, empty) script first, so no third-party CDN is involved.
ModelViewerElement.meshoptDecoderLocation = '/vendor/meshopt-ready.js';

export { ModelViewerElement };
