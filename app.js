import { COUNTRIES, splitInternational, toInternational, appLink, webLink } from './phone.js';

const $ = (id) => document.getElementById(id);
const MAX_RECENT = 8;
const DEFAULT_COUNTRY = 'IL'; // for numbers without a +

// Storage can be blocked (private mode); the app still works without it.
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not saved */ }
  },
};

function fillCountries() {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const options = Object.keys(COUNTRIES)
    .map((iso) => [names.of(iso), iso])
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, iso]) => new Option(`${name} (+${COUNTRIES[iso]})`, iso));
  $('country').append(...options);
  $('country').value = DEFAULT_COUNTRY;
}

const currentNumber = () => toInternational($('number').value, $('country').value);

function update() {
  $('code').textContent = `+${COUNTRIES[$('country').value]}`;
  const number = currentNumber();
  $('status').className = '';
  $('status').textContent = number ? `Opens a chat with +${number}` : '';
  $('fallback').hidden = true;
}

/** Fill the field; a number with a + also sets the country, any other gets `fallback`. */
function setNumber(text, fallback = DEFAULT_COUNTRY) {
  const parts = splitInternational(text, $('country').value);
  $('country').value = parts?.country ?? fallback;
  $('number').value = parts?.national ?? text.trim();
  update();
}

function renderRecent() {
  const recent = store.get('recent', []);
  $('recent').hidden = recent.length === 0;
  $('list').replaceChildren(...recent.map((number) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `+${number}`;
    button.addEventListener('click', () => {
      setNumber(`+${number}`);
      scrollTo({ top: 0 });
    });
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const number = currentNumber();
  if (!number) {
    $('status').className = 'error';
    $('status').textContent = $('number').value.trim()
      ? 'That doesn’t look like a full phone number. Check the digits.'
      : 'Enter a phone number first.';
    $('number').focus();
    return;
  }
  const message = $('message').value;
  store.set('recent', [number, ...store.get('recent', []).filter((n) => n !== number)].slice(0, MAX_RECENT));
  renderRecent();
  $('web').href = webLink(number, message);
  $('fallback').hidden = false;
  location.href = appLink(number, message);
});

$('number').addEventListener('paste', (event) => {
  const { value, selectionStart, selectionEnd } = event.target;
  const text = event.clipboardData.getData('text');
  const replacesAll = selectionStart === 0 && selectionEnd === value.length;
  // Anything else is a few digits pasted into an existing number.
  if (!/\d/.test(text) || !(replacesAll || splitInternational(text))) return;
  event.preventDefault();
  // With an empty field, a country other than the default was picked by hand: keep it.
  setNumber(text, value ? DEFAULT_COUNTRY : $('country').value);
});
$('number').addEventListener('input', () => {
  const { value } = $('number');
  // Typing "+31" moves it to the country picker; clearing the field goes back to the default.
  if (!value) setNumber('');
  else if (splitInternational(value)) setNumber(value);
  else update();
});
$('message').addEventListener('input', () => { $('fallback').hidden = true; });
$('country').addEventListener('change', update);
$('clear').addEventListener('click', () => {
  store.set('recent', []);
  renderRecent();
});

fillCountries();
update();
renderRecent();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
