// TenFold 3D stage: a game-show table with a host, mood lighting and four mystery cases.
// Everything is built from simple shapes (no model files). The game UI stays in HTML on top;
// this only draws the scene behind it. If WebGL or the library isn't available, the game simply
// keeps its 2D look. Exposes window.Stage and fires a 'stage-ready' event once running.
// The 3D library is loaded with a dynamic import, so if it can't be downloaded (offline, blocked,
// very old phone) nothing breaks: the game just stays 2D.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
let THREE;

function start() {
  const AMBER = new THREE.Color(0xffb020), RED = new THREE.Color(0xff3b3b), GREEN = new THREE.Color(0x2ed39a),
    VIOLET = new THREE.Color(0xa86bff), WHITE = new THREE.Color(0xffffff);
  const canvas = document.createElement('canvas');
  canvas.id = 'stage';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  document.body.prepend(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06070c);
  scene.fog = new THREE.Fog(0x06070c, 6, 16);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 40);
  const lookAt = new THREE.Vector3();

  // ---------------------------------------------------------------- Lights
  scene.add(new THREE.HemisphereLight(0x8fa0ff, 0x0a0a0a, 0.55));
  const key = new THREE.DirectionalLight(0xffe2c4, 1.6);
  key.position.set(1.5, 3.5, 4);
  scene.add(key);
  const spot = new THREE.SpotLight(0xffffff, 55, 14, 0.55, 0.65, 1.2);
  spot.position.set(0, 6, 0.4);
  spot.target.position.set(0, 0.8, -0.4);
  scene.add(spot, spot.target);
  const glow = new THREE.PointLight(AMBER, 7, 7, 1.5);
  glow.position.set(0, 1.1, 0);
  scene.add(glow);

  // ---------------------------------------------------------------- Floor and room
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, '#2a2016'); grad.addColorStop(0.45, '#120f10'); grad.addColorStop(1, '#06070c');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.16, 96), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.35 }));
  floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.01;
  scene.add(floorRing);

  // ---------------------------------------------------------------- Table
  const TABLE_Y = 0.8;
  const table = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.05, 0.1, 72), new THREE.MeshStandardMaterial({ color: 0x0d0f17, metalness: 0.75, roughness: 0.28 }));
  top.position.y = TABLE_Y - 0.05;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, TABLE_Y - 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x0a0b10, metalness: 0.6, roughness: 0.4 }));
  stem.position.y = (TABLE_Y - 0.1) / 2;
  const rimMat = new THREE.MeshBasicMaterial({ color: AMBER.clone() });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.03, 0.022, 8, 120), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = TABLE_Y;
  const innerMat = new THREE.MeshBasicMaterial({ color: AMBER.clone(), transparent: true, opacity: 0.22 });
  const inner = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 96), innerMat);
  inner.rotation.x = -Math.PI / 2; inner.position.y = TABLE_Y + 0.002;
  table.add(top, stem, rim, inner);
  scene.add(table);
  // A slowly turning hologram ring above the middle of the table.
  const holoMat = new THREE.MeshBasicMaterial({ color: AMBER.clone(), transparent: true, opacity: 0.55 });
  const holo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.012, 6, 64), holoMat);
  holo.position.set(0, TABLE_Y + 0.55, -0.1);
  scene.add(holo);

  // ---------------------------------------------------------------- Host
  const HOST_Z = -1.55;
  const suit = new THREE.MeshStandardMaterial({ color: 0x1b1f30, roughness: 0.55, metalness: 0.15 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd6a07a, roughness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111218, roughness: 0.5 });
  const host = new THREE.Group();
  host.position.set(0, 0, HOST_Z);
  const chair = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.7, 0.12), new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.4, metalness: 0.5 }));
  chair.position.set(0, 1.25, -0.42);
  const chairEdge = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.03, 0.14), rimMat);
  chairEdge.position.set(0, 2.11, -0.42);
  const body = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.5, 8, 20), suit);
  torso.position.y = 1.2;
  const shirt = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.34), new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.8 }));
  shirt.position.set(0, 1.38, 0.35);
  const tieMat = new THREE.MeshStandardMaterial({ color: AMBER, roughness: 0.4, emissive: AMBER, emissiveIntensity: 0.25 });
  const tieL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), tieMat);
  tieL.rotation.z = Math.PI / 2; tieL.position.set(-0.055, 1.52, 0.37);
  const tieR = tieL.clone(); tieR.rotation.z = -Math.PI / 2; tieR.position.x = 0.055;
  const armGeo = new THREE.CapsuleGeometry(0.09, 0.42, 6, 12);
  const armL = new THREE.Mesh(armGeo, suit); armL.position.set(-0.4, 1.12, 0.22); armL.rotation.set(-0.9, 0, 0.25);
  const armR = new THREE.Mesh(armGeo, suit); armR.position.set(0.4, 1.12, 0.22); armR.rotation.set(-0.9, 0, -0.25);
  const handGeo = new THREE.SphereGeometry(0.075, 16, 12);
  const handL = new THREE.Mesh(handGeo, skin); handL.position.set(-0.38, TABLE_Y + 0.05, 0.5);
  const handR = new THREE.Mesh(handGeo, skin); handR.position.set(0.38, TABLE_Y + 0.05, 0.5);
  body.add(torso, shirt, tieL, tieR, armL, armR);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 12), skin);
  neck.position.y = 1.62;
  const head = new THREE.Group();
  head.position.y = 1.86;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 24), skin);
  skull.scale.set(1, 1.1, 1);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.275, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), dark);
  hair.position.y = 0.04; hair.rotation.x = -0.25;
  const eyeGeo = new THREE.SphereGeometry(0.033, 12, 10);
  const eyeL = new THREE.Mesh(eyeGeo, dark); eyeL.position.set(-0.09, 0.04, 0.23);
  const eyeR = new THREE.Mesh(eyeGeo, dark); eyeR.position.set(0.09, 0.04, 0.23);
  const shineGeo = new THREE.SphereGeometry(0.01, 6, 6), shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shineL = new THREE.Mesh(shineGeo, shineMat); shineL.position.set(0.012, 0.014, 0.028); eyeL.add(shineL);
  const shineR = shineL.clone(); eyeR.add(shineR);
  const browGeo = new THREE.BoxGeometry(0.085, 0.016, 0.02);
  const browL = new THREE.Mesh(browGeo, dark); browL.position.set(-0.09, 0.12, 0.225); browL.rotation.z = 0.08;
  const browR = new THREE.Mesh(browGeo, dark); browR.position.set(0.09, 0.12, 0.225); browR.rotation.z = -0.08;
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), new THREE.MeshStandardMaterial({ color: 0x5a1f22, roughness: 0.6 }));
  mouth.position.set(0, -0.11, 0.235);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), skin);
  nose.position.set(0, -0.02, 0.26);
  const earGeo = new THREE.SphereGeometry(0.05, 10, 8);
  const earL = new THREE.Mesh(earGeo, skin); earL.position.set(-0.26, 0, 0); earL.scale.set(0.5, 1, 0.8);
  const earR = earL.clone(); earR.position.x = 0.26;
  head.add(skull, hair, eyeL, eyeR, browL, browR, mouth, nose, earL, earR);
  host.add(chair, chairEdge, body, neck, head, handL, handR);
  scene.add(host);

  // ---------------------------------------------------------------- Dust in the spotlight
  const DUST = 260;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 7;
    dustPos[i * 3 + 1] = Math.random() * 4.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 0.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const dustMat = new THREE.PointsMaterial({ size: 0.05, map: dotTex, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0 });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // ---------------------------------------------------------------- Survival lives (three lights by the player)
  const lifeMat = () => new THREE.MeshBasicMaterial({ color: RED.clone() });
  const lifeLights = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), lifeMat());
    m.position.set(-0.22 + i * 0.22, TABLE_Y + 0.07, -0.75);
    m.visible = false;
    scene.add(m);
    return m;
  });

  // ---------------------------------------------------------------- Four mystery cases
  function labelTexture(text, bg, fg) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 160);
    g.fillStyle = fg; g.font = '800 92px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 86);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const metal = new THREE.MeshStandardMaterial({ color: 0xc8ccd8, metalness: 0.92, roughness: 0.22 });
  const cases = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.12), metal);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), dark);
    handle.position.y = 0.15;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ map: labelTexture(String(i + 1), '#1a1408', '#ffb020') }));
    plate.position.set(0, 0, 0.0605);
    // The front lid swings down from its bottom edge to show the label inside.
    const lidPivot = new THREE.Group(); lidPivot.position.set(0, -0.14, 0.061);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.012), metal); lid.position.y = 0.14;
    const lidPlate = plate.clone(); lidPlate.position.set(0, 0.14, 0.007);
    lidPivot.add(lid, lidPlate);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    inside.position.set(0, 0, 0.0602);
    g.add(shell, handle, inside, lidPivot);
    const x = -0.66 + i * 0.44;
    g.userData = { lidPivot, inside, home: new THREE.Vector3(x, 1.3, -0.6), index: i };
    g.position.copy(g.userData.home); g.position.y -= 0.6;
    g.visible = false;
    shell.userData.caseIndex = i; lid.userData.caseIndex = i; lidPlate.userData.caseIndex = i; plate.userData.caseIndex = i;
    scene.add(g);
    return g;
  });

  // ---------------------------------------------------------------- Tiny tween helper
  const tweens = [];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function tween(dur, step, delay = 0) {
    return new Promise((resolve) => tweens.push({ t0: performance.now() + delay, dur, step, resolve }));
  }

  // ---------------------------------------------------------------- State driven by the game
  const target = { color: AMBER.clone(), glow: 7, intensity: 0 };
  let flashUntil = 0, flashColor = null, talkUntil = 0, nodUntil = 0, shakeUntil = 0, blinkAt = 0, pickHandler = null, casesShown = false;
  const cur = { color: AMBER.clone() };

  function layout() {
    const w = window.innerWidth, h = window.innerHeight, aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    // Framed so the host fills the top third (hair at ~12% of the height, hands at ~35%) and the
    // game UI below never covers him. Vertical framing doesn't depend on the screen's width.
    camera.fov = 62;
    camera.position.set(0, 1.9, 4.0);
    lookAt.set(0, -0.1, -1.0);
    camera.lookAt(lookAt);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', layout);
  layout();

  // ---------------------------------------------------------------- Picking a case with a tap on the scene
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  document.addEventListener('pointerdown', (e) => {
    if (!casesShown || !pickHandler) return;
    if (e.target.closest && e.target.closest('button, a, input, label, .sheet, .opt, .case')) return;
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cases, true).find((h) => h.object.userData.caseIndex != null);
    if (hit) pickHandler(hit.object.userData.caseIndex);
  }, { passive: true });

  // ---------------------------------------------------------------- Render loop (pauses when hidden)
  let last = performance.now(), running = true, frames = 0, slowSum = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    // Keep it smooth on slower phones: drop the resolution a step if frames are slow.
    frames++; slowSum += now - last;
    if (frames === 60) {
      if (slowSum / 60 > 26 && pixelRatio > 0.7) { pixelRatio = Math.max(0.7, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); layout(); }
      frames = 0; slowSum = 0;
    }
    last = now;
    const t = now / 1000;

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      if (now < tw.t0) continue;
      const p = Math.min(1, (now - tw.t0) / tw.dur);
      tw.step(ease(p));
      if (p >= 1) { tweens.splice(i, 1); tw.resolve(); }
    }

    // Mood colour, with a short flash for right and wrong answers.
    const want = now < flashUntil ? flashColor : target.color;
    cur.color.lerp(want, 1 - Math.pow(0.001, dt));
    rimMat.color.copy(cur.color); innerMat.color.copy(cur.color); holoMat.color.copy(cur.color);
    tieMat.color.copy(cur.color); tieMat.emissive.copy(cur.color); floorRing.material.color.copy(cur.color);
    glow.color.copy(cur.color);
    glow.intensity += ((now < flashUntil ? 14 : target.glow) - glow.intensity) * (1 - Math.pow(0.01, dt));

    holo.rotation.x = Math.PI / 2 + Math.sin(t * 0.6) * 0.25;
    holo.rotation.z = t * 0.5;
    holo.position.y = TABLE_Y + 0.55 + Math.sin(t * 1.3) * 0.03;

    // Host: breathing, looking around, blinking, talking, nodding and head-shaking.
    body.scale.y = 1 + Math.sin(t * 1.6) * 0.012;
    head.rotation.y = Math.sin(t * 0.35) * 0.12 + (now < shakeUntil ? Math.sin(t * 22) * 0.22 : 0);
    head.rotation.x = Math.sin(t * 0.5) * 0.04 + (now < nodUntil ? Math.abs(Math.sin(t * 9)) * 0.16 : 0);
    head.rotation.z = Math.sin(t * 0.27) * 0.03;
    if (now > blinkAt) blinkAt = now + 2500 + Math.random() * 3500;
    const blink = now > blinkAt - 120 ? 0.1 : 1;
    eyeL.scale.y = eyeR.scale.y = blink;
    const talking = now < talkUntil;
    mouth.scale.y = talking ? 1 + Math.abs(Math.sin(t * 17)) * 3.5 : 1;
    mouth.scale.x = talking ? 0.85 + Math.abs(Math.sin(t * 7)) * 0.2 : 1;
    browL.position.y = browR.position.y = 0.12 + (talking ? Math.abs(Math.sin(t * 5)) * 0.012 : 0);
    handR.position.y = TABLE_Y + 0.05 + (talking ? Math.abs(Math.sin(t * 3)) * 0.05 : 0);

    // Dust drifts up through the light.
    const pos = dustGeo.attributes.position;
    for (let i = 0; i < DUST; i++) {
      let y = pos.array[i * 3 + 1] + dt * 0.08;
      if (y > 4.5) y = 0;
      pos.array[i * 3 + 1] = y;
    }
    pos.needsUpdate = true;

    // A gentle camera sway so the room feels alive.
    camera.position.x = Math.sin(t * 0.2) * 0.06;
    camera.lookAt(lookAt);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);

  // ---------------------------------------------------------------- What the game can ask for
  const Stage = {
    ok: true,
    // 'lobby' | 'question' | 'final' | 'survival' | 'done'. level 0..1 makes Survival redder.
    mood(name, level = 0) {
      if (name === 'final') { target.color.copy(VIOLET); target.glow = 10; }
      else if (name === 'survival') { target.color.copy(AMBER).lerp(RED, Math.min(1, level)); target.glow = 7 + level * 5; }
      else if (name === 'question') { target.color.copy(AMBER).lerp(WHITE, 0.08); target.glow = 8; }
      else { target.color.copy(AMBER); target.glow = 6.5; }
    },
    react(kind) {
      flashColor = kind === 'right' ? GREEN : RED;
      flashUntil = performance.now() + 650;
      if (kind === 'right') nodUntil = performance.now() + 700; else shakeUntil = performance.now() + 600;
    },
    talk(ms) { talkUntil = performance.now() + ms; },
    lives(n) {
      lifeLights.forEach((m, i) => {
        m.visible = n != null;
        m.material.color.copy(n != null && i < n ? RED : new THREE.Color(0x222228));
      });
    },
    onPick(fn) { pickHandler = fn; },
    showCases() {
      if (casesShown) return;
      casesShown = true;
      cases.forEach((c, i) => {
        c.visible = true;
        c.userData.lidPivot.rotation.x = 0;
        c.userData.inside.material.map = null; c.userData.inside.material.needsUpdate = true;
        const from = c.userData.home.y - 0.6, home = c.userData.home;
        c.position.set(home.x, from, home.z);
        tween(600, (p) => { c.position.y = from + (home.y - from) * p; c.rotation.y = (1 - p) * Math.PI; }, i * 120);
      });
    },
    // Open the picked case, then the other three. fracs: the four hidden amounts (0.25..1).
    async openCase(index, fracs) {
      const open = (c, frac, picked) => {
        const m = c.userData.inside.material;
        m.map = labelTexture(`${Math.round(frac * 100)}%`, picked ? '#ffb020' : '#22252f', picked ? '#1d1400' : '#c8ccd8');
        m.needsUpdate = true;
        return tween(700, (p) => { c.userData.lidPivot.rotation.x = -1.9 * p; });
      };
      const chosen = cases[index], home = chosen.userData.home.clone();
      await tween(450, (p) => { chosen.position.z = home.z + 0.35 * p; chosen.position.y = home.y + 0.08 * Math.sin(p * Math.PI); });
      await open(chosen, fracs[index], true);
      nodUntil = performance.now() + 500;
      await new Promise((r) => setTimeout(r, 500));
      await Promise.all(cases.map((c, i) => (i === index ? null : open(c, fracs[i], false))));
    },
    hideCases() {
      if (!casesShown) return;
      casesShown = false;
      cases.forEach((c, i) => {
        const y0 = c.position.y;
        tween(450, (p) => { c.position.y = y0 - 0.7 * p; }, i * 60).then(() => { if (!casesShown) { c.visible = false; c.position.copy(c.userData.home); c.position.y -= 0.6; } });
      });
    },
  };
  window.Stage = Stage;
  window.dispatchEvent(new Event('stage-ready'));
}

import(THREE_URL)
  .then((mod) => { THREE = mod; start(); })
  .catch((e) => {
    // No WebGL or no library: the game carries on with its 2D look.
    document.getElementById('stage')?.remove();
    if (window.console) console.warn('3D stage unavailable:', e && e.message);
  });
