/* Studio Reveal.js + GSAP Interactive Controller (v3 — Zero Clutter, Wire-Accurate Motion) */
(function () {
  let autoPlayTimer = null;
  let activePlayBtn = null;
  const typedCache = new WeakSet();

  function stopAutoPlay() {
    if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }
    if (activePlayBtn) {
      activePlayBtn.classList.remove('active');
      activePlayBtn.textContent = 'Tự chạy demo';
      activePlayBtn = null;
    }
  }

  /* Animate a dot strictly along an SVG <path> wire and fade out cleanly BEFORE reaching node text */
  function runWireDot(dotSel, pathSel, duration, delay) {
    const dot = document.querySelector(dotSel);
    const path = document.querySelector(pathSel);
    if (!dot || !path || !path.getTotalLength || !window.gsap) return;
    const total = path.getTotalLength();
    const state = { p: 0 };
    gsap.killTweensOf(dot);
    gsap.set(dot, { opacity: 0 });
    gsap.to(state, {
      p: 1,
      duration: duration || 0.75,
      delay: delay || 0,
      ease: 'power1.inOut',
      onStart() { dot.style.opacity = '1'; },
      onUpdate() {
        const pt = path.getPointAtLength(state.p * total);
        dot.setAttribute('cx', pt.x.toFixed(1));
        dot.setAttribute('cy', pt.y.toFixed(1));
        if (state.p > 0.85) dot.style.opacity = Math.max(0, (1 - state.p) / 0.15).toFixed(2);
      },
      onComplete() { dot.style.opacity = '0'; }
    });
  }

  function typeCommand(el) {
    if (!el || typedCache.has(el)) return;
    const full = el.getAttribute('data-type') || el.textContent;
    el.setAttribute('data-type', full);
    typedCache.add(el);
    if (!window.gsap) { el.textContent = full; return; }
    const o = { len: 0 };
    el.textContent = '';
    gsap.to(o, {
      len: full.length,
      duration: Math.min(0.85, Math.max(0.32, full.length * 0.011)),
      ease: 'none',
      onUpdate() { el.textContent = full.slice(0, Math.round(o.len)); }
    });
  }

  function animateCounter(el, target, suffix) {
    if (!el) return;
    if (!window.gsap) { el.textContent = target.toFixed(1).replace('.', ',') + suffix; return; }
    const o = { v: 0 };
    gsap.to(o, {
      v: target, duration: 0.75, ease: 'power2.out',
      onUpdate() { el.textContent = o.v.toFixed(1).replace('.', ',') + suffix; }
    });
  }

  /* ==================== SLIDE 3: 3D PAGERANK SIM CONTROLS ==================== */
  function setupSimControls() {
    let iter = 0;
    const badge = document.getElementById('sim-iter-badge');
    const sBtn = document.getElementById('btn-sim-step');
    const dBtn = document.getElementById('btn-sim-dangling');
    const rBtn = document.getElementById('btn-sim-reset');

    if (sBtn) sBtn.addEventListener('click', () => {
      const s = window.PageRank3D && window.PageRank3D.get();
      if (!s) return;
      s.step();
      iter += 1;
      if (badge) badge.textContent = `Vòng t = ${iter} · ∑PR = 1,00`;
    });
    if (dBtn) dBtn.addEventListener('click', () => {
      const s = window.PageRank3D && window.PageRank3D.get();
      s && s.danglingWave();
    });
    if (rBtn) rBtn.addEventListener('click', () => {
      const s = window.PageRank3D && window.PageRank3D.get();
      if (!s) return;
      s.reset();
      iter = 0;
      if (badge) badge.textContent = 'Vòng t = 0 · PR₀ = 1/N';
    });
  }

  /* ==================== SLIDE 4: WIRE-ACCURATE MAPREDUCE DATAFLOW ==================== */
  const MR_STAGES = {
    map: {
      title: '1. Map — Phát cấu trúc (S) và chia hạng theo bậc ra (C)',
      desc: 'Đọc 1.005 dòng trạng thái nút; mỗi nút phát 1 bản ghi cấu trúc S và k bản ghi đóng góp C = rank / k tới nút đích.',
      code: 'Input : 160\t0.000995\t62,86,5\nEmit S: (160, "S\t62,86,5")\nEmit C: (62,  "C\t0.0003317")  → Tổng 26.576 bản ghi/vòng'
    },
    shuffle: {
      title: '2. Shuffle & Sort — Gom toàn bộ thông điệp về 2 Reducer',
      desc: 'Phân hoạch theo khóa node (hash % 2) để danh sách kề S và mọi đóng góp C của cùng một nút hội tụ tại đúng 1 reducer.',
      code: 'Reducer 0 ← nhóm nút chẵn (160, 62, 86...)\nReducer 1 ← nhóm nút lẻ   (5, 107...)\nShuffle bytes ≈ 852–878 KB/vòng · 0 Failed Shuffles'
    },
    reduce: {
      title: '3. Reduce — Cộng đóng góp đến & ghi trạng thái vòng mới',
      desc: 'Khôi phục danh sách kề từ S, cộng dồn toàn bộ C thành inbound, tính hạng mới với d = 0,85 rồi ghi ra HDFS.',
      code: 'base = (1 - 0.85 + 0.85 * dangling_mass) / 1005\nrank = base + 0.85 * inbound\nHDFS : /user/hadoop/pagerank/.../iter-001/part-r-0000*'
    },
    dangling: {
      title: '4. Gom DanglingMass — Nguyên nhân chênh lệch số job',
      desc: '137 nút cụt không phát cạnh ra. Python & Java cộng dồn bằng Hadoop Counter ngay trong reducer; Pig buộc tách thêm 1 job GROUP ALL.',
      code: 'Python / Java : Counter("PageRank","DanglingMass") = 49243258051972 (1 job/vòng)\nApache Pig    : GROUP dangling ALL (1 reducer) → 2 job nối tiếp/vòng'
    }
  };

  function fireMrPackets() {
    runWireDot('#mr-dot-1', '#wire-in-map', 0.55, 0);
    runWireDot('#mr-dot-2', '#wire-map-shuf-s', 0.60, 0.35);
    runWireDot('#mr-dot-3', '#wire-map-shuf-c', 0.60, 0.45);
    runWireDot('#mr-dot-4', '#wire-shuf-red', 0.55, 0.85);
    runWireDot('#mr-dot-5', '#wire-red-out', 0.50, 1.25);
    runWireDot('#mr-dot-6', '#wire-dang-loop', 1.05, 1.35);
  }

  function setupMapReduceSlide() {
    const btns = document.querySelectorAll('[data-mr-stage]');
    const tEl = document.getElementById('mr-title');
    const dEl = document.getElementById('mr-desc');
    const cEl = document.getElementById('mr-code');

    function pick(k) {
      const m = MR_STAGES[k];
      if (!m) return;
      btns.forEach(b => b.classList.toggle('active', b.getAttribute('data-mr-stage') === k));
      if (tEl) tEl.textContent = m.title;
      if (dEl) dEl.textContent = m.desc;
      if (cEl) cEl.textContent = m.code;
      document.querySelectorAll('.mr-node').forEach(el => {
        el.setAttribute('stroke-width', el.getAttribute('data-box') === k ? '2.8' : '1.4');
      });
    }
    btns.forEach(b => b.addEventListener('click', () => pick(b.getAttribute('data-mr-stage'))));
    const runBtn = document.getElementById('btn-mr-run');
    if (runBtn) runBtn.addEventListener('click', fireMrPackets);
    pick('map');
  }

  /* ==================== SLIDE 5: AUTHENTIC DOCKER DESKTOP + SETUP ==================== */
  const DK_NODES = {
    namenode:        { name: 'namenode',        role: 'HDFS Master',        img: 'apache/hadoop:3.4.2',          port: '19870:9870 · RPC 8020', mem: 'Volume namenode-data',   cmd: 'hdfs namenode',       note: 'Quản lý metadata cây thư mục và ánh xạ block cho email-Eu-core.txt (1 block, replication=2).' },
    datanode1:       { name: 'datanode1',       role: 'HDFS Worker #1',     img: 'apache/hadoop:3.4.2',          port: 'Internal bridge',       mem: 'Volume datanode1-data',  cmd: 'hdfs datanode',       note: 'Lưu bản sao block #1 (192.698 byte) và phân mảnh kết quả iter-001, iter-002.' },
    datanode2:       { name: 'datanode2',       role: 'HDFS Worker #2',     img: 'apache/hadoop:3.4.2',          port: 'Internal bridge',       mem: 'Volume datanode2-data',  cmd: 'hdfs datanode',       note: 'Lưu bản sao block #2 (Live_repl=2), đảm bảo dữ liệu sẵn sàng trên cả 2 node.' },
    resourcemanager: { name: 'resourcemanager', role: 'YARN Master',        img: 'apache/hadoop:3.4.2',          port: '18088:8088',            mem: 'CapacityScheduler',      cmd: 'yarn resourcemanager',note: 'Tiếp nhận 8 ứng dụng YARN (_0001.._0008), lập lịch container 512 MB cho AM, Map và Reduce.' },
    nodemanager1:    { name: 'nodemanager1',    role: 'YARN Worker #1',     img: 'pagerank-hadoop-worker:3.4.2', port: 'mapreduce_shuffle',     mem: '1.280 MB · 2 vCore',     cmd: 'yarn nodemanager',    note: 'Chạy container Map/Reduce/AM (512 MB, -Xmx384m). Cài sẵn Python 3 cho Hadoop Streaming.' },
    nodemanager2:    { name: 'nodemanager2',    role: 'YARN Worker #2',     img: 'pagerank-hadoop-worker:3.4.2', port: 'mapreduce_shuffle',     mem: '1.280 MB · 2 vCore',     cmd: 'yarn nodemanager',    note: 'Chạy song song reducer thứ 2, nâng tổng năng lực toàn cụm lên 2.560 MB RAM và 4 vCore.' },
    historyserver:   { name: 'historyserver',   role: 'JobHistory Server',  img: 'apache/hadoop:3.4.2',          port: '19888:19888',           mem: 'History daemon',         cmd: 'mapred historyserver',note: 'Lưu counters và lịch sử chi tiết các job MapReduce đã hoàn tất.' },
    client:          { name: 'client',          role: 'Client gửi lệnh',    img: 'pagerank-hadoop-client:3.4.2', port: 'Mount .:/work:ro',      mem: 'Python 3 · JDK · Pig',   cmd: 'docker compose exec', note: 'Gửi toàn bộ lệnh hdfs dfs, hadoop jar, streaming và pig -x mapreduce từ PowerShell.' }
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
      const sets = {
        all: Object.keys(DK_NODES),
        hdfs: ['namenode', 'datanode1', 'datanode2', 'client'],
        yarn: ['resourcemanager', 'nodemanager1', 'nodemanager2', 'historyserver', 'client']
      };
      const allow = sets[mode] || sets.all;
      rows.forEach(r => r.classList.toggle('dim', !allow.includes(r.getAttribute('data-dk'))));
      if (mode === 'hdfs') selectDk('namenode');
      else if (mode === 'yarn') selectDk('resourcemanager');
    }));

    selectDk('resourcemanager');
  }

  /* ==================== SLIDE 6: HDFS DEMO (WIRE-ONLY ANIMATED PACKETS) ==================== */
  function syncHdfsSlide() {
    const slide = document.getElementById('slide-hdfs');
    if (!slide) return;
    const s1 = slide.querySelector('[data-hdfs-step="1"]')?.classList.contains('visible');
    const s2 = slide.querySelector('[data-hdfs-step="2"]')?.classList.contains('visible');

    if (s1) typeCommand(slide.querySelector('#cmd-hdfs-ls'));
    if (s2) typeCommand(slide.querySelector('#cmd-hdfs-fsck'));

    const setBox = (id, on) => {
      const el = slide.querySelector(id);
      if (el) {
        el.setAttribute('stroke', on ? '#0f766e' : '#d0d5dd');
        el.setAttribute('stroke-width', on ? '2.2' : '1.4');
        el.setAttribute('fill', on ? '#f0fdfa' : '#ffffff');
      }
    };
    setBox('#h-box-ps', s1);
    setBox('#h-box-nn', s1);
    setBox('#h-box-dn1', s2);
    setBox('#h-box-dn2', s2);

    const statusBadge = slide.querySelector('#hui-status');
    if (statusBadge) {
      statusBadge.textContent = s2 ? 'HEALTHY · Live_repl=2' : (s1 ? '192.698 B · repl=2' : 'Đang chờ kiểm tra');
      statusBadge.className = 'pill ' + (s2 ? 'pill-ok' : (s1 ? 'pill-hdfs' : 'pill-gray'));
    }

    if (s1 && !s2) {
      runWireDot('#hdfs-dot-1', '#hdfs-wire-1', 0.65, 0.05);
    }
    if (s2) {
      runWireDot('#hdfs-dot-2', '#hdfs-wire-2a', 0.65, 0.05);
      runWireDot('#hdfs-dot-3', '#hdfs-wire-2b', 0.65, 0.14);
    }
  }

  /* ==================== SLIDE 7: VS CODE + YARN DAG ==================== */
  const CODE_TABS = {
    python: {
      meta: 'python/mapper.py (11) + reducer.py (33) · 44 dòng',
      badge: '1 job / vòng · 2 job YARN',
      badgeCls: 'pill-py',
      code:
`# mapper.py — phát cấu trúc S và chia điểm C
for line in sys.stdin:
    node, rank, links = line.rstrip("\\n").split("\\t")
    print(f"{node}\\tS\\t{links}")
    if links != "-":
        targets = links.split(",")
        share = float(rank) / len(targets)
        for target in targets:
            print(f"{target}\\tC\\t{share}")

# reducer.py — gom DanglingMass qua Hadoop Counter
rank = base + damping * inbound
print(f"{node}\\t{rank:.17g}\\t{links}")
if links == "-":
<span class="hl-dangling">    print(f"reporter:counter:PageRank,DanglingMass,{round(rank*1e15)}", file=sys.stderr)</span>`,
      dag:
`<svg viewBox="0 0 440 120" style="width:100%;height:112px;display:block;">
  <defs><marker id="a-py" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#2563eb"/></marker></defs>
  <rect x="6" y="14" width="188" height="90" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
  <text x="100" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d4ed8">Vòng 1 · job_0001</text>
  <text x="100" y="59" text-anchor="middle" font-size="11" fill="#334155">2 Map → 2 Reduce (pipe)</text>
  <rect x="24" y="70" width="152" height="22" rx="5" fill="#fffaeb" stroke="#f59e0b"/>
  <text x="100" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b54708">Counter: DanglingMass</text>
  <line x1="196" y1="59" x2="240" y2="59" stroke="#2563eb" stroke-width="2" marker-end="url(#a-py)"/>
  <rect x="246" y="14" width="188" height="90" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
  <text x="340" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d4ed8">Vòng 2 · job_0002</text>
  <text x="340" y="59" text-anchor="middle" font-size="11" fill="#334155">Đọc iter-001 + Counter</text>
  <rect x="264" y="70" width="152" height="22" rx="5" fill="#ecfdf3" stroke="#15803d"/>
  <text x="340" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">Hoàn tất: 86,9 giây</text>
</svg>`,
      points: [
        'Chạy tiến trình Python ngoài JVM, trao đổi dữ liệu qua <span class="code-chip">stdin/stdout</span>.',
        'Dùng Hadoop Counter qua <span class="code-chip">stderr</span> nên giữ gọn <strong>1 job/vòng</strong>.',
        'Đánh đổi: tốn chi phí khởi tạo subprocess và tuần tự hóa text.'
      ]
    },
    java: {
      meta: 'java/PageRank.java · 90 dòng (Native MapReduce API)',
      badge: '1 job / vòng · 2 job YARN · Nhanh nhất',
      badgeCls: 'pill-java',
      code:
`// RankMapper — chạy trực tiếp trong JVM container
context.write(new Text(state[0]), new Text("S\\t" + state[2]));
if (!state[2].equals("-")) {
    String[] targets = state[2].split(",");
    double share = Double.parseDouble(state[1]) / targets.length;
    for (String target : targets)
        context.write(new Text(target), new Text("C\\t" + share));
}

// RankReducer — gom DanglingMass native trong bộ nhớ
double rank = base + damping * inbound;
context.write(node, new Text(rank + "\\t" + links));
if (links.equals("-")) {
<span class="hl-dangling">    context.getCounter("PageRank", "DanglingMass").increment(Math.round(rank * 1e15));</span>
}`,
      dag:
`<svg viewBox="0 0 440 120" style="width:100%;height:112px;display:block;">
  <defs><marker id="a-jv" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#ea580c"/></marker></defs>
  <rect x="6" y="14" width="188" height="90" rx="10" fill="#fff7ed" stroke="#ea580c" stroke-width="1.8"/>
  <text x="100" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#c2410c">Vòng 1 · job_0003</text>
  <text x="100" y="59" text-anchor="middle" font-size="11" fill="#334155">1 Map → 2 Reduce (JVM)</text>
  <rect x="24" y="70" width="152" height="22" rx="5" fill="#fffaeb" stroke="#f59e0b"/>
  <text x="100" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b54708">Native Counter: Dangling</text>
  <line x1="196" y1="59" x2="240" y2="59" stroke="#ea580c" stroke-width="2" marker-end="url(#a-jv)"/>
  <rect x="246" y="14" width="188" height="90" rx="10" fill="#fff7ed" stroke="#ea580c" stroke-width="1.8"/>
  <text x="340" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#c2410c">Vòng 2 · job_0004</text>
  <text x="340" y="59" text-anchor="middle" font-size="11" fill="#334155">2 Map → 2 Reduce (JVM)</text>
  <rect x="264" y="70" width="152" height="22" rx="5" fill="#ecfdf3" stroke="#15803d"/>
  <text x="340" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">Nhanh nhất: 59,0 giây</text>
</svg>`,
      points: [
        'Chạy native trong JVM container, không mở tiến trình phụ ngoài.',
        'Dùng <span class="code-chip">context.getCounter()</span> gom nút cụt trong cùng <strong>1 job/vòng</strong>.',
        'Đạt tốc độ cao nhất (<strong>59,0 giây</strong>), đánh đổi bằng mã nguồn dài hơn (90 dòng).'
      ]
    },
    pig: {
      meta: 'pig/iterate.pig · 21 dòng (Pig Latin khai báo)',
      badge: '2 job / vòng · 4 job YARN',
      badgeCls: 'pill-pig',
      code:
`SET default_parallel $reducers;
state    = LOAD '$input' USING PigStorage('\\t') AS (node, score, links);
outgoing = FILTER state BY links != '-';
shares   = FOREACH (FOREACH outgoing GENERATE score, TOKENIZE(links,',') AS t)
           GENERATE FLATTEN(t) AS target, score / (double)SIZE(t) AS share;

joined   = COGROUP state BY node, shares BY target;
incoming = FOREACH joined GENERATE FLATTEN(state),
           (IsEmpty(shares) ? 0.0 : SUM(shares.share)) AS inbound;

dangling = FOREACH state GENERATE (links == '-' ? score : 0.0) AS mass;
<span class="hl-dangling">total    = FOREACH (GROUP dangling ALL) GENERATE SUM(dangling.mass) AS mass;</span>
updated  = FOREACH incoming GENERATE node,
           ((1.0 - $damping + $damping * total.mass)/$nodes + $damping * inbound), links;`,
      dag:
`<svg viewBox="0 0 440 120" style="width:100%;height:112px;display:block;">
  <rect x="4" y="14" width="96" height="90" rx="8" fill="#fffaeb" stroke="#f59e0b" stroke-width="1.6"/>
  <text x="52" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#b54708">job_0005</text>
  <text x="52" y="56" text-anchor="middle" font-size="10" fill="#78350f">GROUP ALL</text>
  <text x="52" y="72" text-anchor="middle" font-size="10" fill="#78350f">1M · 1R</text>
  <text x="52" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#b54708">28 s</text>
  <line x1="102" y1="59" x2="115" y2="59" stroke="#7c3aed" stroke-width="1.8"/>
  <rect x="117" y="14" width="96" height="90" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.6"/>
  <text x="165" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#6d28d9">job_0006</text>
  <text x="165" y="56" text-anchor="middle" font-size="10" fill="#4c1d95">COGROUP</text>
  <text x="165" y="72" text-anchor="middle" font-size="10" fill="#4c1d95">2M · 2R</text>
  <text x="165" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#6d28d9">31 s</text>
  <line x1="215" y1="59" x2="228" y2="59" stroke="#7c3aed" stroke-width="1.8"/>
  <rect x="230" y="14" width="96" height="90" rx="8" fill="#fffaeb" stroke="#f59e0b" stroke-width="1.6"/>
  <text x="278" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#b54708">job_0007</text>
  <text x="278" y="56" text-anchor="middle" font-size="10" fill="#78350f">GROUP ALL</text>
  <text x="278" y="72" text-anchor="middle" font-size="10" fill="#78350f">1M · 1R</text>
  <text x="278" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#b54708">28 s</text>
  <line x1="328" y1="59" x2="341" y2="59" stroke="#7c3aed" stroke-width="1.8"/>
  <rect x="343" y="14" width="93" height="90" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.6"/>
  <text x="389" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#6d28d9">job_0008</text>
  <text x="389" y="56" text-anchor="middle" font-size="10" fill="#4c1d95">COGROUP</text>
  <text x="389" y="72" text-anchor="middle" font-size="10" fill="#4c1d95">2M · 2R</text>
  <text x="389" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#6d28d9">31 s</text>
</svg>`,
      points: [
        'Ngắn gọn nhất (21 dòng), diễn đạt trực tiếp bằng phép <span class="code-chip">COGROUP</span>.',
        'Lệnh <span class="code-chip">GROUP dangling ALL</span> buộc tạo <strong>1 job riêng (1 reducer)</strong> mỗi vòng.',
        'Tổng <strong>4 job YARN nối tiếp</strong> làm tăng gấp đôi thời gian khởi tạo (<strong>135,6 giây</strong>).'
      ]
    }
  };

  function setupCodeTabs() {
    const tabs = document.querySelectorAll('.vsc-tab[data-tech]');
    const meta = document.getElementById('vsc-meta');
    const code = document.getElementById('vsc-code');
    const dag = document.getElementById('vsc-dag');
    const badge = document.getElementById('vsc-badge');
    const list = document.getElementById('vsc-points');

    function pick(k) {
      const d = CODE_TABS[k];
      if (!d) return;
      tabs.forEach(t => t.classList.toggle('active', t.getAttribute('data-tech') === k));
      if (meta) meta.textContent = d.meta;
      if (code) code.innerHTML = d.code;
      if (dag) dag.innerHTML = d.dag;
      if (badge) { badge.textContent = d.badge; badge.className = 'pill ' + d.badgeCls; }
      if (list) list.innerHTML = d.points.map(p => `<li style="font-size:14.5px;color:var(--ink-2);line-height:1.45;">${p}</li>`).join('');
    }
    tabs.forEach(t => t.addEventListener('click', () => pick(t.getAttribute('data-tech'))));
    pick('python');
  }

  /* ==================== SLIDE 8: YARN DEMO + GANTT + REAL LOG MODAL ==================== */
  function syncYarnSlide() {
    const slide = document.getElementById('slide-yarn');
    if (!slide) return;
    const s1 = slide.querySelector('[data-yarn-step="1"]')?.classList.contains('visible');
    const s2 = slide.querySelector('[data-yarn-step="2"]')?.classList.contains('visible');
    const s3 = slide.querySelector('[data-yarn-step="3"]')?.classList.contains('visible');
    const s4 = slide.querySelector('[data-yarn-step="4"]')?.classList.contains('visible');

    if (Reveal.getCurrentSlide() === slide) typeCommand(slide.querySelector('#cmd-bench'));

    const setBar = (id, w) => {
      const el = slide.querySelector(id);
      if (!el) return;
      if (window.gsap) gsap.to(el, { width: w, duration: 0.6, ease: 'power2.out' });
      else el.style.width = w;
    };

    const st = slide.querySelector('#status-py');
    const mt = slide.querySelector('#meta-py');
    if (st && mt) {
      if (s2) {
        setBar('#bar-py', '100%');
        st.className = 'st-badge st-ok'; st.textContent = 'SUCCEEDED · 86,9 s';
        mt.textContent = 'job_..._0001 (40s) · job_..._0002 (29s)';
      } else if (s1) {
        setBar('#bar-py', '68%');
        st.className = 'st-badge st-run'; st.textContent = 'RUNNING · map 100% reduce 0%';
        mt.textContent = 'application_1797864331505_0001 (Vòng 1/2)';
      } else {
        setBar('#bar-py', '0%');
        st.className = 'st-badge st-wait'; st.textContent = 'WAITING';
        mt.textContent = 'Chờ gửi lệnh benchmark.ps1...';
      }
    }
    setBar('#bar-java', s3 ? '100%' : '0%');
    setBar('#bar-pig', s4 ? '100%' : '0%');

    const lit = (sel, on) => slide.querySelectorAll(sel).forEach(el => el.classList.toggle('lit', !!on));
    lit('.g-py1', s1 || s2);
    lit('.g-py2', s2);
    lit('.g-java', s3);
    lit('.g-pig', s4);
  }

  const LOG_DATA = {
    java: `benchmarks/email-eu-core-bench01/java.log
------------------------------------------------------------------
Vòng 1 · job_1797864331505_0003 (14:51:09 → 14:51:32 · 23 s)
  Launched map tasks = 1  |  Launched reduce tasks = 2
  Map input records  = 1005 | Map output records = 26576
  Reduce shuffle     = 852.499 bytes | Reduce output = 1005
  All map tasks      = 3.443 ms  |  All reduce tasks = 10.869 ms
  CPU time spent     = 6.080 ms  |  GC time = 322 ms
  DANGLING_MASS      = 49243258051972

Vòng 2 · job_1797864331505_0004 (14:51:38 → 14:52:01 · 23 s)
  All map tasks      = 8.569 ms  |  All reduce tasks = 10.150 ms
  DANGLING_MASS      = 40890618050650
→ MapReduceSeconds: 59,0 s   |   ClientSeconds: 75,3 s`,

    python: `benchmarks/email-eu-core-bench01/python.log
------------------------------------------------------------------
Vòng 1 · job_1797864331505_0001 (14:49:30 → 14:50:10 · 40 s)
  Launched map tasks = 2  |  Launched reduce tasks = 2
  Map input records  = 1005 | Map output records = 26576
  Reduce shuffle     = 878.082 bytes | Reduce output = 1005
  All map tasks      = 20.917 ms | All reduce tasks = 17.971 ms
  CPU time spent     = 11.360 ms | GC time = 624 ms
  PageRank Counter   : DanglingMass = 49243258051972

Vòng 2 · job_1797864331505_0002 (14:50:17 → 14:50:46 · 29 s)
  All map tasks      = 15.977 ms | All reduce tasks = 10.783 ms
  PageRank Counter   : DanglingMass = 40890618050650
→ MapReduceSeconds: 86,9 s   |   ClientSeconds: 100,0 s`,

    pig: `benchmarks/email-eu-core-bench01/pig.log
------------------------------------------------------------------
Vòng 1 (14:52:22 → 14:53:21 · 2 job nối tiếp):
  job_0005 | Maps=1 Reduces=1 | Map 5s   Reduce 3s | MULTI_QUERY,COMBINER (dangling,total)
  job_0006 | Maps=2 Reduces=2 | Map 5-7s Reduce 7s | COGROUP (joined,updated)

Vòng 2 (14:53:30 → 14:54:29 · 2 job nối tiếp):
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
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        show(btn.getAttribute('data-open-log') || 'java');
        modal && modal.classList.add('open');
      });
    });
    tabs.forEach(t => t.addEventListener('click', () => show(t.getAttribute('data-log-tab'))));
    close && close.addEventListener('click', () => modal.classList.remove('open'));
    modal && modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
  }

  /* ==================== SLIDES 9 & 10: PUBLICATION 2D BARS ==================== */
  function syncResultsSlide() {
    const slide = document.getElementById('slide-results');
    if (!slide) return;
    if (slide.querySelector('[data-res-step="1"]')?.classList.contains('visible')) {
      typeCommand(slide.querySelector('#cmd-csv'));
    }
    const vis = slide.querySelector('[data-res-chart]')?.classList.contains('visible');
    slide.querySelectorAll('.bar-fill[data-w]').forEach(el => {
      const w = vis ? el.getAttribute('data-w') : '0%';
      if (window.gsap) gsap.to(el, { width: w, duration: 0.78, ease: 'power3.out' });
      else el.style.width = w;
    });
    if (vis) {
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

  /* ==================== DEMO AUTO-PLAY & NOTES DRAWER ==================== */
  function advanceFrag(slide) {
    if (!slide.querySelectorAll('.fragment:not(.visible)').length) return false;
    Reveal.nextFragment();
    return slide.querySelectorAll('.fragment:not(.visible)').length > 0;
  }

  function resetFrags(slide) {
    const i = Reveal.getIndices();
    Reveal.slide(i.h, i.v, -1);
    syncAll();
  }

  function setupDemoControls() {
    document.querySelectorAll('[data-demo-play]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slide = btn.closest('section');
        if (!slide) return;
        if (activePlayBtn === btn) { stopAutoPlay(); return; }
        stopAutoPlay();
        if (!slide.querySelectorAll('.fragment:not(.visible)').length) resetFrags(slide);
        activePlayBtn = btn;
        btn.classList.add('active');
        btn.textContent = 'Dừng demo';
        setTimeout(() => {
          if (activePlayBtn !== btn) return;
          if (!advanceFrag(slide)) { stopAutoPlay(); return; }
          autoPlayTimer = setInterval(() => {
            if (Reveal.getCurrentSlide() !== slide || !advanceFrag(slide)) stopAutoPlay();
          }, 1850);
        }, 200);
      });
    });

    document.querySelectorAll('[data-demo-replay]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        stopAutoPlay();
        const slide = btn.closest('section');
        if (slide) resetFrags(slide);
      });
    });
  }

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

  function syncAll() {
    syncHdfsSlide();
    syncYarnSlide();
    syncResultsSlide();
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
      window.PageRank3D && window.PageRank3D.init();
      setupSimControls();
      setupMapReduceSlide();
      setupDockerSlide();
      setupCodeTabs();
      setupLogModal();
      setupDemoControls();
      setupKeys();
      syncAll();
    });

    Reveal.on('slidechanged', (e) => {
      stopAutoPlay();
      syncAll();
      if (e.currentSlide && e.currentSlide.id === 'slide-mr-flow') {
        setTimeout(fireMrPackets, 280);
      }
    });

    Reveal.on('fragmentshown', syncAll);
    Reveal.on('fragmenthidden', syncAll);
  });
})();
