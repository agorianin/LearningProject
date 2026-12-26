// Tiny DOM helpers. Lesson text is always inserted as text nodes, never as HTML.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'style') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/** The same for drawings made of lines. */
export function svg(tag, attributes = {}, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  el.append(...children.flat(Infinity).filter(Boolean));
  return el;
}

/** Lesson text to nodes: `left to right` runs and **bold**. */
export function rich(text) {
  return String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return h('strong', {}, part.slice(2, -2));
    if (!part.startsWith('`')) return part;
    const run = part.slice(1, -1);
    if (/[\u05d0-\u05ea]/.test(run)) return h('bdi', { class: 'run run-code', dir: 'rtl' }, run);
    if (/[A-Za-z]/.test(run)) return h('bdi', { class: 'run run-latin', dir: 'ltr', lang: 'en' }, run);
    return h('bdi', { class: 'run run-math', dir: 'ltr' }, run);
  });
}

export const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A question with two buttons. Resolves to true or false. */
export function confirmDialog({ title, text, yes, no }) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { class: 'panel dialog' },
      h('h2', {}, title),
      h('p', {}, text),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-main', onclick: () => dialog.close('no') }, no),
        h('button', { class: 'btn', onclick: () => dialog.close('yes') }, yes)));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(dialog.returnValue === 'yes'); });
    document.body.append(dialog);
    dialog.showModal();
  });
}
