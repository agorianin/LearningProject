// First visit: pick a nickname. It stays in this browser.
import { h } from '../ui/dom.js';
import { planet, sprite } from '../ui/sprites.js';

export function welcomeScreen(ctx) {
  const input = h('input', { class: 'answer-input', type: 'text', maxlength: 20, autocomplete: 'off', spellcheck: 'false' });
  const error = h('p', { class: 'form-error', role: 'alert' });
  const submit = (e) => {
    e.preventDefault();
    const nickname = input.value.trim();
    if (!nickname) { error.textContent = 'כתוב כינוי כדי להתחיל.'; return; }
    ctx.store.update((_, player) => { player.nickname = nickname; });
    ctx.reload();
  };
  return {
    title: 'ברוך הבא',
    bare: true,
    el: h('section', { class: 'welcome' },
      h('div', { class: 'welcome-sky', 'aria-hidden': 'true' }, planet('english'), sprite('astronaut')),
      h('form', { class: 'panel', onsubmit: submit },
        h('h1', {}, 'ברוך הבא לצוות החלל!'),
        h('p', {}, 'חמישה כוכבים מחכים לך. בכל כוכב לומדים, חופרים עפרות ובונים איתן חללית ובסיס.'),
        h('label', { class: 'prompt' }, 'איך לקרוא לך?', input),
        error,
        h('button', { class: 'btn btn-main', type: 'submit' }, 'להמריא'))),
    mounted: () => input.focus(),
  };
}
