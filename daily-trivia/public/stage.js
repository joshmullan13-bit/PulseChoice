// TenFold 3D stage: a game-show table with a host, mood lighting and four mystery cases.
// Everything is built from simple shapes (no model files). The game UI stays in HTML on top;
// this only draws the scene behind it. Exposes window.Stage and fires a 'stage-ready' event once running.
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

  // ---------------------------------------------------------------- Lights
  scene.add(new THREE.HemisphereLight(0x8fa0ff, 0x0a0a0a, 0.55));
  const key = new THREE.DirectionalLight(0xffe2c4, 1.6);
  key.position.set(1.5, 3.5, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9fb4ff, 0.45);
  fill.position.set(-3, 2, 2);
  scene.add(fill);
  const spot = new THREE.SpotLight(0xffffff, 55, 14, 0.55, 0.65, 1.2);
  spot.position.set(0, 6, 0.4);
  spot.target.position.set(0, 0.8, -0.4);
  scene.add(spot, spot.target);
  const glow = new THREE.PointLight(AMBER, 7, 7, 1.5);
  glow.position.set(0, 1.1, 0);
  scene.add(glow);
  // Two coloured spotlights that sweep the back of the room.
  const sweepL = new THREE.SpotLight(0xa86bff, 30, 16, 0.22, 0.6, 1.2), sweepR = new THREE.SpotLight(0x4d7cff, 30, 16, 0.22, 0.6, 1.2);
  sweepL.position.set(-4, 5, 2); sweepR.position.set(4, 5, 2);
  scene.add(sweepL, sweepL.target, sweepR, sweepR.target);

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
  // A ring of light panels behind the host, like a TV studio set.
  const panelMat = new THREE.MeshBasicMaterial({ color: AMBER.clone(), transparent: true, opacity: 0.16 });
  for (let i = 0; i < 9; i++) {
    const a = -0.9 + (i / 8) * 1.8;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.2), panelMat);
    p.position.set(Math.sin(a) * 6.5, 2.2, -Math.cos(a) * 6.5 - 0.5);
    p.lookAt(0, 2.2, 0);
    scene.add(p);
  }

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
  const holoMat = new THREE.MeshBasicMaterial({ color: AMBER.clone(), transparent: true, opacity: 0.55 });
  const holo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.012, 6, 64), holoMat);
  holo.position.set(0, TABLE_Y + 0.55, -0.1);
  scene.add(holo);

  // ---------------------------------------------------------------- Host
  // A jointed figure: shoulders and elbows bend, so he can rest his hands on the table, wave,
  // point, pump a fist, wince and clap. His jaw follows the loudness of his recorded voice.
  const HOST_Z = -1.55;
  const suit = new THREE.MeshStandardMaterial({ color: 0x1c2238, roughness: 0.5, metalness: 0.1 });
  const lapelMat = new THREE.MeshStandardMaterial({ color: 0x10131f, roughness: 0.35, metalness: 0.2 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe3ad8c, roughness: 0.55, emissive: 0x401408, emissiveIntensity: 0.16 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x7a3418, roughness: 0.8 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xb4645a, roughness: 0.45 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x3a0d10, roughness: 0.9 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3c8a62, roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.3 });
  const tieMat = new THREE.MeshStandardMaterial({ color: AMBER, roughness: 0.4, emissive: AMBER, emissiveIntensity: 0.25 });
  const host = new THREE.Group();
  host.position.set(0, 0, HOST_Z);
  const chair = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.7, 0.12), new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.4, metalness: 0.5 }));
  chair.position.set(0, 1.25, -0.42);
  const chairEdge = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.03, 0.14), rimMat);
  chairEdge.position.set(0, 2.11, -0.42);
  host.add(chair, chairEdge);

  const body = new THREE.Group(); // leans and sways; everything above the table hangs off it
  body.position.y = 0.95;
  host.add(body);
  const prof = [[0, 0], [0.3, 0], [0.32, 0.14], [0.34, 0.32], [0.4, 0.5], [0.42, 0.57], [0.34, 0.64], [0.14, 0.68], [0, 0.68]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), suit);
  torso.scale.z = 0.62;
  const chest = new THREE.Group(); // breathes
  chest.add(torso);
  body.add(chest);
  const tri = (pts, mat, z) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); m.position.z = z; return m;
  };
  const front = new THREE.Group(); front.position.set(0, 0, 0.005); front.rotation.x = -0.12;
  front.add(tri([[-0.1, 0.66], [0.1, 0.66], [0, 0.3]], shirtMat, 0.215));
  front.add(tri([[-0.1, 0.66], [-0.2, 0.62], [-0.02, 0.26]], lapelMat, 0.222));
  front.add(tri([[0.1, 0.66], [0.2, 0.62], [0.02, 0.26]], lapelMat, 0.222));
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.012), tieMat); tie.position.set(0, 0.48, 0.23);
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), tieMat); knot.position.set(0, 0.63, 0.225);
  front.add(tie, knot);
  chest.add(front);
  const shoulderGeo = new THREE.SphereGeometry(0.13, 20, 14);
  [-1, 1].forEach((sd) => { const s = new THREE.Mesh(shoulderGeo, suit); s.position.set(sd * 0.36, 0.58, 0); s.scale.set(1, 0.85, 0.85); chest.add(s); });

  function makeArm(sd) {
    const shoulder = new THREE.Group(); shoulder.position.set(sd * 0.38, 0.56, 0.02);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 12), suit); upper.position.y = -0.19;
    const elbow = new THREE.Group(); elbow.position.y = -0.37;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 6, 12), suit); fore.position.y = -0.16;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 14), shirtMat); cuff.position.y = -0.33;
    const hand = new THREE.Group(); hand.position.y = -0.4;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), skin); palm.scale.set(0.85, 1.1, 0.55);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.045, 4, 8), skin); thumb.position.set(-sd * 0.05, 0.01, 0.03); thumb.rotation.z = sd * 0.6;
    hand.add(palm, thumb);
    elbow.add(fore, cuff, hand);
    shoulder.add(upper, elbow);
    chest.add(shoulder);
    return { shoulder, elbow, hand, sd };
  }
  const arms = { L: makeArm(-1), R: makeArm(1) };

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.16, 14), skin);
  neck.position.y = 0.74;
  body.add(neck);
  const head = new THREE.Group(); head.position.y = 0.95;
  body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 32, 24), skin); skull.scale.set(0.95, 1.08, 1);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.04, 0.02);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), skin);
  chin.scale.set(0.95, 0.85, 1); chin.position.y = -0.02;
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.178, 24, 16, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), hairMat);
  beard.scale.set(0.97, 0.9, 1.02); beard.position.y = -0.02;
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.055, 4, 8), lipMat);
  lowerLip.rotation.z = Math.PI / 2; lowerLip.position.set(0, -0.062, 0.168);
  jaw.add(chin, beard, lowerLip);
  const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 10), mouthMat);
  mouthIn.scale.set(1.25, 0.3, 0.4); mouthIn.position.set(0, -0.085, 0.165);
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.06, 4, 8), lipMat);
  upperLip.rotation.z = Math.PI / 2; upperLip.position.set(0, -0.07, 0.178);
  const tache = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.08, 4, 8), hairMat);
  tache.rotation.z = Math.PI / 2; tache.position.set(0, -0.052, 0.18);
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.218, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
  hairTop.scale.set(0.97, 1.12, 1.03); hairTop.position.y = 0.012; hairTop.rotation.x = -0.18;
  const quiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 6, 12), hairMat);
  quiff.rotation.set(0.5, 0, Math.PI / 2); quiff.position.set(0.01, 0.2, 0.1); quiff.scale.set(1, 1, 0.8);
  const sideburnGeo = new THREE.BoxGeometry(0.03, 0.12, 0.06);
  const sbL = new THREE.Mesh(sideburnGeo, hairMat); sbL.position.set(-0.195, 0.0, 0.03);
  const sbR = sbL.clone(); sbR.position.x = 0.195;
  const earGeo = new THREE.SphereGeometry(0.05, 12, 10);
  const earL = new THREE.Mesh(earGeo, skin); earL.position.set(-0.205, 0.01, -0.01); earL.scale.set(0.45, 1, 0.75);
  const earR = earL.clone(); earR.position.x = 0.205;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), skin); nose.scale.set(0.75, 1, 1.15); nose.position.set(0, -0.015, 0.2);
  const cheekGeo = new THREE.SphereGeometry(0.05, 12, 10);
  const cheekL = new THREE.Mesh(cheekGeo, skin); cheekL.position.set(-0.09, -0.035, 0.15);
  const cheekR = cheekL.clone(); cheekR.position.x = 0.09;
  function makeEye(sd) {
    const g = new THREE.Group(); g.position.set(sd * 0.072, 0.035, 0.168);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), white);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), irisMat); iris.position.z = 0.02; iris.scale.z = 0.5;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), dark); pupil.position.z = 0.028;
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); shine.position.set(0.006, 0.006, 0.031);
    const look = new THREE.Group(); look.add(iris, pupil, shine);
    g.add(ball, look);
    head.add(g);
    return { g, look };
  }
  const eyes = [makeEye(-1), makeEye(1)];
  const browGeo = new THREE.CapsuleGeometry(0.011, 0.055, 4, 8);
  const browL = new THREE.Mesh(browGeo, hairMat); browL.rotation.z = Math.PI / 2 + 0.08; browL.position.set(-0.075, 0.095, 0.19);
  const browR = new THREE.Mesh(browGeo, hairMat); browR.rotation.z = Math.PI / 2 - 0.08; browR.position.set(0.075, 0.095, 0.19);
  // Santa hat for December.
  const hat = new THREE.Group();
  const hatRed = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.7 }), fur = new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 1 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 24), hatRed); cone.position.y = 0.17; cone.rotation.z = -0.35; cone.position.x = 0.05;
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 10, 32), fur); brim.rotation.x = Math.PI / 2;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), fur); pom.position.set(0.16, 0.3, 0);
  hat.add(cone, brim, pom); hat.position.set(0, 0.17, -0.01); hat.rotation.x = -0.15; hat.visible = false;
  head.add(skull, jaw, mouthIn, upperLip, tache, hairTop, quiff, sbL, sbR, earL, earR, nose, cheekL, cheekR, browL, browR, hat);
  scene.add(host);

  // Arm poses: shoulder forward (sx, negative = forward), out to the side (sz) and elbow bend (ex).
  const POSES = {
    rest: { L: [-0.5, 0.0, -1.05], R: [-0.5, 0.0, -1.05], lean: 0.04 },
    talk: { L: [-0.5, 0.0, -1.05], R: [-0.45, 0.35, -1.55], lean: 0.03 },
    wave: { L: [-0.5, 0.0, -1.05], R: [-0.2, 1.25, -1.9], lean: 0 },
    pump: { L: [-0.5, 0.0, -1.05], R: [-0.55, 0.45, -2.55], lean: -0.06 },
    wince: { L: [-0.9, 0.15, -2.2], R: [-0.9, 0.15, -2.2], lean: 0.05 },
    point: { L: [-0.5, 0.0, -1.05], R: [-1.3, 0.3, -0.25], lean: 0.1 },
    clap: { L: [-0.85, 0.42, -0.9], R: [-0.85, 0.42, -0.9], lean: 0.02 },
    shrug: { L: [-0.25, 0.55, -1.7], R: [-0.25, 0.55, -1.7], lean: -0.02 },
    steeple: { L: [-0.5, 0.18, -1.55], R: [-0.5, 0.18, -1.55], lean: 0.12 },
  };
  const poseNow = { L: [...POSES.rest.L], R: [...POSES.rest.R], lean: 0 };
  let gestureName = 'rest', gestureUntil = 0, baseGesture = 'rest';

  // ---------------------------------------------------------------- Dust (snow in December)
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
  let snowing = false;

  // ---------------------------------------------------------------- Survival lives (three lights by the player)
  const lifeLights = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: RED.clone() }));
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
  const target = { color: AMBER.clone(), glow: 7 };
  let flashUntil = 0, flashColor = null, talkUntil = 0, nodUntil = 0, shakeUntil = 0, blinkAt = 0, pickHandler = null, casesShown = false;
  let smileUntil = 0, frownUntil = 0, glanceAt = 0, glance = { x: 0, y: 0, until: 0 }, voiceLevel = null, jawOpen = 0, moodName = 'lobby';
  const cur = { color: AMBER.clone() };

  // Camera: phones see the host in the top third; wide screens see him large on the left, with the game on the right.
  const camBase = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWant = new THREE.Vector3(), lookWant = new THREE.Vector3();
  let wide = false;
  function layout() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = w >= 1000 && w / h >= 1.25;
    if (wide) {
      camera.fov = 34;
      camBase.pos.set(0, 1.95, 3.6); camBase.look.set(0, 1.28, -1.4);
      camera.setViewOffset(w, h, w * 0.2, 0, w, h);
    } else {
      camera.fov = 62;
      camBase.pos.set(0, 1.9, 4.0); camBase.look.set(0, -0.1, -1.0);
      camera.clearViewOffset();
    }
    // The sweeping coloured lights only on big screens: phones keep fewer lights so they stay smooth.
    sweepL.visible = sweepR.visible = wide;
    camPos.copy(camBase.pos); camLook.copy(camBase.look);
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
  const damp = (k, dt) => 1 - Math.pow(k, dt);
  function applyArm(arm, p, t, extra) {
    arm.shoulder.rotation.x = p[0] + (extra ? extra[0] : 0);
    arm.shoulder.rotation.z = arm.sd * (p[1] + (extra ? extra[1] : 0));
    arm.elbow.rotation.x = p[2] + (extra ? extra[2] : 0);
  }
  let last = performance.now(), running = true, frames = 0, slowSum = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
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
    cur.color.lerp(want, damp(0.001, dt));
    rimMat.color.copy(cur.color); innerMat.color.copy(cur.color); holoMat.color.copy(cur.color); panelMat.color.copy(cur.color);
    tieMat.color.copy(cur.color); tieMat.emissive.copy(cur.color); floorRing.material.color.copy(cur.color);
    glow.color.copy(cur.color);
    glow.intensity += ((now < flashUntil ? 14 : target.glow) - glow.intensity) * damp(0.01, dt);
    sweepL.target.position.set(Math.sin(t * 0.4) * 3, 0, -4); sweepR.target.position.set(Math.cos(t * 0.33) * 3, 0, -4);

    holo.rotation.x = Math.PI / 2 + Math.sin(t * 0.6) * 0.25;
    holo.rotation.z = t * 0.5;
    holo.position.y = TABLE_Y + 0.55 + Math.sin(t * 1.3) * 0.03;

    // ---- Host
    const talking = now < talkUntil;
    if (now > gestureUntil) gestureName = talking && baseGesture === 'rest' ? 'talk' : baseGesture;
    const pose = POSES[gestureName] || POSES.rest;
    const k = damp(0.0005, dt);
    for (const s of ['L', 'R']) for (let j = 0; j < 3; j++) poseNow[s][j] += (pose[s][j] - poseNow[s][j]) * k;
    poseNow.lean += (pose.lean - poseNow.lean) * k;
    // Little movements on top of the pose, so he never freezes.
    const wav = gestureName === 'wave' ? [0, Math.sin(t * 9) * 0.25, 0] : null;
    const tlk = gestureName === 'talk' ? [Math.sin(t * 2.3) * 0.12, Math.sin(t * 1.7) * 0.08, Math.sin(t * 3.1) * 0.18] : null;
    const clp = gestureName === 'clap' ? [0, -Math.abs(Math.sin(t * 9)) * 0.2, 0] : null;
    const pmp = gestureName === 'pump' ? [Math.sin(t * 12) * 0.12, 0, Math.sin(t * 12) * 0.15] : null;
    applyArm(arms.L, poseNow.L, t, clp);
    applyArm(arms.R, poseNow.R, t, wav || tlk || clp || pmp);
    body.rotation.x = poseNow.lean + Math.sin(t * 0.7) * 0.01;
    body.rotation.z = Math.sin(t * 0.4) * 0.018;
    body.rotation.y = Math.sin(t * 0.23) * 0.04;
    chest.scale.set(1 + Math.sin(t * 1.6) * 0.008, 1 + Math.sin(t * 1.6) * 0.012, 1);
    chest.position.y = gestureName === 'shrug' || gestureName === 'wince' ? Math.min(0.04, chest.position.y + dt * 0.3) : Math.max(0, chest.position.y - dt * 0.3);

    // Head: follows the conversation, glances around now and then, nods and shakes.
    if (now > glanceAt) { glanceAt = now + 3000 + Math.random() * 5000; glance = { x: (Math.random() - 0.5) * 0.12, y: (Math.random() - 0.5) * 0.5, until: now + 700 + Math.random() * 800 }; }
    const gl = now < glance.until && !talking ? glance : { x: 0, y: 0 };
    const caseLook = casesShown ? 0.22 : 0;
    const hx = gl.x + caseLook + Math.sin(t * 0.5) * 0.03 + (now < nodUntil ? Math.abs(Math.sin(t * 9)) * 0.16 : 0) + (talking ? Math.sin(t * 4.3) * 0.025 : 0);
    const hy = gl.y + Math.sin(t * 0.35) * 0.08 + (now < shakeUntil ? Math.sin(t * 20) * 0.2 : 0) + (talking ? Math.sin(t * 2.1) * 0.05 : 0);
    head.rotation.x += (hx - head.rotation.x) * damp(0.002, dt);
    head.rotation.y += (hy - head.rotation.y) * damp(0.002, dt);
    head.rotation.z = Math.sin(t * 0.27) * 0.03 + (talking ? Math.sin(t * 1.3) * 0.03 : 0);
    // Eyes: look at the camera (or the cases), with tiny darting movements.
    const sacc = Math.sin(t * 3.7) * Math.sin(t * 1.1) > 0.6 ? 0.08 : 0;
    eyes.forEach((e) => { e.look.rotation.y = -hy * 0.6 + sacc * 0.5; e.look.rotation.x = caseLook * 1.4 + gl.x; });
    if (now > blinkAt) blinkAt = now + 2200 + Math.random() * 3800;
    const smiling = now < smileUntil, frowning = now < frownUntil;
    const blink = now > blinkAt - 110 ? 0.1 : smiling ? 0.7 : 1;
    eyes.forEach((e) => { e.g.scale.y = blink; });
    // Jaw: driven by the loudness of his voice when it's playing, else a simple talking motion.
    let open = 0;
    if (talking) {
      const lv = voiceLevel ? voiceLevel() : -1;
      open = lv >= 0 ? Math.min(1, lv * 9) : Math.abs(Math.sin(t * 15)) * 0.7 * (0.6 + 0.4 * Math.sin(t * 4.7));
    }
    jawOpen += (open - jawOpen) * damp(0.00001, dt);
    jaw.rotation.x = jawOpen * 0.32;
    mouthIn.scale.y = 0.3 + jawOpen * 1.9;
    mouthIn.position.y = -0.085 - jawOpen * 0.02;
    const wide2 = smiling ? 1.25 : frowning ? 0.85 : 1;
    mouthIn.scale.x = 1.25 * wide2; upperLip.scale.y = lowerLip.scale.y = wide2;
    cheekL.position.y = cheekR.position.y = -0.035 + (smiling ? 0.012 : 0);
    const browUp = (talking ? Math.abs(Math.sin(t * 5)) * 0.01 : 0) + (smiling ? 0.012 : 0) - (frowning ? 0.01 : 0) + (casesShown ? 0.012 : 0);
    browL.position.y = browR.position.y = 0.095 + browUp;
    browL.rotation.z = Math.PI / 2 + 0.08 + (frowning ? -0.25 : 0);
    browR.rotation.z = Math.PI / 2 - 0.08 - (frowning ? -0.25 : 0);

    // Dust drifts up through the light; in December it snows.
    const pos = dustGeo.attributes.position;
    for (let i = 0; i < DUST; i++) {
      let y = pos.array[i * 3 + 1] + dt * (snowing ? -0.35 : 0.08);
      if (snowing) pos.array[i * 3] += Math.sin(t + i) * dt * 0.08;
      if (y > 4.5) y = 0; else if (y < 0) y = 4.5;
      pos.array[i * 3 + 1] = y;
    }
    pos.needsUpdate = true;

    // Camera: drifts gently, and moves in for the final question.
    const push = moodName === 'final' ? 0.45 : moodName === 'question' || moodName === 'survival' ? 0.15 : moodName === 'done' ? -0.1 : 0;
    camWant.copy(camBase.pos); camWant.z -= push * (wide ? 0.9 : 0.6); camWant.y -= push * (wide ? 0.08 : 0.02);
    camWant.x += Math.sin(t * 0.2) * (wide ? 0.12 : 0.06);
    lookWant.copy(camBase.look);
    camPos.lerp(camWant, damp(0.25, dt));
    camLook.lerp(lookWant, damp(0.25, dt));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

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
      moodName = name;
      baseGesture = name === 'final' ? 'steeple' : 'rest';
      if (name === 'final') { target.color.copy(VIOLET); target.glow = 10; }
      else if (name === 'survival') { target.color.copy(AMBER).lerp(RED, Math.min(1, level)); target.glow = 7 + level * 5; }
      else if (name === 'question') { target.color.copy(AMBER).lerp(WHITE, 0.08); target.glow = 8; }
      else { target.color.copy(AMBER); target.glow = 6.5; }
    },
    react(kind) {
      const now = performance.now();
      flashColor = kind === 'right' ? GREEN : RED;
      flashUntil = now + 650;
      if (kind === 'right') { nodUntil = now + 700; smileUntil = now + 1600; if (Math.random() < 0.55) Stage.gesture(Math.random() < 0.7 ? 'pump' : 'clap', 1100); }
      else { shakeUntil = now + 600; frownUntil = now + 1500; Stage.gesture(Math.random() < 0.5 ? 'wince' : 'shrug', 1100); }
    },
    gesture(name, ms = 1500) { if (POSES[name]) { gestureName = name; gestureUntil = performance.now() + ms; } },
    smile(ms = 1500) { smileUntil = performance.now() + ms; },
    talk(ms) { talkUntil = performance.now() + ms; },
    voice(fn) { voiceLevel = typeof fn === 'function' ? fn : null; },
    season(name) {
      const xmas = name === 'xmas';
      hat.visible = xmas;
      snowing = xmas;
      dustMat.color.set(xmas ? 0xffffff : 0xffd9a0); dustMat.size = xmas ? 0.07 : 0.05; dustMat.opacity = xmas ? 0.75 : 0.5;
    },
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
      Stage.gesture('point', 1400);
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
      if (fracs[index] >= 0.75) { Stage.gesture('clap', 1300); smileUntil = performance.now() + 1500; } else Stage.gesture('shrug', 900);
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
