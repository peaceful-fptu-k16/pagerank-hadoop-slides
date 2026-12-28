/* Single Purposeful 3D Centerpiece: PageRank Dynamics & Dangling Redistribution (Slide 3 only) */
window.PageRank3D = (function () {
  let sim = null;

  function hasWebGL() {
    if (typeof window.THREE === 'undefined') return false;
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (_) {
      return false;
    }
  }

  function makeSprite(text, bg, border) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 156;
    const ctx = canvas.getContext('2d');
    const pad = 16, r = 28;
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(canvas.width - pad - r, pad);
    ctx.quadraticCurveTo(canvas.width - pad, pad, canvas.width - pad, pad + r);
    ctx.lineTo(canvas.width - pad, canvas.height - pad - r);
    ctx.quadraticCurveTo(canvas.width - pad, canvas.height - pad, canvas.width - pad - r, canvas.height - pad);
    ctx.lineTo(pad + r, canvas.height - pad);
    ctx.quadraticCurveTo(pad, canvas.height - pad, pad, canvas.height - pad - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(1.28, 0.40, 1);
    sp.renderOrder = 10;
    return sp;
  }

  function init() {
    const container = document.getElementById('scene-pr-sim');
    if (!container || !hasWebGL()) return;

    const w = Math.max(container.clientWidth || 520, 280);
    const h = Math.max(container.clientHeight || 420, 240);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 1.9, 10.6);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dl = new THREE.DirectionalLight(0xffffff, 0.95);
    dl.position.set(6, 10, 8);
    scene.add(dl);
    const pl = new THREE.PointLight(0x38bdf8, 0.5, 30);
    pl.position.set(-7, -2, 5);
    scene.add(pl);

    const root = new THREE.Group();
    scene.add(root);

    const nodes = [
      { id: 'Hub A',   pos: new THREE.Vector3(0, 0.55, 0),       rank: 1 / 6, color: 0x2563eb, out: [1, 2] },
      { id: 'B',       pos: new THREE.Vector3(-2.4, 1.1, 0.7),   rank: 1 / 6, color: 0x38bdf8, out: [0, 3] },
      { id: 'C',       pos: new THREE.Vector3(2.35, 1.15, -0.5), rank: 1 / 6, color: 0x38bdf8, out: [0, 4] },
      { id: 'D',       pos: new THREE.Vector3(-1.8, -1.0, -1.1), rank: 1 / 6, color: 0x14b8a6, out: [0, 5] },
      { id: 'E',       pos: new THREE.Vector3(1.95, -0.95, 1.2), rank: 1 / 6, color: 0x14b8a6, out: [0, 5] },
      { id: 'Dead node', pos: new THREE.Vector3(0, -1.65, 1.9),    rank: 1 / 6, color: 0xf59e0b, out: [], dangling: true }
    ];

    const spheres = [];
    const edges = [];

    nodes.forEach((n) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 24, 24),
        new THREE.MeshStandardMaterial({
          color: n.color, emissive: n.color, emissiveIntensity: n.dangling ? 0.45 : 0.22, roughness: 0.25
        })
      );
      m.position.copy(n.pos);
      root.add(m);
      spheres.push(m);

      const sp = makeSprite(
        n.id,
        n.dangling ? 'rgba(146, 64, 14, 0.94)' : 'rgba(15, 23, 42, 0.88)',
        n.dangling ? '#fbbf24' : '#38bdf8'
      );
      if (n.dangling) sp.scale.set(1.62, 0.44, 1);
      sp.position.set(n.pos.x, n.pos.y + 0.58, n.pos.z);
      root.add(sp);

      n.out.forEach((t) => {
        const g = new THREE.BufferGeometry().setFromPoints([n.pos, nodes[t].pos]);
        root.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.65 })));
        edges.push({ from: n.pos, to: nodes[t].pos });
      });
    });

    const pGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const particles = edges.map((e, i) => {
      const mesh = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
      root.add(mesh);
      return { mesh, from: e.from, to: e.to, prog: (i * 0.19) % 1, speed: 0.42 + (i % 3) * 0.07 };
    });

    const dGeo = new THREE.SphereGeometry(0.105, 12, 12);
    const dangOrbs = [];
    for (let i = 0; i < 5; i++) {
      const mesh = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 }));
      root.add(mesh);
      dangOrbs.push({ mesh, to: nodes[i].pos, prog: 1, active: false });
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.26, 0.36, 36),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    ring.position.copy(nodes[5].pos);
    ring.rotation.x = Math.PI / 2;
    root.add(ring);
    let ringProg = 1;

    const st = {
      container, rotX: 0.14, rotY: -0.32, auto: true, active: false, raf: null, clock: new THREE.Clock()
    };

    // Drag to orbit
    let dragging = false, lx = 0, ly = 0;
    renderer.domElement.addEventListener('pointerdown', (e) => {
      dragging = true; lx = e.clientX; ly = e.clientY; st.auto = false;
      renderer.domElement.setPointerCapture && renderer.domElement.setPointerCapture(e.pointerId);
    });
    renderer.domElement.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      st.rotY += (e.clientX - lx) * 0.0085;
      st.rotX = Math.max(-0.8, Math.min(0.8, st.rotX + (e.clientY - ly) * 0.0065));
      lx = e.clientX; ly = e.clientY;
    });
    const endDrag = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerup', endDrag);
    renderer.domElement.addEventListener('pointercancel', endDrag);

    function applyScales() {
      nodes.forEach((n, i) => {
        const sc = 0.72 + n.rank * 3.1;
        if (window.gsap) gsap.to(spheres[i].scale, { x: sc, y: sc, z: sc, duration: 0.6, ease: 'back.out(1.5)' });
        else spheres[i].scale.setScalar(sc);
      });
    }

    sim = {
      resize() {
        const nw = container.clientWidth, nh = container.clientHeight;
        if (nw > 40 && nh > 40) {
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh, false);
        }
      },
      start() {
        if (st.active) return;
        st.active = true;
        sim.resize();
        st.clock.getDelta();
        function loop() {
          if (!st.active) return;
          const dt = Math.min(st.clock.getDelta(), 0.05);
          if (st.auto) st.rotY += 0.0038;
          root.rotation.x += (st.rotX - root.rotation.x) * 0.12;
          root.rotation.y += (st.rotY - root.rotation.y) * 0.12;
          particles.forEach((p) => {
            p.prog = (p.prog + dt * p.speed) % 1;
            p.mesh.position.lerpVectors(p.from, p.to, p.prog);
          });
          if (ringProg < 1) {
            ringProg = Math.min(1, ringProg + dt * 1.15);
            ring.scale.setScalar(1 + ringProg * 7.2);
            ring.material.opacity = (1 - ringProg) * 0.8;
          }
          dangOrbs.forEach((o) => {
            if (!o.active) return;
            o.prog += dt * 0.9;
            if (o.prog >= 1) { o.active = false; o.mesh.material.opacity = 0; }
            else {
              o.mesh.position.lerpVectors(nodes[5].pos, o.to, o.prog);
              o.mesh.position.y += Math.sin(o.prog * Math.PI) * 0.8;
              o.mesh.material.opacity = 1 - o.prog * 0.35;
            }
          });
          renderer.render(scene, camera);
          st.raf = requestAnimationFrame(loop);
        }
        loop();
      },
      stop() {
        st.active = false;
        if (st.raf) { cancelAnimationFrame(st.raf); st.raf = null; }
      },
      danglingWave() {
        ringProg = 0;
        dangOrbs.forEach((o) => { o.prog = 0; o.active = true; o.mesh.material.opacity = 1; });
      },
      step() {
        const d = 0.85, N = nodes.length, dm = nodes[5].rank;
        const next = new Array(N).fill((1 - d + d * dm) / N);
        nodes.forEach((n) => {
          if (n.out.length) n.out.forEach((t) => { next[t] += d * n.rank / n.out.length; });
        });
        nodes.forEach((n, i) => { n.rank = next[i]; });
        applyScales();
        sim.danglingWave();
      },
      reset() {
        nodes.forEach((n) => { n.rank = 1 / nodes.length; });
        applyScales();
      },
      syncForSlide(slideEl) {
        if (slideEl && slideEl.contains(container)) sim.start();
        else sim.stop();
      }
    };
  }

  return {
    init,
    get() { return sim; },
    syncForSlide(slideEl) { sim && sim.syncForSlide(slideEl); }
  };
})();
