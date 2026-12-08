/* Home page entry: libraries first, then choreography, then the motion layer. */
import './globals.js';
import './main.js';
import './motion.js';
import './craft.js';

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

/* Drawn 3D: Tessera and Thor as engineering drawings that turn solid (hero on scroll, products on hover). */
import('./drawn3d.js');
