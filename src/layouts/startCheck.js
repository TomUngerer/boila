// The app never started on this page (its code can't be loaded, or isn't code): nothing in it can say so, this does.
// Written into every page as it is (AppPage.astro), so it needs no other file. No newer syntax than the oldest phone reads.
// After 20 s in front of someone, the "app won't open" card shows. If the app was only slow and starts after all, it goes.
(() => {
  const card = document.getElementById('not-started');
  if (!card) return;
  const part = (name) => card.querySelector('[data-' + name + ']');
  if (document.documentElement.lang === 'fr') card.querySelectorAll('[data-fr]').forEach((el) => { el.textContent = el.dataset.fr; });
  part('reload').addEventListener('click', () => location.reload());
  let seen = 0;
  const timer = setInterval(() => {
    const island = document.querySelector('astro-island');
    if (island && island.children.length) {
      card.hidden = true;
      clearInterval(timer);
      return;
    }
    if (document.hidden) return;
    seen += 1;
    part('online').hidden = !navigator.onLine;
    part('offline').hidden = navigator.onLine;
    if (seen >= 20) card.hidden = false;
  }, 1000);
})();
