'use strict';

const get = id => document.getElementById(id);
const rand = n => Math.floor(Math.random() * n);
const pick = list => list[rand(list.length)];
const shuffle = list => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const raw = (n, d) => d === 1 ? String(n) : n + '/' + d;
function fraction(n, d) {
  const factor = gcd(n, d);
  return raw(n / factor, d / factor);
}
function question(prompt, answer, alternatives, hint, explain, model) {
  const wrong = [...new Set(alternatives.map(String))].filter(value => value !== String(answer));
  return {prompt, answer: String(answer), options: shuffle([String(answer), ...wrong.slice(0, 3)]), hint, explain, model};
}
function calculation(operation, advanced) {
  let a = 1 + rand(5), b = 2 + rand(7), c = 1 + rand(5), d = 2 + rand(7);
  if (advanced && rand(2)) a = -a;
  if (!advanced) {
    a = 1 + rand(b - 1);
    c = 1 + rand(d - 1);
    if (operation === '÷' || (operation === '×' && rand(2))) {
      c = 2 + rand(5);
      d = 1;
    }
    if (operation === '−' && a * d < c * b) [a, b, c, d] = [c, d, a, b];
  }
  const sign = operation === '−' ? -1 : 1;
  const common = b * d / gcd(b, d);
  const left = a * common / b, right = c * common / d;
  let n, denominator, hint, explain;
  if (operation === '×') {
    n = a * c;
    denominator = b * d;
    hint = 'Multiply the numerators, then multiply the denominators.';
    explain = 'The product is ' + raw(n, denominator) + ' before simplifying.';
  } else if (operation === '÷') {
    n = a * d;
    denominator = b * c;
    hint = 'Turn the second number upside down, then multiply.';
    explain = 'Multiply ' + raw(a,b) + ' by ' + raw(d,c) + ' to get ' + raw(n,denominator) + ' before simplifying.';
  } else {
    n = left + sign * right;
    denominator = common;
    hint = 'Rewrite both fractions with a common denominator.';
    explain = raw(left, common) + ' ' + operation + ' ' + raw(right, common) + ' gives ' + raw(n, common) + ' before simplifying.';
  }
  return question('Work out ' + raw(a,b) + ' ' + operation + ' ' + raw(c,d) + '.', fraction(n,denominator),
    [fraction(n + 1,denominator), fraction(n - 1,denominator), fraction(n + 2,denominator)], hint, explain);
}

