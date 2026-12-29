// Modules run once, yet each replacement body needs fresh bindings. Abort only
// at the actual swap so the outgoing page remains intact through a fallback fade.
let page = new AbortController();
let mounting = false;
export let restoreY;

document.addEventListener('astro:before-swap', event => {
  const swap = event.swap;
  const savedY = event.navigationType === 'traverse' ? history.state?.scrollY : undefined;
  event.swap = () => {
    page.abort();
    mounting = true;
    page = new AbortController();
    restoreY = savedY;
    swap();
  };
});
document.addEventListener('astro:page-load', () => { mounting = false; });

export function onPage(setup) {
  let previous;
  const mount = () => {
    if (previous === page) return;
    previous = page;
    setup(page.signal);
  };
  // Also support initial loads and legacy pages without the client router.
  if (!mounting) mount();
  document.addEventListener('astro:page-load', mount);
}
