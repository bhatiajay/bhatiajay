// bhatiajay.com: a small shell. Sections live as plain HTML in #store;
// commands (typed or clicked) print copies of them into #out.
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const behavior = reduce ? 'auto' : 'smooth';

  const root = document.documentElement;
  const out = $('#out');
  const input = $('#cmd');
  const prompt = $('#prompt');
  const store = $('#store');
  const intro = $('#intro');
  const status = $('#status');
  const PS = '<span class="ps">jay@bhatiajay:~$</span>';

  /* ---------- content the commands use ---------- */
  const SECTIONS = ['about', 'experience', 'projects', 'awards', 'education', 'leadership', 'skills', 'life', 'contact'];
  const RESUME = 'assets/files/JayBhatiaResume.pdf';
  const LINKS = {
    github: 'https://github.com/bhatiajay',
    linkedin: 'https://www.linkedin.com/in/jaybhatiaus',
    resume: RESUME,
    email: 'mailto:jdbhatia@andrew.cmu.edu'
  };
  const CLIPS = {
    piano: { src: 'assets/videos/playingPiano.mp4', poster: 'assets/videos/playingPiano.jpg', cap: "Rondo Alla Turca (Mozart) and Merry-Go-Round of Life from Howl's Moving Castle, on piano." },
    guitar: { src: 'assets/videos/playingGuitar.mp4', poster: 'assets/videos/playingGuitar.jpg', cap: 'Malagueña (Ernesto Lecuona) on acoustic guitar.' },
    wrestling: { src: 'assets/videos/miaaWrestlingMeet.mp4', poster: 'assets/videos/miaaWrestlingMeet.jpg', cap: 'At an MIAA interschool wrestling meet.' }
  };
  const ALIAS = {
    '?': 'help', man: 'help', hello: 'hi', hey: 'hi', quit: 'exit', logout: 'exit', cls: 'clear',
    cv: 'resume', work: 'experience', jobs: 'experience', school: 'education', email: 'contact',
    photos: 'life', music: 'life', hobbies: 'life', home: 'whoami', dir: 'ls', ll: 'ls'
  };
  const HELP = [
    ['about', 'who i am'], ['experience', 'jobs and volunteering'],
    ['projects', "things i've built"], ['awards', 'recognition'],
    ['education', 'school'], ['leadership', 'high school teams and clubs'],
    ['skills', 'languages and tools'], ['life', 'music, sports, photos'],
    ['contact', 'get in touch'], ['resume', 'the PDF'],
    ['play piano', 'also guitar, wrestling'], ['open github', 'also linkedin, resume, email'],
    ['all', 'print every section'], ['theme', 'switch light / dark'],
    ['history', 'commands you ran'], ['clear', 'clear the screen']
  ];

  /* ---------- theme ---------- */
  const themeBtn = $('#theme');
  const syncTheme = () => {
    const label = root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
  };
  const toggleTheme = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private mode */ }
    syncTheme();
  };
  themeBtn.addEventListener('click', toggleTheme);
  syncTheme();

  /* ---------- output helpers ---------- */
  const announce = msg => { status.textContent = msg; };
  const block = line => {
    const b = document.createElement('div');
    b.className = 'blk';
    b.innerHTML = `<p class="echo">${PS} ${esc(line)}</p>`;
    out.append(b);
    return b;
  };
  const print = (b, html, cls = 'out-text') => {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    b.append(el);
    return el;
  };
  /* ---------- URLs: each section has its own path, like /projects ---------- */
  const web = location.protocol.startsWith('http');
  const isSection = n => SECTIONS.includes(n);
  const here = () => (web ? location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase() : '');
  const hrefFor = cmd => {
    const w = cmd.split(' ')[0];
    return web && isSection(w) ? '/' + w : '#' + w;
  };
  const titleFor = n => (isSection(n) ? `${n} · Jay Bhatia` : 'Jay Bhatia');
  // push: add a history entry so the back button returns to the previous section
  const go = (name, push = true) => {
    document.title = titleFor(name);
    if (!web) return;
    const url = name ? '/' + name : '/';
    if (location.pathname === url && !location.hash && !location.search) return;
    try { history[push ? 'pushState' : 'replaceState']({ name }, '', url); } catch (e) { /* sandboxed */ }
  };
  // Links in the HTML say #projects so the page still works without JavaScript.
  if (web) $$('a[data-run]').forEach(a => { if (isSection(a.dataset.run)) a.setAttribute('href', '/' + a.dataset.run); });

  const link = (cmd, label = cmd) => `<a href="${hrefFor(cmd)}" data-run="${esc(cmd)}">${esc(label)}</a>`;
  const short = u => u.replace(/^(https?:\/\/(www\.)?|mailto:)/, '');

  const section = name => {
    const node = store.querySelector(`[data-cmd="${name}"]`).cloneNode(true);
    node.removeAttribute('id');
    $$('[id]', node).forEach(el => el.removeAttribute('id'));
    return node;
  };
  const addNext = (b, name) => {
    const nxt = SECTIONS[SECTIONS.indexOf(name) + 1];
    print(b, nxt ? `next → ${link(nxt)} · ${link('help')}` : `that's everything · ${link('ls', 'ls')} to go around again`, 'next');
  };
  const setActive = name => $$('.wins a').forEach(a => a.setAttribute('aria-current', String(a.dataset.run === name)));
  const reveal = b => {
    if (b.offsetHeight < innerHeight * 0.55) prompt.scrollIntoView({ block: 'end', behavior });
    else b.scrollIntoView({ block: 'start', behavior });
  };

  /* ---------- commands ---------- */
  const CMDS = {
    help: b => {
      print(b, HELP.map(([c, d]) => `<a href="${hrefFor(c)}" data-run="${esc(c)}"><b>${esc(c)}</b><span>${esc(d)}</span></a>`).join(''), 'help');
      print(b, 'tab completes, ↑ and ↓ recall earlier commands, ctrl+l clears the screen.', 'tip');
    },
    ls: b => {
      const menu = $('.menu', intro).cloneNode(true);
      menu.classList.remove('step', 'on');
      menu.removeAttribute('aria-label');
      b.append(menu);
    },
    whoami: b => print(b, $('.hello', intro).innerHTML, 'out-text hello'),
    all: b => SECTIONS.forEach(s => b.append(section(s))),
    resume: b => print(b, `resume.pdf   <a href="${RESUME}" target="_blank" rel="noopener">open ↗</a>   <a href="${RESUME}" download>download ↓</a>`),
    play: (b, arg) => {
      const clip = CLIPS[arg || 'piano'];
      if (!clip) return print(b, `usage: play ${Object.keys(CLIPS).join(' | ')}`);
      const fig = document.createElement('figure');
      fig.className = 'clip';
      fig.innerHTML = `<video controls playsinline preload="none" poster="${clip.poster}" src="${clip.src}"></video><figcaption>${esc(clip.cap)}</figcaption>`;
      b.append(fig);
      const v = $('video', fig);
      $$('video').forEach(x => { if (x !== v) x.pause(); });
      v.play().catch(() => { /* needs another tap on some phones */ });
    },
    open: (b, arg) => {
      const url = LINKS[arg];
      if (!url) return print(b, `usage: open ${Object.keys(LINKS).join(' | ')}`);
      const ext = arg === 'email' ? '' : ' target="_blank" rel="noopener"';
      print(b, `<a href="${url}"${ext}>${esc(short(url))} ↗</a>`);
      if (arg !== 'email') { try { window.open(url, '_blank', 'noopener'); } catch (e) { /* blocked: the link is printed */ } }
    },
    theme: b => { toggleTheme(); print(b, `theme set to ${root.dataset.theme}`); },
    history: b => print(b, hist.length ? hist.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join('\n') : 'no history yet'),
    date: b => print(b, esc(new Date().toString())),
    pwd: b => print(b, '/home/jay'),
    echo: (b, arg, raw) => print(b, esc(raw)),
    hi: b => print(b, `hey! type ${link('help')} to look around.`),
    sudo: b => print(b, 'jay is not in the sudoers file. This incident will be reported.'),
    exit: b => print(b, `there's no exit. try ${link('contact')} instead.`)
  };
  const NAMES = [...SECTIONS, ...Object.keys(CMDS), 'clear'];

  const lev = (a, b) => {
    const row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      let prev = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return row[b.length];
  };
  const suggest = word => {
    let best = null, score = 3;
    for (const n of NAMES) {
      const s = n.startsWith(word) ? 0 : lev(word, n);
      if (s < score) { best = n; score = s; }
    }
    return best;
  };
  const clean = w => w.toLowerCase().replace(/^\.\//, '').replace(/^~\//, '').replace(/\/$/, '').replace(/\.(md|txt|sh)$/, '');

  /* ---------- run ---------- */
  const hist = [];
  let hp = 0;

  function run(raw, opt = {}) {
    const line = raw.trim();
    if (line && opt.record !== false) { hist.push(line); hp = hist.length; }
    const words = line.split(/\s+/).filter(Boolean);
    let cmd = clean(words[0] || '');
    let arg = clean(words[1] || '');
    const rawArgs = words.slice(1).join(' ');

    if (!line) { block(''); prompt.scrollIntoView({ block: 'end', behavior }); return; }
    if (cmd === 'clear' || cmd === 'cls') {
      out.innerHTML = '';
      intro.hidden = true;
      setActive(null);
      if (opt.nav !== false) go('');
      scrollTo({ top: 0 });
      announce('Screen cleared');
      return;
    }
    // "cat projects", "cd life", "open about", "man jay" all mean the section
    if (['cat', 'cd', 'less', 'more', 'open', 'ls', 'view', 'show', 'man'].includes(cmd) && arg) {
      const target = SECTIONS.includes(arg) ? arg : ALIAS[arg];
      if (SECTIONS.includes(target)) { cmd = target; arg = ''; }
      else if (cmd === 'man' && arg === 'jay') { cmd = 'about'; arg = ''; }
    }
    cmd = ALIAS[cmd] || cmd;

    const b = block(line);
    if (SECTIONS.includes(cmd)) {
      b.dataset.sec = cmd;
      b.append(section(cmd));
      addNext(b, cmd);
      setActive(cmd);
      if (opt.nav !== false) go(cmd); else document.title = titleFor(cmd);
      announce(`Showing ${cmd}`);
    } else if (Object.hasOwn(CMDS, cmd)) {
      CMDS[cmd](b, arg, rawArgs);
      if (cmd === 'all') { setActive(null); announce('Showing every section'); }
    } else {
      const s = suggest(cmd);
      print(b, `zsh: command not found: ${esc(words[0])}${s ? ` · did you mean ${link(s)}?` : ''} · try ${link('help')}`, 'out-text err');
    }
    reveal(b);
    if (opt.typed || finePointer) input.focus({ preventScroll: true });
  }

  /* ---------- prompt: submit, history, completion ---------- */
  prompt.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    run(v, { typed: true });
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && hist.length) {
      e.preventDefault(); hp = Math.max(0, hp - 1); input.value = hist[hp];
    } else if (e.key === 'ArrowDown' && hist.length) {
      e.preventDefault(); hp = Math.min(hist.length, hp + 1); input.value = hist[hp] || '';
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.value.replace(/^\s+/, '').split(' ');
      const first = parts[0].toLowerCase();
      const pool = parts.length === 1 ? NAMES
        : first === 'play' ? Object.keys(CLIPS)
        : first === 'open' ? Object.keys(LINKS)
        : ['cat', 'cd', 'ls', 'less', 'more'].includes(first) ? SECTIONS : [];
      const last = parts[parts.length - 1].toLowerCase();
      const hits = pool.filter(w => w.startsWith(last));
      if (hits.length === 1) {
        parts[parts.length - 1] = hits[0];
        input.value = parts.join(' ') + (parts.length === 1 && ['play', 'open', 'cat', 'cd'].includes(hits[0]) ? ' ' : '');
      } else if (hits.length > 1) {
        const b = block(input.value);
        print(b, hits.map(h => link(parts.length === 1 ? h : `${first} ${h}`, h)).join('   '));
        reveal(b);
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault(); run('clear', { record: false });
    }
  });

  // Typing anywhere sends keys to the prompt.
  document.addEventListener('keydown', e => {
    if (e.key === 'l' && e.ctrlKey && document.activeElement !== input) { e.preventDefault(); run('clear', { record: false }); return; }
    if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.activeElement;
    if (a && a !== document.body && a.matches('a, button, input, textarea, select, video, [tabindex]')) return;
    input.focus({ preventScroll: true });
    prompt.scrollIntoView({ block: 'end', behavior: 'auto' });
  });

  /* ---------- clicks: commands and copy ---------- */
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-run]');
    if (r) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let new-tab clicks through
      e.preventDefault();
      run(r.dataset.run);
      return;
    }
    const c = e.target.closest('[data-copy]');
    if (c && navigator.clipboard) {
      navigator.clipboard.writeText(c.dataset.copy).then(
        () => { c.textContent = 'copied'; setTimeout(() => { c.textContent = 'copy'; }, 1600); },
        () => { c.textContent = 'press ⌘C'; }
      );
    }
  });

  /* ---------- tmux clock ---------- */
  const clock = $('#clock');
  const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
  tick();
  setInterval(tick, 30000);

  /* ---------- boot: type the first two commands ---------- */
  async function boot() {
    if (reduce || location.hash || here()) return;
    intro.classList.add('boot');
    const [t1, t2] = $$('.typed', intro);
    const [hello, echo2, menu, hint] = $$('.step', intro);
    const w1 = t1.textContent, w2 = t2.textContent;
    const finish = () => {
      t1.textContent = w1; t2.textContent = w2;
      $$('.step', intro).forEach(s => s.classList.add('on'));
    };
    const safety = setTimeout(finish, 3500);
    t1.textContent = ''; t2.textContent = '';
    await sleep(300);
    for (const ch of w1) { t1.textContent += ch; await sleep(65); }
    await sleep(150); hello.classList.add('on');
    await sleep(420); echo2.classList.add('on');
    for (const ch of w2) { t2.textContent += ch; await sleep(90); }
    await sleep(140); menu.classList.add('on'); hint.classList.add('on');
    clearTimeout(safety);
    finish();
  }

  // Back and forward: show the section for the URL, reusing its output if it is already on screen.
  addEventListener('popstate', () => {
    const n = here();
    document.title = titleFor(n);
    if (!isSection(n)) {
      setActive(null);
      intro.hidden = false;
      scrollTo({ top: 0, behavior });
      return;
    }
    const shown = $$(`.blk[data-sec="${n}"]`, out).pop();
    if (!shown) return run(n, { record: false, nav: false });
    setActive(n);
    shown.scrollIntoView({ block: 'start', behavior });
    announce(`Showing ${n}`);
  });

  // Old links like /#projects still work, and move to /projects.
  addEventListener('hashchange', () => {
    const h = location.hash.slice(1).toLowerCase();
    if (isSection(h)) { go(h, false); run(h, { record: false, nav: false }); }
    else if (h === 'all' || h === 'help') run(h, { record: false });
  });

  boot().then(() => {
    const h = location.hash.slice(1).toLowerCase();
    const n = here();
    if (isSection(h)) { go(h, false); run(h, { record: false, nav: false }); }
    else if (h === 'all') run('all', { record: false });
    else if (isSection(n)) run(n, { record: false, nav: false });
    else if (n && n !== 'index.html') {
      // A path with no section, like /blog: answer like a shell, then go home.
      const s = suggest(n);
      const b = block(`cd ${n}`);
      print(b, `cd: no such file or directory: ${esc(n)}${s && isSection(s) ? ` · did you mean ${link(s)}?` : ''} · try ${link('ls')}`, 'out-text err');
      go('', false);
    }
  });
})();
