/** Everything on the page around the 3D view: the join form, the status line, the chat and the speed numbers. */
import { SHIRTS } from '../shared/protocol.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const canvas = $<HTMLCanvasElement>('view'), labelHost = $('labels'), stats = $('stats');
const form = $<HTMLFormElement>('join'), button = form.querySelector('button')!, nameBox = $<HTMLInputElement>('name'), note = $('note');
const hud = $('hud'), statusLine = $('status'), log = $('log'), line = $<HTMLInputElement>('line');

function warn(problem: string): void {
  note.className = 'bad';
  note.textContent = problem;
}

/** Anything that breaks before the lawn is ready, most likely a browser without WebGL. */
const broken = () => warn('This browser could not draw the lawn. Try a recent Chrome, Edge or Firefox on a computer.');
addEventListener('error', broken);

/** Opens the join form once the lawn is drawn, and again if the server refuses. */
export function ready(problem?: string): void {
  removeEventListener('error', broken);
  if (problem) warn(problem);
  form.hidden = false;
  hud.hidden = true;
  button.disabled = false;
  button.textContent = 'Walk in';
}

export function joined(): void {
  form.hidden = true;
  hud.hidden = false;
}

export function showCount(people: number): void {
  statusLine.className = '';
  statusLine.textContent = people > 1 ? `${people} people on the lawn` : 'Only you on the lawn';
}

export function showOffline(): void {
  statusLine.className = 'offline';
  statusLine.textContent = 'Connection lost. Reconnecting…';
  warn('Cannot reach the game server. Still trying…');
}

/** Adds a chat line, or an event that fades from the log when `who` is null. */
export function addLine(who: string | null, text: string): void {
  const li = document.createElement('li');
  if (who === null) {
    li.className = 'event';
    setTimeout(() => li.remove(), 8000);
  } else {
    const b = document.createElement('b');
    b.textContent = `${who}: `;
    li.append(b);
  }
  li.append(text);
  log.append(li);
  while (log.childElementCount > 9) log.firstElementChild!.remove();
}

/** localStorage, which throws in some private windows. */
const memory = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch { /* Not remembered, then. */ }
  },
};

const lastShirt = Number(memory.get('shirt') ?? Math.floor(Math.random() * SHIRTS.length));
SHIRTS.forEach(({ name, colour }, i) => {
  const label = document.createElement('label'), input = document.createElement('input'), dot = document.createElement('span');
  Object.assign(input, { type: 'radio', name: 'shirt', value: String(i), checked: i === lastShirt, ariaLabel: name });
  dot.style.background = colour;
  label.append(input, dot);
  $('shirts').append(label);
});
nameBox.value = memory.get('name') ?? '';

export function onJoin(join: (name: string, shirt: number) => void): void {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameBox.value.trim(), shirt = Number(new FormData(form).get('shirt') ?? 0);
    if (!name || button.disabled) return;
    memory.set('name', name);
    memory.set('shirt', String(shirt));
    button.disabled = true;
    button.textContent = 'Joining…';
    nameBox.blur();
    join(name, shirt);
  });
}

export function onChat(say: (text: string) => void): void {
  $('say').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = line.value.trim();
    if (text) say(text);
    line.value = '';
    line.blur();
  });
}

addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    stats.hidden = !stats.hidden;
  }
  if (e.code === 'Enter' && !hud.hidden && document.activeElement !== line) {
    e.preventDefault();
    line.focus();
  }
  if (e.code === 'Escape' && document.activeElement === line) line.blur();
});
