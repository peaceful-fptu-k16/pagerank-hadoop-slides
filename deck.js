/* Studio v6 Controller — Zero-Scrollbar Realistic Terminals + Detailed VS Code IDE + Live UIs */
(function () {
  const PROMPT = 'PS E:\\PageRank-BigData>';

  function setTermStatus(id, state, text) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'term-status ' + (state || '');
    const lbl = el.querySelector('.ts-txt');
    if (lbl) lbl.textContent = text;
  }

  /* ==================== REALISTIC ASYNC TERMINAL ENGINE (ZERO SCROLLBAR) ==================== */
  class TerminalPlayer {
    constructor(el, statusId) {
      this.el = el;
      this.statusId = statusId;
      this.timers = [];
      this.runId = 0;
    }

    cancel() {
      this.runId += 1;
      this.timers.forEach(t => clearTimeout(t));
      this.timers = [];
    }

    clear() {
      this.cancel();
      this.el.innerHTML = '';
    }

    idlePrompt() {
      this.clear();
      setTermStatus(this.statusId, '', 'Sẵn sàng');
      const row = document.createElement('div');
      row.className = 'wt-line';
      row.innerHTML = `<span class="wt-p">${PROMPT}</span> <span class="wt-caret"></span>`;
      this.el.appendChild(row);
    }

    schedule(fn, ms, rid) {
      const id = setTimeout(() => {
        if (rid !== this.runId) return;
        fn();
      }, ms);
      this.timers.push(id);
    }

    playSequence(completedBlocks, activeBlock, onFinish) {
      this.cancel();
      const rid = this.runId;
      this.el.innerHTML = '';
      completedBlocks.forEach(b => this._appendBlockInstant(b));

      if (!activeBlock) {
        setTermStatus(this.statusId, 'done', 'Hoàn tất');
        if (completedBlocks.length && completedBlocks[completedBlocks.length - 1].showNextPrompt !== false) {
          const idle = document.createElement('div');
          idle.className = 'wt-line';
          idle.style.marginTop = '5px';
          idle.innerHTML = `<span class="wt-p">${PROMPT}</span> <span class="wt-caret"></span>`;
          this.el.appendChild(idle);
        }
        onFinish && onFinish();
        return;
      }

      let elapsed = 0;
      const playOutputs = () => {
        setTermStatus(this.statusId, 'running', 'Đang chạy lệnh...');
        if (activeBlock.onEnter) activeBlock.onEnter();
        const lines = activeBlock.lines || [];
        let acc = 0;
        lines.forEach((line) => {
          acc += (line.delay != null ? line.delay : 240);
          this.schedule(() => {
            const div = document.createElement('div');
            div.className = 'wt-line ' + (line.cls || '');
            div.innerHTML = line.html;
            this.el.appendChild(div);
            if (line.onShow) line.onShow();
          }, acc, rid);
        });
        this.schedule(() => {
          setTermStatus(this.statusId, 'done', activeBlock.doneLabel || 'Hoàn tất');
          if (activeBlock.showNextPrompt !== false) {
            const next = document.createElement('div');
            next.className = 'wt-line';
            next.style.marginTop = '5px';
            next.innerHTML = `<span class="wt-p">${PROMPT}</span> <span class="wt-caret"></span>`;
            this.el.appendChild(next);
          }
          onFinish && onFinish();
        }, acc + 180, rid);
      };

      if (activeBlock.cmd) {
        setTermStatus(this.statusId, 'running', 'Đang nhập lệnh...');
        const cmdRow = document.createElement('div');
        cmdRow.className = 'wt-line';
        if (completedBlocks.length > 0) cmdRow.style.marginTop = '6px';
        const promptSpan = document.createElement('span');
        promptSpan.className = 'wt-p';
        promptSpan.textContent = PROMPT + ' ';
        const textSpan = document.createElement('span');
        textSpan.className = 'wt-c';
        const caret = document.createElement('span');
        caret.className = 'wt-caret';
        cmdRow.appendChild(promptSpan);
        cmdRow.appendChild(textSpan);
        cmdRow.appendChild(caret);
        this.el.appendChild(cmdRow);

        const text = activeBlock.cmd;
        const charMs = activeBlock.charMs || 18;
        for (let i = 1; i <= text.length; i++) {
          elapsed += charMs + ((i * 7) % 8);
          const slice = text.slice(0, i);
          this.schedule(() => { textSpan.textContent = slice; }, elapsed, rid);
        }
        elapsed += 220;
        this.schedule(() => {
          caret.remove();
          playOutputs();
        }, elapsed, rid);
      } else {
        playOutputs();
      }
    }

    _appendBlockInstant(block) {
      if (block.cmd) {
        const row = document.createElement('div');
        row.className = 'wt-line';
        if (this.el.childNodes.length > 0) row.style.marginTop = '6px';
        row.innerHTML = `<span class="wt-p">${PROMPT}</span> <span class="wt-c">${escapeHtml(block.cmd)}</span>`;
        this.el.appendChild(row);
      }
      (block.lines || []).forEach(line => {
        const div = document.createElement('div');
        div.className = 'wt-line ' + (line.cls || '');
        div.innerHTML = line.html;
        this.el.appendChild(div);
      });
    }
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ==================== WIRE-ONLY DOT MOTION ==================== */
  function runWireDot(dotSel, pathSel, duration, delay) {
    const dot = document.querySelector(dotSel);
    const path = document.querySelector(pathSel);
    if (!dot || !path || !path.getTotalLength || !window.gsap) return;
    const total = path.getTotalLength();
    const st = { p: 0 };
    gsap.killTweensOf(dot);
    dot.style.opacity = '0';
    gsap.to(st, {
      p: 1,
      duration: duration || 0.7,
      delay: delay || 0,
      ease: 'power1.inOut',
      onStart() { dot.style.opacity = '1'; },
      onUpdate() {
        const pt = path.getPointAtLength(st.p * total);
        dot.setAttribute('cx', pt.x.toFixed(1));
        dot.setAttribute('cy', pt.y.toFixed(1));
        if (st.p > 0.84) dot.style.opacity = Math.max(0, (1 - st.p) / 0.16).toFixed(2);
      },
      onComplete() { dot.style.opacity = '0'; }
    });
  }

  function animateCounter(el, target, suffix) {
    if (!el) return;
    if (!window.gsap) { el.textContent = target.toFixed(1).replace('.', ',') + suffix; return; }
    const o = { v: 0 };
    gsap.to(o, {
      v: target, duration: 0.78, ease: 'power2.out',
      onUpdate() { el.textContent = o.v.toFixed(1).replace('.', ',') + suffix; }
    });
  }

  /* ==================== SLIDE 3: 3D PAGERANK SIM CONTROLS ==================== */
  function setupSimControls() {
    let iter = 0;
    const badge = document.getElementById('sim-iter-badge');
    document.getElementById('btn-sim-step')?.addEventListener('click', () => {
      const s = window.PageRank3D && window.PageRank3D.get();
      if (!s) return;
      s.step(); iter += 1;
      if (badge) badge.textContent = `Iter t = ${iter} · ∑PR = 1,00`;
    });
    document.getElementById('btn-sim-dangling')?.addEventListener('click', () => {
      window.PageRank3D && window.PageRank3D.get()?.danglingWave();
    });
    document.getElementById('btn-sim-reset')?.addEventListener('click', () => {
      const s = window.PageRank3D && window.PageRank3D.get();
      if (!s) return;
      s.reset(); iter = 0;
      if (badge) badge.textContent = 'Iter t = 0 · PR₀ = 1/N';
    });
  }

  /* ==================== SLIDE 4: WORKED NUMERICAL EXAMPLE ==================== */
  const WORKED = [
    {
      label: 'Iter 0 · Uniform init (1/5)',
      formula: 'PR₀(v) = 1/5 = 0,200000\nD₀ = PR₀(D) + PR₀(E) = 0,400000',
      note: 'Node D và E không có out-edge (-). Nếu bỏ qua D₀, rank sum ở iter 1 sẽ bị hụt mất 0,34.',
      scores: { A: '0,200', B: '0,200', C: '0,200', D: '0,200', E: '0,200' },
      radii:  { A: 24, B: 24, C: 24, D: 24, E: 24 }
    },
    {
      label: 'Iter 1 · Tính nền base₁ & cộng đóng góp',
      formula: 'base₁ = (0,15 + 0,85×0,40)/5 = 0,098000\nPR₁(C) = 0,098 + 0,85×(0,1 + 0,2) = 0,353000',
      note: 'C nhận nửa điểm của A và trọn điểm của B nên tăng vọt lên 0,353. Isolated node E chỉ nhận nền base₁ = 0,098.',
      scores: { A: '0,183', B: '0,183', C: '0,353', D: '0,183', E: '0,098' },
      radii:  { A: 23, B: 23, C: 32, D: 23, E: 18 }
    },
    {
      label: 'Iter 2 · Cập nhật D₁ = 0,281 → Khớp README.md',
      formula: 'base₂ = (0,15 + 0,85×0,281)/5 = 0,077770\nPR₂(A) = PR₂(D) = 0,07777 + 0,85×0,1765 = 0,227795',
      note: 'A và D nhận uy tín cao từ C nên tăng lên 0,227795; C giữ #1 (0,311095); tổng vẫn đúng 1,000000.',
      scores: { A: '0,228', B: '0,156', C: '0,311', D: '0,228', E: '0,078' },
      radii:  { A: 26, B: 21, C: 30, D: 26, E: 17 }
    }
  ];

  function renderWorkedStep(idx) {
    const w = WORKED[idx] || WORKED[0];
    document.getElementById('wk-label').textContent = w.label;
    document.getElementById('wk-formula').textContent = w.formula;
    document.getElementById('wk-note').textContent = w.note;
    ['A', 'B', 'C', 'D', 'E'].forEach(k => {
      const c = document.getElementById(`sg-c-${k}`);
      const v = document.getElementById(`sg-v-${k}`);
      if (v) v.textContent = w.scores[k];
      if (c && window.gsap) gsap.to(c, { attr: { r: w.radii[k] }, duration: 0.45, ease: 'power2.out' });
    });
    document.querySelectorAll('[data-wk-col]').forEach(td => {
      td.classList.toggle('iter-col-active', Number(td.getAttribute('data-wk-col')) === idx);
    });
  }

  function syncWorkedSlide() {
    const s = document.getElementById('slide-worked');
    if (!s) return;
    renderWorkedStep(Math.min(s.querySelectorAll('.frag-trigger.visible').length, 2));
  }

  /* ==================== SLIDE 5: MAPREDUCE FLOW ==================== */
  const MR_KEYS = ['map', 'shuffle', 'reduce', 'dangling'];
  const MR_STAGES = {
    map: {
      title: '1. Map — Phát cấu trúc (S) & chia điểm theo out-degree (C)',
      desc: 'Đọc 1.005 dòng trạng thái; mỗi node phát 1 record cấu trúc S và k record đóng góp C = rank / k tới node đích.',
      code: 'Input : 160\t0.000995\t2,3,4,8,10,... (334 out-edges)\nEmit S: (160, "S\t2,3,4,8,10,...")\nEmit C: (2,   "C\t0.000002979")  → 26.576 rec/iter'
    },
    shuffle: {
      title: '2. Shuffle & Sort — Gom toàn bộ thông điệp về 2 Reducer',
      desc: 'Phân hoạch theo khóa node (hash % 2) để cấu trúc S và đóng góp C của cùng một node hội tụ tại đúng 1 reducer.',
      code: 'Partition 0 → Reducer 0  (hash(node) % 2 == 0)\nPartition 1 → Reducer 1  (hash(node) % 2 == 1)\nShuffle: 852–878 KB/iter · 0 Failed Shuffles'
    },
    reduce: {
      title: '3. Reduce — Cộng đóng góp đến & ghi trạng thái iteration mới',
      desc: 'Khôi phục adjacency list từ S, cộng dồn toàn bộ C thành inbound, tính hạng mới rồi ghi part-r-0000* ra HDFS.',
      code: 'base = (1 - 0.85 + 0.85 * dangling_mass) / 1005\nrank = base + 0.85 * inbound\nOutput: /user/hadoop/pagerank/.../iter-001/part-*'
    },
    dangling: {
      title: '4. Gom DanglingMass — Nguyên nhân tách 2 job và 4 job',
      desc: '137 dead node (như node 78 có "-") không phát out-edge. Python & Java gom bằng Counter; Pig tách thêm 1 job GROUP ALL.',
      code: 'Python / Java : Counter DanglingMass = 49243258051972\nApache Pig    : GROUP dangling ALL (1 reducer riêng)'
    }
  };

  function selectMrStage(key, fireDot) {
    const m = MR_STAGES[key];
    if (!m) return;
    document.getElementById('mr-title').textContent = m.title;
    document.getElementById('mr-desc').textContent = m.desc;
    document.getElementById('mr-code').textContent = m.code;
    document.querySelectorAll('.mr-node-group').forEach(g => {
      const k = g.getAttribute('data-mr-node');
      const rect = g.querySelector('rect');
      if (!rect) return;
      const active = k === key;
      rect.setAttribute('stroke-width', active ? '2.8' : '1.4');
      rect.setAttribute('stroke', active ? (k === 'dangling' ? '#f59e0b' : '#2563eb') : (k === 'dangling' ? '#f59e0b' : '#d0d5dd'));
      rect.setAttribute('fill', active ? (k === 'dangling' ? '#fffaeb' : '#eff6ff') : (k === 'dangling' ? '#fffaeb' : '#ffffff'));
    });
    if (fireDot) {
      if (key === 'map') { runWireDot('#mr-dot-1', '#wire-in-map', 0.52, 0); runWireDot('#mr-dot-2', '#wire-map-shuf-s', 0.52, 0.32); runWireDot('#mr-dot-3', '#wire-map-shuf-c', 0.52, 0.40); }
      else if (key === 'shuffle') { runWireDot('#mr-dot-2', '#wire-map-shuf-s', 0.48, 0); runWireDot('#mr-dot-4', '#wire-shuf-red', 0.52, 0.32); }
      else if (key === 'reduce') { runWireDot('#mr-dot-4', '#wire-shuf-red', 0.48, 0); runWireDot('#mr-dot-5', '#wire-red-out', 0.52, 0.32); }
      else if (key === 'dangling') { runWireDot('#mr-dot-6', '#wire-dang-loop', 0.92, 0.05); }
    }
  }

  function setupMrSlide() {
    document.querySelectorAll('.mr-node-group[data-mr-node]').forEach(g => {
      g.addEventListener('click', (e) => { e.stopPropagation(); selectMrStage(g.getAttribute('data-mr-node'), true); });
    });
    selectMrStage('map', false);
  }

  function syncMrSlide() {
    const s = document.getElementById('slide-mr-flow');
    if (!s || Reveal.getCurrentSlide() !== s) return;
    selectMrStage(MR_KEYS[Math.min(s.querySelectorAll('.frag-trigger.visible').length, 3)], true);
  }

  /* ==================== SLIDE 6: HYPER-AUTHENTIC VS CODE IDE ==================== */
  function renderLines(arr) {
    return arr.map((item, i) => {
      const no = String(i + 1).padStart(2, '0');
      const hl = item.hl ? ' hl' : '';
      return `<div class="code-ln${hl}"><span class="gno">${no}</span><span>${item.html}</span></div>`;
    }).join('');
  }

  const CODE_TABS = {
    python: {
      meta: 'python/mapper.py + reducer.py',
      lang: 'Python 3',
      loc: '44 LOC',
      danglingMode: 'Counter stderr',
      jobs: '2 job YARN',
      badge: '1 job / iter · 2 job YARN',
      badgeCls: 'pill-py',
      lines: [
        { html: '<span class="tk-com"># mapper.py — phát cấu trúc S và chia điểm C</span>' },
        { html: '<span class="tk-kw">for</span> line <span class="tk-kw">in</span> sys.stdin:' },
        { html: '    node, rank, links = line.<span class="tk-fn">rstrip</span>(<span class="tk-str">"\\n"</span>).<span class="tk-fn">split</span>(<span class="tk-str">"\\t"</span>)' },
        { html: '    <span class="tk-fn">print</span>(<span class="tk-str">f"{node}\\tS\\t{links}"</span>)' },
        { html: '    <span class="tk-kw">if</span> links != <span class="tk-str">"-"</span>:' },
        { html: '        targets = links.<span class="tk-fn">split</span>(<span class="tk-str">","</span>)' },
        { html: '        share = <span class="tk-fn">float</span>(rank) / <span class="tk-fn">len</span>(targets)' },
        { html: '        <span class="tk-kw">for</span> t <span class="tk-kw">in</span> targets: <span class="tk-fn">print</span>(<span class="tk-str">f"{t}\\tC\\t{share}"</span>)' },
        { html: '' },
        { html: '<span class="tk-com"># reducer.py — cộng inbound &amp; báo Counter DanglingMass</span>' },
        { html: 'rank = base + damping * inbound' },
        { html: '<span class="tk-fn">print</span>(<span class="tk-str">f"{node}\\t{rank:.17g}\\t{links}"</span>)' },
        { html: '<span class="tk-kw">if</span> links == <span class="tk-str">"-"</span>:' },
        { hl: true, html: '    <span class="tk-fn">print</span>(<span class="tk-str">f"reporter:counter:PageRank,DanglingMass,{round(rank*1e15)}"</span>, file=sys.stderr)' }
      ],
      dag:
`<svg viewBox="0 0 440 120" style="width:100%;height:112px;display:block;">
  <defs><marker id="a-py" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#2563eb"/></marker></defs>
  <rect x="6" y="14" width="188" height="90" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
  <text x="100" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d4ed8">Iter 1 · job_0001</text>
  <text x="100" y="59" text-anchor="middle" font-size="11" fill="#334155">2 Map → 2 Reduce (pipe)</text>
  <rect x="24" y="70" width="152" height="22" rx="5" fill="#fffaeb" stroke="#f59e0b"/>
  <text x="100" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b54708">Counter: DanglingMass</text>
  <line x1="196" y1="59" x2="240" y2="59" stroke="#2563eb" stroke-width="2" marker-end="url(#a-py)"/>
  <rect x="246" y="14" width="188" height="90" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
  <text x="340" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d4ed8">Iter 2 · job_0002</text>
  <text x="340" y="59" text-anchor="middle" font-size="11" fill="#334155">Đọc iter-001 + Counter</text>
  <rect x="264" y="70" width="152" height="22" rx="5" fill="#ecfdf3" stroke="#15803d"/>
  <text x="340" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">Tổng: 2 job YARN</text>
</svg>`,
      points: [
        'Chạy tiến trình Python ngoài JVM, trao đổi qua <span class="code-chip">stdin/stdout</span>.',
        'Gom dead node bằng Hadoop Counter (<span class="code-chip">stderr</span>) nên chỉ cần <strong>1&nbsp;job/iter</strong>.',
        'Đánh đổi: tốn chi phí khởi tạo subprocess và text&nbsp;serialization.'
      ]
    },
    java: {
      meta: 'java/PageRank.java',
      lang: 'Java (JDK 17)',
      loc: '90 LOC',
      danglingMode: 'Counter JVM',
      jobs: '2 job YARN',
      badge: '1 job / iter · 2 job YARN',
      badgeCls: 'pill-java',
      lines: [
        { html: '<span class="tk-com">// RankMapper — chạy trực tiếp trong JVM container</span>' },
        { html: 'ctx.<span class="tk-fn">write</span>(<span class="tk-kw">new</span> Text(st[<span class="tk-num">0</span>]), <span class="tk-kw">new</span> Text(<span class="tk-str">"S\\t"</span> + st[<span class="tk-num">2</span>]));' },
        { html: '<span class="tk-kw">if</span> (!st[<span class="tk-num">2</span>].<span class="tk-fn">equals</span>(<span class="tk-str">"-"</span>)) {' },
        { html: '    String[] targets = st[<span class="tk-num">2</span>].<span class="tk-fn">split</span>(<span class="tk-str">","</span>);' },
        { html: '    <span class="tk-kw">double</span> share = Double.<span class="tk-fn">parseDouble</span>(st[<span class="tk-num">1</span>]) / targets.length;' },
        { html: '    <span class="tk-kw">for</span> (String t : targets)' },
        { html: '        ctx.<span class="tk-fn">write</span>(<span class="tk-kw">new</span> Text(t), <span class="tk-kw">new</span> Text(<span class="tk-str">"C\\t"</span> + share));' },
        { html: '}' },
        { html: '' },
        { html: '<span class="tk-com">// RankReducer — cộng inbound &amp; tăng Counter trong RAM</span>' },
        { html: '<span class="tk-kw">double</span> rank = base + damping * inbound;' },
        { html: 'ctx.<span class="tk-fn">write</span>(node, <span class="tk-kw">new</span> Text(rank + <span class="tk-str">"\\t"</span> + links));' },
        { html: '<span class="tk-kw">if</span> (links.<span class="tk-fn">equals</span>(<span class="tk-str">"-"</span>)) {' },
        { hl: true, html: '    ctx.<span class="tk-fn">getCounter</span>(<span class="tk-str">"PageRank"</span>, <span class="tk-str">"DanglingMass"</span>).<span class="tk-fn">increment</span>(Math.<span class="tk-fn">round</span>(rank * <span class="tk-num">1e15</span>));' },
        { html: '}' }
      ],
      dag:
`<svg viewBox="0 0 440 120" style="width:100%;height:112px;display:block;">
  <defs><marker id="a-jv" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#ea580c"/></marker></defs>
  <rect x="6" y="14" width="188" height="90" rx="10" fill="#fff7ed" stroke="#ea580c" stroke-width="1.8"/>
  <text x="100" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#c2410c">Iter 1 · job_0003</text>
  <text x="100" y="59" text-anchor="middle" font-size="11" fill="#334155">1 Map → 2 Reduce (JVM)</text>
  <rect x="24" y="70" width="152" height="22" rx="5" fill="#fffaeb" stroke="#f59e0b"/>
  <text x="100" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b54708">Native Counter: Dangling</text>
  <line x1="196" y1="59" x2="240" y2="59" stroke="#ea580c" stroke-width="2" marker-end="url(#a-jv)"/>
  <rect x="246" y="14" width="188" height="90" rx="10" fill="#fff7ed" stroke="#ea580c" stroke-width="1.8"/>
  <text x="340" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#c2410c">Iter 2 · job_0004</text>
  <text x="340" y="59" text-anchor="middle" font-size="11" fill="#334155">2 Map → 2 Reduce (JVM)</text>
  <rect x="264" y="70" width="152" height="22" rx="5" fill="#ecfdf3" stroke="#15803d"/>
  <text x="340" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">Tổng: 2 job YARN</text>
</svg>`,
      points: [
        'Chạy native trong JVM container, không mở tiến trình phụ bên&nbsp;ngoài.',
        'Dùng <span class="code-chip">context.getCounter()</span> gom dead node trong cùng <strong>1&nbsp;job/iter</strong>.',
        'Kiểm soát tài nguyên sát nhất, đánh đổi bằng mã nguồn dài hơn (90&nbsp;LOC).'
      ]
    },
    pig: {
      meta: 'pig/iterate.pig',
      lang: 'Pig Latin 0.18',
      loc: '21 LOC',
      danglingMode: 'GROUP ALL (1R)',
      jobs: '4 job YARN',
      badge: '2 job / iter · 4 job YARN',
      badgeCls: 'pill-pig',
      lines: [
        { html: '<span class="tk-kw">SET</span> default_parallel $reducers;' },
        { html: 'state    = <span class="tk-kw">LOAD</span> <span class="tk-str">\'$input\'</span> <span class="tk-kw">USING</span> PigStorage(<span class="tk-str">\'\\t\'</span>) <span class="tk-kw">AS</span> (node, score, links);' },
        { html: 'outgoing = <span class="tk-kw">FILTER</span> state <span class="tk-kw">BY</span> links != <span class="tk-str">\'-\'</span>;' },
        { html: 'shares   = <span class="tk-kw">FOREACH</span> (<span class="tk-kw">FOREACH</span> outgoing <span class="tk-kw">GENERATE</span> score, TOKENIZE(links,<span class="tk-str">\',\'</span>) <span class="tk-kw">AS</span> t)' },
        { html: '           <span class="tk-kw">GENERATE</span> <span class="tk-fn">FLATTEN</span>(t) <span class="tk-kw">AS</span> target, score / SIZE(t) <span class="tk-kw">AS</span> share;' },
        { html: '' },
        { html: 'joined   = <span class="tk-kw">COGROUP</span> state <span class="tk-kw">BY</span> node, shares <span class="tk-kw">BY</span> target;' },
        { html: 'incoming = <span class="tk-kw">FOREACH</span> joined <span class="tk-kw">GENERATE</span> <span class="tk-fn">FLATTEN</span>(state),' },
        { html: '           (IsEmpty(shares) ? <span class="tk-num">0.0</span> : <span class="tk-fn">SUM</span>(shares.share)) <span class="tk-kw">AS</span> inbound;' },
        { html: '' },
        { html: 'dangling = <span class="tk-kw">FOREACH</span> state <span class="tk-kw">GENERATE</span> (links == <span class="tk-str">\'-\'</span> ? score : <span class="tk-num">0.0</span>) <span class="tk-kw">AS</span> mass;' },
        { hl: true, html: 'total    = <span class="tk-kw">FOREACH</span> (<span class="tk-kw">GROUP</span> dangling <span class="tk-kw">ALL</span>) <span class="tk-kw">GENERATE</span> <span class="tk-fn">SUM</span>(dangling.mass) <span class="tk-kw">AS</span> mass;' },
        { html: 'updated  = <span class="tk-kw">FOREACH</span> incoming <span class="tk-kw">GENERATE</span> node,' },
        { html: '           ((<span class="tk-num">1.0</span> - $damping + $damping * total.mass)/$nodes + $damping * inbound), links;' }
      ],
      dag:
`<svg viewBox="0 0 440 120" style="width:100%;height:112px;display:block;">
  <rect x="4" y="14" width="96" height="90" rx="8" fill="#fffaeb" stroke="#f59e0b" stroke-width="1.6"/>
  <text x="52" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#b54708">job_0005</text>
  <text x="52" y="56" text-anchor="middle" font-size="10" fill="#78350f">GROUP ALL</text>
  <text x="52" y="72" text-anchor="middle" font-size="10" fill="#78350f">1M · 1R</text>
  <text x="52" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#b54708">Iter 1A</text>
  <line x1="102" y1="59" x2="115" y2="59" stroke="#7c3aed" stroke-width="1.8"/>
  <rect x="117" y="14" width="96" height="90" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.6"/>
  <text x="165" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#6d28d9">job_0006</text>
  <text x="165" y="56" text-anchor="middle" font-size="10" fill="#4c1d95">COGROUP</text>
  <text x="165" y="72" text-anchor="middle" font-size="10" fill="#4c1d95">2M · 2R</text>
  <text x="165" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#6d28d9">Iter 1B</text>
  <line x1="215" y1="59" x2="228" y2="59" stroke="#7c3aed" stroke-width="1.8"/>
  <rect x="230" y="14" width="96" height="90" rx="8" fill="#fffaeb" stroke="#f59e0b" stroke-width="1.6"/>
  <text x="278" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#b54708">job_0007</text>
  <text x="278" y="56" text-anchor="middle" font-size="10" fill="#78350f">GROUP ALL</text>
  <text x="278" y="72" text-anchor="middle" font-size="10" fill="#78350f">1M · 1R</text>
  <text x="278" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#b54708">Iter 2A</text>
  <line x1="328" y1="59" x2="341" y2="59" stroke="#7c3aed" stroke-width="1.8"/>
  <rect x="343" y="14" width="93" height="90" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.6"/>
  <text x="389" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#6d28d9">job_0008</text>
  <text x="389" y="56" text-anchor="middle" font-size="10" fill="#4c1d95">COGROUP</text>
  <text x="389" y="72" text-anchor="middle" font-size="10" fill="#4c1d95">2M · 2R</text>
  <text x="389" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#6d28d9">Iter 2B</text>
</svg>`,
      points: [
        'Ngắn gọn nhất (21&nbsp;LOC), diễn đạt trực tiếp bằng phép <span class="code-chip">COGROUP</span>.',
        'Lệnh <span class="code-chip">GROUP dangling ALL</span> buộc tạo <strong>1&nbsp;job riêng (1&nbsp;reducer)</strong> mỗi iteration.',
        'Tổng <strong>4 job YARN nối tiếp</strong> làm tăng gấp đôi số lần khởi tạo&nbsp;job.'
      ]
    }
  };

  function setupCodeTabs() {
    const tabs = document.querySelectorAll('.vsc-tab[data-tech]');
    function pick(k) {
      const d = CODE_TABS[k];
      if (!d) return;
      tabs.forEach(t => t.classList.toggle('active', t.getAttribute('data-tech') === k));
      document.getElementById('vsc-meta').textContent = d.meta;
      document.getElementById('vsc-lang').textContent = d.lang;
      document.getElementById('vsc-code').innerHTML = renderLines(d.lines);
      document.getElementById('vsc-dag').innerHTML = d.dag;
      document.getElementById('ds-loc').textContent = d.loc;
      document.getElementById('ds-dm').textContent = d.danglingMode;
      document.getElementById('ds-jobs').textContent = d.jobs;
      const b = document.getElementById('vsc-badge');
      b.textContent = d.badge; b.className = 'pill ' + d.badgeCls;
      document.getElementById('vsc-points').innerHTML = d.points.map(p => `<li style="font-size:14px;color:var(--ink-2);line-height:1.45;">${p}</li>`).join('');
    }
    tabs.forEach(t => t.addEventListener('click', () => pick(t.getAttribute('data-tech'))));
    pick('python');
  }

  /* ==================== SLIDE 7: DOCKER DESKTOP ==================== */
  const DK_NODES = {
    namenode:        { name: 'namenode',        role: 'HDFS Master',       img: 'apache/hadoop:3.4.2',          port: '19870:9870 · RPC 8020', mem: 'Volume namenode-data',  note: 'Quản lý metadata cây thư mục và ánh xạ block cho email-Eu-core.txt (1 block, replication=2).' },
    datanode1:       { name: 'datanode1',       role: 'HDFS Worker #1',    img: 'apache/hadoop:3.4.2',          port: 'Internal bridge',       mem: 'Volume datanode1-data', note: 'Lưu block replica #1 (192.698 byte) và phân mảnh kết quả iter-001, iter-002.' },
    datanode2:       { name: 'datanode2',       role: 'HDFS Worker #2',    img: 'apache/hadoop:3.4.2',          port: 'Internal bridge',       mem: 'Volume datanode2-data', note: 'Lưu block replica #2 (Live_repl=2), đảm bảo dữ liệu sẵn sàng trên cả 2 node.' },
    resourcemanager: { name: 'resourcemanager', role: 'YARN Master',       img: 'apache/hadoop:3.4.2',          port: '18088:8088',            mem: 'CapacityScheduler',     note: 'Tiếp nhận 8 ứng dụng YARN (_0001.._0008), lập lịch container 512 MB cho AM, Map và Reduce.' },
    nodemanager1:    { name: 'nodemanager1',    role: 'YARN Worker #1',    img: 'pagerank-hadoop-worker:3.4.2', port: 'mapreduce_shuffle',     mem: '1.280 MB · 2 vCore',    note: 'Chạy container Map/Reduce/AM (512 MB, -Xmx384m). Cài sẵn Python 3 cho Hadoop Streaming.' },
    nodemanager2:    { name: 'nodemanager2',    role: 'YARN Worker #2',    img: 'pagerank-hadoop-worker:3.4.2', port: 'mapreduce_shuffle',     mem: '1.280 MB · 2 vCore',    note: 'Chạy song song reducer thứ 2, nâng tổng năng lực toàn cụm lên 2.560 MB RAM và 4 vCore.' },
    historyserver:   { name: 'historyserver',   role: 'JobHistory Server', img: 'apache/hadoop:3.4.2',          port: '19888:19888',           mem: 'History daemon',        note: 'Lưu counters và lịch sử chi tiết các job MapReduce đã hoàn tất.' },
    client:          { name: 'client',          role: 'Client gửi lệnh',   img: 'pagerank-hadoop-client:3.4.2', port: 'Mount .:/work:ro',      mem: 'Python 3 · JDK · Pig',  note: 'Gửi toàn bộ lệnh hdfs dfs, hadoop jar, streaming và pig -x mapreduce từ PowerShell.' }
  };

  function setupDockerSlide() {
    const rows = document.querySelectorAll('.dk-row[data-dk]');
    const filters = document.querySelectorAll('.ds-item[data-dk-filter]');
    function selectDk(id) {
      const d = DK_NODES[id];
      if (!d) return;
      rows.forEach(r => r.classList.toggle('selected', r.getAttribute('data-dk') === id));
      document.getElementById('dk-insp-name').textContent = d.name;
      document.getElementById('dk-insp-role').textContent = d.role;
      document.getElementById('dk-insp-img').textContent = d.img;
      document.getElementById('dk-insp-port').textContent = d.port;
      document.getElementById('dk-insp-mem').textContent = d.mem;
      document.getElementById('dk-insp-note').textContent = d.note;
    }
    rows.forEach(r => r.addEventListener('click', () => selectDk(r.getAttribute('data-dk'))));
    filters.forEach(f => f.addEventListener('click', () => {
      const mode = f.getAttribute('data-dk-filter');
      filters.forEach(x => x.classList.toggle('active', x === f));
      const sets = { all: Object.keys(DK_NODES), hdfs: ['namenode', 'datanode1', 'datanode2', 'client'], yarn: ['resourcemanager', 'nodemanager1', 'nodemanager2', 'historyserver', 'client'] };
      const allow = sets[mode] || sets.all;
      rows.forEach(r => r.classList.toggle('dim', !allow.includes(r.getAttribute('data-dk'))));
      if (mode === 'hdfs') selectDk('namenode');
      else if (mode === 'yarn') selectDk('resourcemanager');
    }));
    selectDk('resourcemanager');
  }

  /* ==================== SLIDE 8: DEMO 1 — HDFS (ZERO SCROLLBAR) ==================== */
  let hdfsPlayer = null;
  let lastHdfsStep = -1;

  function setHdfsUi(step) {
    const slide = document.getElementById('slide-hdfs');
    if (!slide) return;
    const setBox = (id, on) => {
      const el = slide.querySelector(id);
      if (el) {
        el.setAttribute('stroke', on ? '#0f766e' : '#d0d5dd');
        el.setAttribute('stroke-width', on ? '2.2' : '1.4');
        el.setAttribute('fill', on ? '#f0fdfa' : '#ffffff');
      }
    };
    setBox('#h-box-ps', step >= 1);
    setBox('#h-box-nn', step >= 1);
    setBox('#h-box-dn1', step >= 2);
    setBox('#h-box-dn2', step >= 2);
    const st = slide.querySelector('#hui-status');
    if (st) {
      st.textContent = step >= 2 ? 'HEALTHY · Live_repl=2' : (step === 1 ? '192.698 B · repl=2' : 'Chờ lệnh kiểm tra');
      st.className = 'pill ' + (step >= 2 ? 'pill-ok' : (step === 1 ? 'pill-hdfs' : 'pill-gray'));
    }
  }

  function buildHdfsBlocks() {
    return [
      {
        cmd: 'docker compose exec -T client hdfs dfs -ls /data/pagerank/snap/email-Eu-core.txt',
        charMs: 15,
        onEnter() { runWireDot('#hdfs-dot-1', '#hdfs-wire-1', 0.55, 0); },
        lines: [
          { delay: 400, cls: 'wt-hl', html: '-rw-r--r--   <span class="wt-ok">2</span> hadoop supergroup   <span class="wt-w">192698</span> 2026-12-21 14:48 /data/pagerank/snap/email-Eu-core.txt', onShow() { setHdfsUi(1); } }
        ]
      },
      {
        cmd: 'docker compose exec -T client hdfs fsck /data/pagerank/snap/email-Eu-core.txt -files -blocks -locations',
        charMs: 13,
        showNextPrompt: false,
        onEnter() { runWireDot('#hdfs-dot-1', '#hdfs-wire-1', 0.45, 0); },
        lines: [
          { delay: 320, cls: 'wt-d', html: 'Connecting to namenode via http://namenode:9870/fsck?ugi=hadoop&amp;files=1&amp;blocks=1' },
          { delay: 360, html: '/data/pagerank/snap/email-Eu-core.txt 192698 bytes, replication=2, 1 block(s): <span class="wt-ok">OK</span>', onShow() { runWireDot('#hdfs-dot-2', '#hdfs-wire-2a', 0.60, 0); runWireDot('#hdfs-dot-3', '#hdfs-wire-2b', 0.60, 0.10); } },
          { delay: 400, cls: 'wt-hl-ok', html: '0. blk_1073741825 len=192698 <span class="wt-ok">Live_repl=2</span> [datanode1, datanode2]', onShow() { setHdfsUi(2); } },
          { delay: 200, html: '<span class="wt-ok">Status: HEALTHY</span> · Total size: 192698 B · Total blocks: 1' }
        ]
      }
    ];
  }

  function syncHdfsSlide(force) {
    const slide = document.getElementById('slide-hdfs');
    if (!slide || !hdfsPlayer) return;
    if (Reveal.getCurrentSlide() !== slide) { hdfsPlayer.cancel(); lastHdfsStep = -1; return; }
    const step = slide.querySelectorAll('.frag-trigger.visible').length;
    if (!force && step === lastHdfsStep) return;
    lastHdfsStep = step;
    const blocks = buildHdfsBlocks();
    if (step === 0) { setHdfsUi(0); hdfsPlayer.idlePrompt(); }
    else if (step === 1) { setHdfsUi(0); hdfsPlayer.playSequence([], blocks[0]); }
    else { setHdfsUi(1); hdfsPlayer.playSequence([blocks[0]], blocks[1]); }
  }

  /* ==================== SLIDE 9: 4-COLUMN DATA EVOLUTION ==================== */
  const EVO_NOTES = [
    'Lệnh nạp: hdfs dfs -put /work/dataset/email-Eu-core.txt /data/pagerank/snap/  →  Lưu nguyên gốc 25.571 cặp edge "u v" cách nhau dấu cách.',
    'Tiền xử lý: run.py initialize()  →  Gộp adjacency list 3 cột Tab (node · 1/1005 · links), gán "-" cho 137 dead node như node 78.',
    'Trong MapReduce (Iter 1 & 2): Mapper phát cấu trúc S và đóng góp C = rank / out(u); Shuffle gom theo khóa node về 2 Reducer, kèm Counter DanglingMass.',
    'Đầu ra HDFS: .../iter-002/part-00000 & part-00001  →  Giữ đúng chuẩn 3 cột TSV với điểm mới để sẵn sàng lặp tiếp hoặc kiểm chứng.'
  ];

  function selectEvoCol(idx) {
    document.querySelectorAll('.evo-card[data-evo]').forEach(c => {
      c.classList.toggle('active', Number(c.getAttribute('data-evo')) === idx);
    });
    const note = document.getElementById('evo-note');
    if (note) note.textContent = EVO_NOTES[idx] || EVO_NOTES[0];
  }

  function setupEvoSlide() {
    document.querySelectorAll('.evo-card[data-evo]').forEach(c => {
      c.addEventListener('click', (e) => { e.stopPropagation(); selectEvoCol(Number(c.getAttribute('data-evo'))); });
    });
    selectEvoCol(0);
  }

  function syncEvoSlide() {
    const s = document.getElementById('slide-lineage');
    if (!s || Reveal.getCurrentSlide() !== s) return;
    selectEvoCol(Math.min(s.querySelectorAll('.frag-trigger.visible').length, 3));
  }

  /* ==================== SLIDE 10: DEMO 3 — YARN (ZERO SCROLLBAR) ==================== */
  let yarnPlayer = null;
  let lastYarnStep = -1;

  function setYarnCard(who, pct, statusCls, statusTxt, metaTxt, visible) {
    const card = document.getElementById(`card-${who}`);
    const bar = document.getElementById(`bar-${who}`);
    const st = document.getElementById(`status-${who}`);
    const mt = document.getElementById(`meta-${who}`);
    if (card && visible !== undefined) card.style.opacity = visible ? '1' : '0.32';
    if (bar) bar.style.width = pct + '%';
    if (st) { st.className = 'st-badge ' + statusCls; st.textContent = statusTxt; }
    if (mt) mt.textContent = metaTxt;
  }

  function setNmLoad(txt1, txt2) {
    const a = document.getElementById('nm1-load');
    const b = document.getElementById('nm2-load');
    if (a) a.textContent = txt1;
    if (b) b.textContent = txt2;
  }

  function setGantt(sel, on) {
    document.querySelectorAll(sel).forEach(el => el.classList.toggle('lit', !!on));
  }

  function resetYarnUi() {
    setYarnCard('py', 0, 'st-wait', 'WAITING', 'Chờ gửi lệnh benchmark.ps1...', true);
    setYarnCard('java', 0, 'st-wait', 'QUEUED', 'Chờ sau Python Streaming', false);
    setYarnCard('pig', 0, 'st-wait', 'QUEUED', 'Chờ sau Java MapReduce', false);
    setNmLoad('0 / 1280 MB', '0 / 1280 MB');
    setGantt('.g-seg', false);
  }

  function buildYarnBlocks() {
    return [
      {
        cmd: '.\\benchmark.ps1 -Run email-eu-core-bench01 -Iterations 2 -Reducers 2',
        charMs: 16,
        showNextPrompt: false,
        doneLabel: 'Python iter 1 xong',
        lines: [
          { delay: 220, cls: 'wt-py', html: 'Starting python (2 iterations)' },
          { delay: 280, cls: 'wt-d', html: '14:49:30 Submitted application_1797864331505_0001', onShow() { setYarnCard('py', 10, 'st-acc', 'ACCEPTED', 'application_1797864331505_0001 (Iter 1/2)', true); setNmLoad('512 / 1280 MB', '0 / 1280 MB'); } },
          { delay: 380, cls: 'wt-hl', html: '14:49:47 INFO Job: <span class="wt-w">map 0% reduce 0%</span>', onShow() { setYarnCard('py', 22, 'st-run', 'RUNNING · map 0%', 'job_..._0001 đang khởi chạy Map tasks', true); setNmLoad('1024 / 1280 MB', '512 / 1280 MB'); } },
          { delay: 380, cls: 'wt-hl', html: '14:49:57 INFO Job: <span class="wt-w">map 50% reduce 0%</span>', onShow() { setYarnCard('py', 36, 'st-run', 'RUNNING · map 50%', 'job_..._0001 · Map 1/2 xong', true); } },
          { delay: 380, cls: 'wt-hl', html: '14:50:06 INFO Job: <span class="wt-w">map 100% reduce 0%</span>', onShow() { setYarnCard('py', 46, 'st-run', 'RUNNING · reduce 0%', 'job_..._0001 · Shuffle 878 KB → 2R', true); } },
          { delay: 340, cls: 'wt-hl-ok', html: '14:50:09 INFO Job: <span class="wt-ok">map 100% reduce 100%</span>', onShow() { setYarnCard('py', 56, 'st-run', 'Iter 1 xong · 40 s', 'job_..._0001 completed successfully', true); setGantt('.g-py1', true); } }
        ]
      },
      {
        showNextPrompt: false,
        doneLabel: 'Python xong (86,9 s)',
        lines: [
          { delay: 220, cls: 'wt-d', html: '14:50:17 iter 2/2 → Submitted application_..._0002', onShow() { setYarnCard('py', 74, 'st-run', 'RUNNING · Iter 2/2', 'job_..._0002 đang chạy', true); } },
          { delay: 360, cls: 'wt-d', html: '14:50:46 job_1797864331505_0002 completed successfully', onShow() { setYarnCard('py', 100, 'st-ok', 'SUCCEEDED · 86,9 s', 'job_..._0001 (40s) · job_..._0002 (29s)', true); setGantt('.g-py2', true); setNmLoad('0 / 1280 MB', '0 / 1280 MB'); } },
          { delay: 160, html: '<span class="wt-py">MapReduce elapsed: 86.9 s</span> <span class="wt-d">(2 job YARN)</span>' }
        ]
      },
      {
        showNextPrompt: false,
        doneLabel: 'Java xong (59,0 s)',
        lines: [
          { delay: 220, cls: 'wt-jv', html: 'Starting java (2 iterations)', onShow() { setYarnCard('java', 16, 'st-acc', 'ACCEPTED', 'Build JAR xong → nộp job_..._0003', true); setNmLoad('512 / 1280 MB', '512 / 1280 MB'); } },
          { delay: 340, cls: 'wt-d', html: '14:51:09 _0003 (23s) → 14:51:38 _0004 (23s) completed', onShow() { setYarnCard('java', 68, 'st-run', 'RUNNING · Iter 2/2', 'JVM native · 2 Map → 2 Reduce', true); } },
          { delay: 360, html: '<span class="wt-jv">MapReduce elapsed: 59.0 s</span> <span class="wt-ok">Nhanh nhất</span>', onShow() { setYarnCard('java', 100, 'st-ok', 'SUCCEEDED · 59,0 s', 'job_..._0003 (23s) · job_..._0004 (23s)', true); setGantt('.g-java', true); setNmLoad('0 / 1280 MB', '0 / 1280 MB'); } }
        ]
      },
      {
        showNextPrompt: false,
        doneLabel: 'Hoàn tất 3 phiên bản',
        lines: [
          { delay: 220, cls: 'wt-pg', html: 'Starting pig (2 iterations)', onShow() { setYarnCard('pig', 24, 'st-run', 'RUNNING · job_0005', 'Iter 1: GROUP ALL (1R)', true); setNmLoad('512 / 1280 MB', '512 / 1280 MB'); } },
          { delay: 340, cls: 'wt-d', html: '14:52:22 v1: _0005(28s)→_0006(31s) · Success!', onShow() { setYarnCard('pig', 58, 'st-run', 'RUNNING · job_0007', 'Iter 2: GROUP ALL → COGROUP', true); } },
          { delay: 360, cls: 'wt-d', html: '14:53:30 v2: _0007(28s)→_0008(31s) · Success!', onShow() { setYarnCard('pig', 100, 'st-ok', 'SUCCEEDED · 135,6 s', '_0005→_0006 (v1) · _0007→_0008 (v2)', true); setGantt('.g-pig', true); setNmLoad('0 / 1280 MB', '0 / 1280 MB'); } },
          { delay: 160, html: '<span class="wt-pg">MapReduce elapsed: 135.6 s</span> <span class="wt-d">(4 job YARN)</span>' },
          { delay: 180, cls: 'wt-ok', html: 'Saved: .\\benchmarks\\email-eu-core-bench01\\timings.csv' }
        ]
      }
    ];
  }

  function syncYarnSlide(force) {
    const slide = document.getElementById('slide-yarn');
    if (!slide || !yarnPlayer) return;
    if (Reveal.getCurrentSlide() !== slide) { yarnPlayer.cancel(); lastYarnStep = -1; return; }
    const step = slide.querySelectorAll('.frag-trigger.visible').length;
    if (!force && step === lastYarnStep) return;
    lastYarnStep = step;
    const blocks = buildYarnBlocks();
    resetYarnUi();
    if (step === 0) { yarnPlayer.idlePrompt(); return; }
    if (step >= 2) { setYarnCard('py', 56, 'st-run', 'Iter 1 xong · 40 s', 'job_..._0001 completed', true); setGantt('.g-py1', true); }
    if (step >= 3) { setYarnCard('py', 100, 'st-ok', 'SUCCEEDED · 86,9 s', 'job_..._0001 (40s) · job_..._0002 (29s)', true); setGantt('.g-py2', true); }
    if (step >= 4) { setYarnCard('java', 100, 'st-ok', 'SUCCEEDED · 59,0 s', 'job_..._0003 (23s) · job_..._0004 (23s)', true); setGantt('.g-java', true); }
    yarnPlayer.playSequence(blocks.slice(0, step - 1), blocks[step - 1]);
  }

  /* ==================== SLIDE 11: DEMO 4 — TIMINGS.CSV (ZERO SCROLLBAR) ==================== */
  let resPlayer = null;
  let lastResStep = -1;

  function buildResBlock() {
    return {
      cmd: 'Import-Csv ".\\benchmarks\\email-eu-core-bench01\\timings.csv" | Format-Table',
      charMs: 15,
      showNextPrompt: false,
      doneLabel: '3 dòng đã nạp',
      lines: [
        { delay: 220, cls: 'wt-d', html: 'Method  Iterations Reducers MapReduceSeconds ClientSeconds ResultHdfs' },
        { delay: 120, cls: 'wt-d', html: '------  ---------- -------- ---------------- ------------- ----------' },
        { delay: 180, html: '<span class="wt-py">python</span>  2          2        <span class="wt-py">86.9</span>             100           /user/hadoop/pagerank/email-eu-core-bench01/python/iter-002' },
        { delay: 180, html: '<span class="wt-jv">java</span>    2          2        <span class="wt-jv">59</span>               75.3          /user/hadoop/pagerank/email-eu-core-bench01/java/iter-002' },
        { delay: 180, html: '<span class="wt-pg">pig</span>     2          2        <span class="wt-pg">135.6</span>            147.5         /user/hadoop/pagerank/email-eu-core-bench01/pig/iter-002' }
      ]
    };
  }

  function syncResultsSlide(force) {
    const slide = document.getElementById('slide-results');
    if (!slide || !resPlayer) return;
    if (Reveal.getCurrentSlide() !== slide) { resPlayer.cancel(); lastResStep = -1; return; }
    const step = slide.querySelectorAll('.frag-trigger.visible').length;
    if (!force && step === lastResStep) return;
    lastResStep = step;
    const chart = document.getElementById('res-chart-box');
    const block = buildResBlock();

    if (step === 0) {
      resPlayer.idlePrompt();
      if (chart) chart.style.opacity = '0';
      slide.querySelectorAll('.bar-fill[data-w]').forEach(el => { el.style.width = '0%'; });
    } else if (step === 1) {
      if (chart) chart.style.opacity = '0';
      slide.querySelectorAll('.bar-fill[data-w]').forEach(el => { el.style.width = '0%'; });
      resPlayer.playSequence([], block);
    } else {
      resPlayer.playSequence([block], null);
      if (chart) { if (window.gsap) gsap.to(chart, { opacity: 1, duration: 0.35 }); else chart.style.opacity = '1'; }
      slide.querySelectorAll('.bar-fill[data-w]').forEach(el => {
        const w = el.getAttribute('data-w');
        if (window.gsap) gsap.to(el, { width: w, duration: 0.78, ease: 'power3.out' });
        else el.style.width = w;
      });
      animateCounter(slide.querySelector('#c-java'), 59.0, ' s');
      animateCounter(slide.querySelector('#c-py'), 86.9, ' s');
      animateCounter(slide.querySelector('#c-pig'), 135.6, ' s');
    }
  }

  function syncBreakdownSlide() {
    const slide = document.getElementById('slide-breakdown');
    if (!slide) return;
    const on = Reveal.getCurrentSlide() === slide;
    slide.querySelectorAll('.bar-fill[data-w], .bar-ext[data-w]').forEach(el => {
      const w = on ? el.getAttribute('data-w') : '0%';
      if (window.gsap) gsap.to(el, { width: w, duration: 0.78, ease: 'power3.out' });
      else el.style.width = w;
    });
  }

  /* ==================== REAL LOG MODAL ==================== */
  const LOG_DATA = {
    java: `E:\\PageRank-BigData\\benchmarks\\email-eu-core-bench01\\java.log
------------------------------------------------------------------
Iter 1 · job_1797864331505_0003 (14:51:09 → 14:51:32 · 23 s)
  Launched map tasks = 1  |  Launched reduce tasks = 2
  Map input records  = 1005 | Map output records = 26576
  Reduce shuffle     = 852.499 bytes | Reduce output = 1005
  All map tasks      = 3.443 ms  |  All reduce tasks = 10.869 ms
  CPU time spent     = 6.080 ms  |  GC time = 322 ms
  DANGLING_MASS      = 49243258051972

Iter 2 · job_1797864331505_0004 (14:51:38 → 14:52:01 · 23 s)
  All map tasks      = 8.569 ms  |  All reduce tasks = 10.150 ms
  DANGLING_MASS      = 40890618050650
→ MapReduceSeconds: 59,0 s   |   ClientSeconds: 75,3 s`,

    python: `E:\\PageRank-BigData\\benchmarks\\email-eu-core-bench01\\python.log
------------------------------------------------------------------
Iter 1 · job_1797864331505_0001 (14:49:30 → 14:50:10 · 40 s)
  Launched map tasks = 2  |  Launched reduce tasks = 2
  Map input records  = 1005 | Map output records = 26576
  Reduce shuffle     = 878.082 bytes | Reduce output = 1005
  All map tasks      = 20.917 ms | All reduce tasks = 17.971 ms
  CPU time spent     = 11.360 ms | GC time = 624 ms
  PageRank Counter   : DanglingMass = 49243258051972

Iter 2 · job_1797864331505_0002 (14:50:17 → 14:50:46 · 29 s)
  All map tasks      = 15.977 ms | All reduce tasks = 10.783 ms
  PageRank Counter   : DanglingMass = 40890618050650
→ MapReduceSeconds: 86,9 s   |   ClientSeconds: 100,0 s`,

    pig: `E:\\PageRank-BigData\\benchmarks\\email-eu-core-bench01\\pig.log
------------------------------------------------------------------
Iter 1 (14:52:22 → 14:53:21 · 2 job nối tiếp):
  job_0005 | Maps=1 Reduces=1 | Map 5s   Reduce 3s | MULTI_QUERY,COMBINER (dangling,total)
  job_0006 | Maps=2 Reduces=2 | Map 5-7s Reduce 7s | COGROUP (joined,updated)

Iter 2 (14:53:30 → 14:54:29 · 2 job nối tiếp):
  job_0007 | Maps=1 Reduces=1 | Map 5s   Reduce 3s | MULTI_QUERY,COMBINER (dangling,total)
  job_0008 | Maps=2 Reduces=2 | Map 5-7s Reduce 6s | COGROUP (joined,updated)
→ MapReduceSeconds: 135,6 s (4 job YARN)  |  ClientSeconds: 147,5 s`
  };

  function setupLogModal() {
    const modal = document.getElementById('log-modal');
    const body = document.getElementById('log-body');
    const tabs = document.querySelectorAll('[data-log-tab]');
    const close = document.getElementById('log-close');
    function show(k) {
      tabs.forEach(t => t.classList.toggle('active', t.getAttribute('data-log-tab') === k));
      if (body) body.textContent = LOG_DATA[k] || '';
    }
    document.querySelectorAll('[data-open-log]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); show(btn.getAttribute('data-open-log') || 'java'); modal && modal.classList.add('open'); });
    });
    tabs.forEach(t => t.addEventListener('click', () => show(t.getAttribute('data-log-tab'))));
    close && close.addEventListener('click', () => modal.classList.remove('open'));
    modal && modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
  }

  /* ==================== AUTO-PLAY & REPLAY CONTROLS ==================== */
  let autoTimer = null;
  let activePlayBtn = null;

  function stopAutoPlay() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (activePlayBtn) { activePlayBtn.classList.remove('active'); activePlayBtn.textContent = 'Tự chạy demo'; activePlayBtn = null; }
  }

  function setupDemoControls() {
    document.querySelectorAll('[data-demo-play]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slide = btn.closest('section');
        if (!slide) return;
        if (activePlayBtn === btn) { stopAutoPlay(); return; }
        stopAutoPlay();
        if (!slide.querySelectorAll('.frag-trigger:not(.visible)').length) {
          const i = Reveal.getIndices();
          Reveal.slide(i.h, i.v, -1);
          syncAll(true);
        }
        activePlayBtn = btn;
        btn.classList.add('active');
        btn.textContent = 'Dừng demo';
        const pace = Number(btn.getAttribute('data-pace') || 3600);
        const tick = () => {
          if (activePlayBtn !== btn || Reveal.getCurrentSlide() !== slide) { stopAutoPlay(); return; }
          if (!slide.querySelectorAll('.frag-trigger:not(.visible)').length) { stopAutoPlay(); return; }
          Reveal.nextFragment();
          if (slide.querySelectorAll('.frag-trigger:not(.visible)').length) autoTimer = setTimeout(tick, pace);
          else autoTimer = setTimeout(stopAutoPlay, 1500);
        };
        autoTimer = setTimeout(tick, 200);
      });
    });

    document.querySelectorAll('[data-demo-replay]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        stopAutoPlay();
        const i = Reveal.getIndices();
        Reveal.slide(i.h, i.v, -1);
        syncAll(true);
      });
    });
  }

  /* ==================== SPEAKER NOTES ==================== */
  function updateNotes() {
    const b = document.getElementById('nd-bd');
    const t = document.getElementById('nd-ti');
    const s = Reveal.getCurrentSlide();
    if (!b || !t || !s) return;
    const h = s.querySelector('h1, h2');
    t.textContent = `Speaker Notes · ${Reveal.getIndices().h + 1}/${Reveal.getTotalSlides()} — ${h ? h.textContent.trim() : ''}`;
    const aside = s.querySelector('aside.notes');
    b.textContent = aside ? aside.textContent.trim() : '';
  }

  function setupKeys() {
    const drawer = document.getElementById('notes-drawer');
    document.getElementById('nd-x')?.addEventListener('click', () => drawer.classList.remove('open'));
    document.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'n' || e.key === 'N') { drawer && drawer.classList.toggle('open'); updateNotes(); }
      if (e.key === 'Escape') { document.getElementById('log-modal')?.classList.remove('open'); }
    });
  }

  function syncAll(force) {
    syncWorkedSlide();
    syncMrSlide();
    syncHdfsSlide(force);
    syncEvoSlide();
    syncYarnSlide(force);
    syncResultsSlide(force);
    syncBreakdownSlide();
    updateNotes();
    window.PageRank3D && window.PageRank3D.syncForSlide(Reveal.getCurrentSlide());
  }

  document.addEventListener('DOMContentLoaded', () => {
    Reveal.initialize({
      width: 1280,
      height: 720,
      margin: 0.02,
      minScale: 0.2,
      maxScale: 2.0,
      hash: true,
      controls: false,
      progress: true,
      slideNumber: 'c / t',
      center: false,
      transition: 'fade',
      transitionSpeed: 'fast',
      plugins: typeof RevealNotes !== 'undefined' ? [RevealNotes] : []
    });

    Reveal.on('ready', () => {
      hdfsPlayer = new TerminalPlayer(document.getElementById('wt-hdfs'), 'ts-hdfs');
      yarnPlayer = new TerminalPlayer(document.getElementById('wt-yarn'), 'ts-yarn');
      resPlayer  = new TerminalPlayer(document.getElementById('wt-results'), 'ts-results');

      window.PageRank3D && window.PageRank3D.init();
      setupSimControls();
      setupMrSlide();
      setupCodeTabs();
      setupDockerSlide();
      setupEvoSlide();
      setupLogModal();
      setupDemoControls();
      setupKeys();
      syncAll(true);
    });

    Reveal.on('slidechanged', () => { stopAutoPlay(); syncAll(true); });
    Reveal.on('fragmentshown', () => syncAll(false));
    Reveal.on('fragmenthidden', () => syncAll(false));
  });
})();
