'use strict';
// Presentation only: enhance the publisher-generated current hero, never the
// source data, standings, archive, collection or rollover logic.
(() => {
  if (document.body.dataset.page !== 'current') return;
  const car = document.getElementById('challenge-car');
  const track = document.getElementById('challenge-track');
  const category = document.getElementById('challenge-category');
  if (!car || !track || car.closest('.challenge-details')) return;
  const parts = track.textContent.split(' · ').map(value => value.trim()).filter(Boolean);
  // The authoritative renderer emits track, optional layout, and game in order.
  const game = parts[parts.length - 1] === 'Automobilista 2' ? parts.pop() : '';
  if (!parts.length) return;
  const circuit = parts.shift();
  const layout = parts.join(' · ');
  const key = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\bde\b/g, ' ').replace(/\s+/g, ' ').trim();
  const details = document.createElement('dl');
  details.className = 'challenge-details';
  function field(label, element) {
    const group = document.createElement('div');
    group.className = 'challenge-detail';
    const term = document.createElement('dt');
    term.textContent = label;
    const value = document.createElement('dd');
    value.append(element);
    group.append(term, value);
    details.append(group);
    return value;
  }
  car.before(details);
  track.textContent = circuit;
  track.classList.add('hero-challenge');
  const trackValue = field('Track', track);
  if (layout && key(layout) !== key(circuit)) {
    const note = document.createElement('p');
    note.className = 'challenge-layout';
    note.textContent = 'Layout: ' + layout;
    trackValue.append(note);
  }
  const carValue = field('Car', car);
  if (category) carValue.append(category);
  if (game) {
    const note = document.createElement('p');
    note.className = 'challenge-game';
    note.textContent = game;
    details.after(note);
  }
})();