const skills = [
  ['parts','KS2','Parts of a whole',() => {
    const d = 3 + rand(8), n = 1 + rand(d - 1);
    return question('What fraction of this panel is lit? Give your answer in simplest form.', fraction(n,d),
      [fraction(d-n,d), fraction(n+1,d), fraction(n-1,d), fraction(n,d+1)],
      'Count the lit pieces and all the equal pieces.', n + ' of the ' + d + ' equal pieces are lit.', {type:'bar', n, d});
  }],
  ['line','KS2','Fractions on a number line',() => {
    const d = 2 + rand(7), end = pick([1,2]), n = 1 + rand(d * end - 1);
    return question('Which fraction is marked by the dot?', fraction(n,d),
      [fraction(n+1,d), fraction(n-1,d), fraction(n,d+1), fraction(n+2,d)],
      'Count the equal steps in one whole. Then count the steps from zero to the dot.',
      'Each step is 1/' + d + '. The dot is ' + n + ' steps from zero.', {type:'line', n, d, end});
  }],
  ['equivalent','KS2','Equivalent fractions',() => {
    const d = 2 + rand(8), n = 1 + rand(d - 1), k = 2 + rand(4);
    return question(raw(n,d) + ' = ?/' + d*k + '. Find the missing numerator.', n*k,
      [n, n*k+1, n*k-1, n*k+2], 'What did the denominator get multiplied by?',
      'Multiply both the numerator and denominator by ' + k + '.');
  }],
  ['simplify','KS2','Simplifying fractions',() => {
    const d = 2 + rand(9), n = 1 + rand(d - 1), k = 2 + rand(7), factor = gcd(n*k,d*k);
    return question('Simplify ' + raw(n*k,d*k) + ' fully.', fraction(n,d),
      [raw(n*k,d*k), fraction(n+1,d), fraction(n-1,d)], 'Find a common factor of both numbers.',
      'Divide both numbers by their greatest common factor, ' + factor + '.');
  }],
  ['compare','KS2','Comparing fractions',() => {
    const b = 2 + rand(8), a = 1 + rand(b + 2), k = 2 + rand(4), d = b*k, c = Math.max(1, a*k + rand(7) - 3);
    const order = Math.sign(a*d - c*b);
    return question(raw(a,b) + '  ?  ' + raw(c,d), order === 0 ? '=' : order < 0 ? '<' : '>', ['<','=','>'],
      'Rewrite the first fraction using denominator ' + d + '.', raw(a,b) + ' is ' + raw(a*k,d) + '. Compare ' + a*k + ' and ' + c + '.');
  }],
  ['quantity','KS2','Fractions of amounts',() => {
    const d = 2 + rand(8), n = 1 + rand(d - 1), group = 3 + rand(11);
    return question('The rover carries ' + group*d + ' cells. It uses ' + raw(n,d) + ' of them. How many cells does it use?',
      group*n, [group, group*(d-n), group*n+1, group*n+2, group*n-1], 'Divide by the denominator first.',
      'Divide ' + group*d + ' by ' + d + ' to get ' + group + ', then multiply by ' + n + '.');
  }],
  ['mixed','KS2','Mixed and improper fractions',() => {
    const d = 2 + rand(8), a = 1 + rand(6), n = 1 + rand(d - 1);
    const mixed = a + ' ' + fraction(n,d);
    if (rand(2)) {
      return question('Write ' + mixed + ' as an improper fraction.', fraction(a*d+n,d),
        [fraction(a*d+n+1,d),fraction(a+n,d),fraction(a*d-n,d),fraction(a*d+n+2,d)],
        'How many equal parts are there in each whole?', a + ' wholes contain ' + a*d + ' parts. Add the fractional part using the same denominator.');
    }
    return question('Write ' + raw(a*d+n,d) + ' as a mixed number.',mixed,
      [a+1 + ' ' + fraction(n,d), a-1 + ' ' + fraction(n,d), a + ' ' + fraction(d-n,d), a+2 + ' ' + fraction(n,d), a+3 + ' ' + fraction(n,d)],
      'Divide the numerator by the denominator and keep the remainder.',
      (a*d+n) + ' ÷ ' + d + ' is ' + a + ' remainder ' + n + '.');
  }],
  ['add','KS2','Adding and subtracting',() => calculation(pick(['+','−']),false)],
  ['multiply','KS2','Multiplying and dividing',() => calculation(pick(['×','÷']),false)],
  ['fdp','KS2','Fractions, decimals and percentages',() => {
    const d = pick([2,4,5,10,20,25,50,100]), n = 1 + rand(d - 1), p = 100*n/d;
    if (rand(2)) {
      return question('Write ' + fraction(n,d) + ' as a percentage.', p+'%', [p+1,p-1,100-p,p+2].map(x=>x+'%'),
        'Find an equivalent fraction out of 100.', fraction(n,d) + ' equals ' + p + '/100.');
    }
    return question('Write ' + p + '% as a decimal.', p/100, [(p+1)/100,(p-1)/100,(100-p)/100,p/10],
      'Percent means out of 100.', p + ' divided by 100 is ' + p/100 + '.');
  }],
  ['signed-compare','KS3','Ordering signed fractions',() => {
    const b = 2 + rand(10), d = 2 + rand(10), a = -1 - rand(12), c = -1 - rand(12);
    const order = Math.sign(a*d - c*b);
    return question(raw(a,b) + '  ?  ' + raw(c,d), order === 0 ? '=' : order < 0 ? '<' : '>', ['<','=','>'],
      'Rewrite both fractions with the same denominator. On a number line, further left means smaller.',
      'In ' + b*d + 'ths, compare ' + a*d + ' with ' + c*b + '.');
  }],
  ['signed-add','KS3','Adding and subtracting signed fractions',() => calculation(pick(['+','−']),true)],
  ['signed-product','KS3','Multiplying and dividing signed fractions',() => calculation(pick(['×','÷']),true)],
  ['mixed-operate','KS3','Calculating with mixed numbers',() => {
    const b = 2 + rand(5), d = 2 + rand(5), a = 1 + rand(7), n = 1 + rand(b-1), c = 1 + rand(d-1);
    const operation = pick(['+','−','×','÷']);
    const improper = a*b+n;
    const result = ({
      '+':[improper*d+c*b,b*d], '−':[improper*d-c*b,b*d], '×':[improper*c,b*d], '÷':[improper*d,b*c]
    })[operation];
    const [x,y] = result;
    return question('Work out (' + a + ' ' + raw(n,b) + ') ' + operation + ' ' + raw(c,d) + '.', fraction(x,y),
      [fraction(x+1,y),fraction(x-1,y),fraction(x+2,y)], 'Convert the mixed number to an improper fraction first.',
      'The mixed number is ' + raw(improper,b) + '. Applying ' + operation + ' gives ' + raw(x,y) + ' before simplifying.');
  }],
  ['reverse','KS3','Finding the whole',() => {
    const d = 3 + rand(10), n = 2 + rand(d-2), group = 3 + rand(15);
    return question(fraction(n,d) + ' of the rover fleet is ' + n*group + ' rovers. How many rovers are in the whole fleet?',
      d*group,[group,d*group+1,d*group-1,n*group+d], 'Find one equal part, then scale up to the whole.',
      'Using ' + raw(n,d) + ', divide ' + n*group + ' by ' + n + ', then multiply by ' + d + '.');
  }],
  ['ratio','KS3','Fractions in ratios',() => {
    const a = 1 + rand(11), b = 1 + rand(11), t = a+b;
    return question('Blue and red cells are packed in the ratio ' + a + ' to ' + b + '. What fraction of all the cells are blue?',
      fraction(a,t),[fraction(b,t),fraction(a,b),fraction(a+1,t),fraction(a-1,t),fraction(a,t+1)], 'Add the two ratio parts to find the total.',
      'There are ' + a + ' blue parts out of ' + t + ' total parts.');
  }]
];

