/* Home page entry: libraries first, then choreography, then the motion layer. */
import './globals.js';
import './main.js';
import './motion.js';
import './craft.js';
import { initLoopVideo } from './loopvideo.js';
initLoopVideo(); /* loop test: Line 3D vs rendered video */

/* The 3D loop (three.js + model) loads only as the Loop section approaches. */
const loop = document.getElementById('loop');
if (loop) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      import('./loop3d.js');
    }
  }, { rootMargin: '150% 0px' });
  io.observe(loop);
}

