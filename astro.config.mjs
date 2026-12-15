import { defineConfig } from 'astro/config';

/* Libraries that load late (the 3D views are imported on demand).
   Listing them here lets the dev server prepare them at start-up,
   so the page does not reload itself the first time you scroll to them. */
const deps = [
  'gsap', 'gsap/ScrollTrigger', 'gsap/SplitText', 'gsap/Flip', 'gsap/Draggable',
  'gsap/InertiaPlugin', 'gsap/ScrambleTextPlugin', 'gsap/CustomEase', 'lenis',
  'three',
  'three/addons/loaders/GLTFLoader.js', 'three/addons/loaders/DRACOLoader.js',
  'three/addons/libs/meshopt_decoder.module.js',
  'three/addons/environments/RoomEnvironment.js',
  'three/addons/postprocessing/EffectComposer.js', 'three/addons/postprocessing/RenderPass.js',
  'three/addons/postprocessing/ShaderPass.js', 'three/addons/postprocessing/OutputPass.js',
  'three/addons/lines/LineSegments2.js', 'three/addons/lines/LineSegmentsGeometry.js', 'three/addons/lines/LineMaterial.js',
  'three/addons/utils/BufferGeometryUtils.js',
];

export default defineConfig({
  site: 'https://astreia.space',
  vite: { optimizeDeps: { include: deps } },
});