const isTest = (window.learningTestMode ?? (new URLSearchParams(location.search).has('test') || new URLSearchParams(location.search).get('mode') === 'test'));
const key = isTest ? 'dexter-fraction-circuit-test-v1' : 'dexter-fraction-circuit-v1';
if (isTest) {
  get('test-mode').hidden = false;
  document.title = 'Test mode · ' + document.title;
}
let storeWorks = true;
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    for (const [id, data] of Object.entries(saved)) {
      if (!Array.isArray(data?.recent) ||
          !data.recent.every(item => typeof item?.signature === 'string' && typeof item.correct === 'boolean') ||
          !['attempts','correct','checkpoints','badges'].every(k => Number.isSafeInteger(data[k]) && data[k]>=0))
        delete saved[id];
    }
    return saved;
  } catch { return {}; }
}
let progress = load();
let selected = skills[0];
let stage = selected[1];
let current, step, charge, hinted, finished;
const historyKeys = new Set();

function record(skill = selected) {
  return progress[skill[0]] ?? {recent:[], attempts:0, correct:0, checkpoints:0, badges:0};
}
function mastered(data) {
  return data.recent.length === 10 && data.recent.filter(item => item.correct).length >= 8 && data.checkpoints > 0;
}
function save(correct) {
  if (storeWorks) progress = load();
  const data = record();
  const signature = questionKey(current);
  data.attempts++;
  if (correct) data.correct++;
  data.recent = [...data.recent.filter(item => item.signature !== signature), {signature, correct}].slice(-10);
  if (step === 5 && correct) data.checkpoints++;
  if (routeCleared) data.badges++;
  progress[selected[0]] = data;
  try { localStorage.setItem(key, JSON.stringify(progress)); }
  catch { storeWorks = false; }
  renderLog();
}
function questionKey(item) {
  return JSON.stringify([item.prompt, item.model]);
}
function renderLog() {
  get('tokens').textContent = Object.values(progress).reduce((n, data) => n + data.badges, 0) + ' circuit badges';
  const visible = skills.filter(skill => skill[1] === stage);
  get('summary').textContent = visible.filter(skill => mastered(record(skill))).length + ' of ' + visible.length + ' ' + stage + ' skills mastered';
  get('skills').replaceChildren(...visible.map(skill => {
    const data = record(skill);
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-current', String(skill === selected));
    button.append(skill[2]);
    const info = document.createElement('span');
    const status = mastered(data) ? 'Mastered' : data.attempts ? 'Practising' : 'Ready to start';
    info.textContent = status + ' · ' + data.correct + '/' + data.attempts + ' independent';
    const evidence = document.createElement('span');
    const score = data.recent.filter(item => item.correct).length;
    evidence.textContent = score + '/' + data.recent.length + ' recent · ' + data.checkpoints + ' checkpoints';
    const meter = document.createElement('progress');
    meter.max = 10;
    meter.value = score;
    meter.setAttribute('aria-label', skill[2] + ' recent correct answers out of ten');
    button.append(info, meter, evidence);
    button.addEventListener('click', () => { selectSkill(skill); get('prompt').focus(); });
    li.append(button);
    return li;
  }));
  get('storage').textContent = !storeWorks ? 'Browser storage is unavailable. Progress lasts for this visit.' :
    isTest ? 'Test progress saves separately in this browser.' : 'Progress saves in this browser.';
}
function renderRoute() {
  const position = routeCleared ? 6 : charge;
  get('rover').style.setProperty('--position', 'calc(' + position + ' * 100% / 7)');
  get('route').replaceChildren(...Array.from({length:7}, (_, i) => {
    const node = document.createElement('span');
    node.className = 'node' + (i < position ? ' done' : i === position ? ' current' : '');
    node.textContent = i === 0 ? '↟' : i === 6 ? '⚑' : i;
    return node;
  }));
  get('route-caption').textContent = charge + ' / 5 cells charged · 4 needed for a circuit badge';
}
function renderModel(model) {
  const container = get('model');
  container.replaceChildren();
  if (!model) return;
  const graphic = document.createElement('div');
  graphic.className = model.type;
  graphic.setAttribute('role','img');
  if (model.type === 'bar') {
    graphic.setAttribute('aria-label', model.n + ' lit pieces out of ' + model.d + ' equal pieces');
    for (let i = 0; i < model.d; i++) {
      const piece = document.createElement('span');
      if (i < model.n) piece.className = 'filled';
      graphic.append(piece);
    }
  } else {
    const steps = model.d * model.end;
    graphic.setAttribute('aria-label','Number line from 0 to ' + model.end + ', with ' + steps + ' equal steps and a dot ' + model.n + ' steps from 0');
    for (let i = 0; i <= steps; i++) {
      const tick = document.createElement('i');
      tick.style.left = (i/steps*100) + '%';
      graphic.append(tick);
    }
    const dot = document.createElement('b');
    dot.style.left = (model.n/steps*100) + '%';
    const left = document.createElement('span');
    const right = document.createElement('span');
    left.textContent = '0';
    right.textContent = model.end;
    graphic.append(dot,left,right);
  }
  container.append(graphic);
}

let routeCleared = false;
function showQuestion(focus = false) {
  let tries = 0;
  const recent = new Set(record().recent.map(item => item.signature));
  do { current = selected[3](); }
  while (++tries < 100 && (historyKeys.has(questionKey(current)) || recent.has(questionKey(current))));
  historyKeys.add(questionKey(current));
  hinted = false;
  finished = false;
  routeCleared = false;
  get('phase').textContent = step === 5 ? 'Checkpoint' : 'Energy cell ' + (step + 1) + ' of 5';
  get('prompt').textContent = current.prompt;
  renderModel(current.model);
  get('feedback').textContent = step === 5 ? 'Answer independently to pass this checkpoint.' : '';
  get('next').hidden = true;
  get('hint').hidden = step === 5;
  get('choices').replaceChildren(...current.options.map(option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    button.addEventListener('click', () => answer(button, option));
    return button;
  }));
  renderRoute();
  if (focus) get('prompt').focus();
}
function answer(button, option) {
  if (finished) return;
  finished = true;
  const correct = option === current.answer;
  const independent = correct && !hinted;
  if (step < 5 && correct) charge++;
  routeCleared = step === 5 && correct && charge >= 4;
  save(independent);
  for (const choice of get('choices').children) {
    choice.disabled = true;
    if (choice.textContent === current.answer) choice.classList.add('right');
  }
  if (!correct) button.classList.add('wrong');
  const title = step === 5 ?
    (routeCleared ? 'Circuit complete! Badge awarded.' : correct ? 'Checkpoint passed! Charge at least four cells to earn a badge.' : 'Checkpoint missed. Try another circuit.') :
    (correct ? 'Cell charged!' : 'Cell missed.');
  const lead = document.createElement('strong');
  lead.textContent = title;
  get('feedback').replaceChildren(lead, ' ' + (!correct ? 'Answer: ' + current.answer + '. ' : '') + current.explain);
  get('hint').hidden = true;
  get('next').textContent = step === 5 ? 'Run another circuit' : step === 4 ? 'Start checkpoint' : 'Next question';
  get('next').hidden = false;
  get('next').focus();
  renderRoute();
}
function selectSkill(skill) {
  selected = skill;
  stage = skill[1];
  step = 0;
  charge = 0;
  historyKeys.clear();
  get('skill').replaceChildren(...skills.filter(item => item[1] === stage).map(item => new Option(item[2],item[0])));
  get('skill').value = selected[0];
  for (const button of document.querySelectorAll('[data-stage]')) {
    button.setAttribute('aria-pressed', String(button.dataset.stage === stage));
  }
  renderLog();
  showQuestion();
}
for (const button of document.querySelectorAll('[data-stage]')) {
  button.addEventListener('click', () => {
    if (button.dataset.stage !== stage) selectSkill(skills.find(skill => skill[1] === button.dataset.stage));
  });
}
get('skill').addEventListener('change', event => selectSkill(skills.find(skill => skill[0] === event.target.value)));
get('hint').addEventListener('click', () => {
  hinted = true;
  get('feedback').textContent = current.hint + ' This answer counts as practice.';
});
get('next').addEventListener('click', () => {
  if (!finished) return;
  if (step === 5) {
    step = 0;
    charge = 0;
    historyKeys.clear();
  } else step++;
  showQuestion(true);
});
selectSkill(selected);
