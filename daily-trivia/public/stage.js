// TenFold 3D stage: a game-show table with a host, mood lighting and four mystery cases.
// Everything is built from simple shapes (no model files). The game UI stays in HTML on top;
// this only draws the scene behind it. Exposes window.Stage and fires a 'stage-ready' event once running.
// The 3D library is loaded with a dynamic import, so if it can't be downloaded (offline, blocked,
// very old phone) nothing breaks: the game just stays 2D.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
let THREE;

// Players who ask their phone to reduce motion get no camera swoops or walk-ins.
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
function start() {
  const AMBER = new THREE.Color(0xffb020), RED = new THREE.Color(0xff3b3b), GREEN = new THREE.Color(0x2ed39a),
    VIOLET = new THREE.Color(0xa86bff), WHITE = new THREE.Color(0xffffff);
  const canvas = document.createElement('canvas');
  canvas.id = 'stage';
  canvas.setAttribute('aria-hidden', 'true');
  // Always smooth edges, at up to twice the screen's resolution, so text and edges stay sharp on phones.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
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
  scene.add(new THREE.HemisphereLight(0xc8d2ff, 0x101014, 0.6));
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
  const glow = new THREE.PointLight(AMBER, 3.5, 7, 1.5);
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
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.05, 0.1, 72), new THREE.MeshStandardMaterial({ color: 0x10131c, metalness: 0.45, roughness: 0.62 }));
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
  // The tabletop: green baize in the middle and a polished wood edge, like a real card table.
  {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'), R = 512;
    const wood = g.createRadialGradient(R, R, R * 0.8, R, R, R);
    wood.addColorStop(0, '#3a1d0e'); wood.addColorStop(0.5, '#5b2f15'); wood.addColorStop(1, '#2a1409');
    g.fillStyle = wood; g.fillRect(0, 0, 1024, 1024);
    g.globalAlpha = 0.18; g.strokeStyle = '#1a0b04';
    for (let r = R * 0.8; r < R; r += 3 + Math.random() * 5) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.arc(R, R, r, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
    const felt = g.createRadialGradient(R, R, 0, R, R, R * 0.79);
    felt.addColorStop(0, '#17573f'); felt.addColorStop(0.75, '#0f4231'); felt.addColorStop(1, '#0a2e22');
    g.fillStyle = felt; g.beginPath(); g.arc(R, R, R * 0.79, 0, Math.PI * 2); g.fill();
    const img = g.getImageData(0, 0, 1024, 1024), d = img.data; // the nap of the cloth
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
    g.strokeStyle = '#c9a24d'; g.lineWidth = 5; g.globalAlpha = 0.8;
    g.beginPath(); g.arc(R, R, R * 0.79, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.globalAlpha = 0.35; g.beginPath(); g.arc(R, R, R * 0.42, 0, Math.PI * 2); g.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    top.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
  }
  // A lamp hanging low over the table: a warm pool of light on the felt and on the host's face.
  const lamp = new THREE.Group();
  {
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x1b2a22, metalness: 0.7, roughness: 0.35 });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.3, 0.22, 40, 1, true), shadeMat);
    const inside = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.295, 0.215, 40, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.8), side: THREE.BackSide, toneMapped: false }));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.7), toneMapped: false }));
    bulb.position.y = -0.07;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 3, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    cord.position.y = 1.6;
    lamp.add(shade, inside, bulb, cord);
  }
  // A real spotlight pointing down at the felt, casting soft shadows of the cards, your hands and the board.
  const lampLight = new THREE.SpotLight(0xffc98a, 0, 5, 1.05, 0.85, 1.4);
  lampLight.position.y = -0.12;
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.0004;
  lampLight.shadow.radius = 4;
  lampLight.shadow.camera.near = 0.3; lampLight.shadow.camera.far = 4;
  lamp.add(lampLight);
  lamp.add(lampLight.target);
  lampLight.target.position.set(0, -1.75, 0.25);
  lamp.position.set(0, 2.5, -0.6);
  let lampShown = true; // the fixture is hidden on the first frame; the light stays in the scene
  scene.add(lamp);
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
  const skin = new THREE.MeshStandardMaterial({ color: 0xdba585, roughness: 0.6, emissive: 0x401408, emissiveIntensity: 0.06 });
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
    holdboard: { L: [-0.62, 0.05, -0.95], R: [-0.62, 0.05, -0.95], lean: 0.1 },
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

  // ---------------------------------------------------------------- First person: the whiteboard, the cards and your hands
  // During a question the camera sits at the table. The host holds up a whiteboard with the question,
  // four answer cards are dealt to you, and your hands pick one up to look at before you lock it in.
  const BOARD_W = 1.68, BOARD_H = 0.93;
  // Text surfaces are drawn at twice their layout size and are unlit (MeshBasicMaterial, no tone mapping),
  // so the studio lights, glare and the "final answer?" dimming never touch the question or the answers.
  const TXS = 2;
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 1024 * TXS; boardCanvas.height = 566 * TXS;
  const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = MAX_ANISO;
  const board = new THREE.Group();
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }));
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.06, BOARD_H + 0.06, 0.03), new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: 0.6, roughness: 0.35 }));
  boardFrame.position.z = -0.017;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W * 0.6, 0.025, 0.05), boardFrame.material); tray.position.set(0, -BOARD_H / 2 - 0.04, 0.02);
  const pen = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.11, 4, 8), new THREE.MeshStandardMaterial({ color: 0x1d3f8f, roughness: 0.4 }));
  pen.rotation.z = Math.PI / 2; pen.position.set(0.25, -BOARD_H / 2 - 0.02, 0.03);
  board.add(boardFrame, boardFace, tray, pen);
  board.position.set(0, 1.3, -0.78);
  board.rotation.x = -0.06;
  board.visible = false;
  scene.add(board);

  function wrapLines(g, text, maxW) {
    const words = String(text).split(/\s+/), lines = [];
    let line = '';
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(t).width <= maxW || !line) line = t; else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines;
  }
  function fitText(g, text, maxW, maxH, big, small, font, lineH = 1.12) {
    for (let size = big; size >= small; size -= 4) {
      g.font = font(size);
      const lines = wrapLines(g, text, maxW);
      if (lines.length * size * lineH <= maxH && lines.every((l) => g.measureText(l).width <= maxW)) return { size, lines };
    }
    g.font = font(small);
    let size = small;
    const lines = wrapLines(g, text, maxW);
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    if (widest > maxW) { size = Math.floor(small * maxW / widest); g.font = font(size); }
    return { size, lines };
  }
  const MARKER = (s) => `700 ${s}px Kalam, "Comic Sans MS", "Segoe Print", cursive`;
  // The question itself is in a clean, heavy sans: the clearest thing on the screen.
  const QFONT = (s) => `800 ${s}px Inter, "Helvetica Neue", Arial, sans-serif`;
  let boardInfo = null;
  function drawBoard(info, mark) {
    boardInfo = info;
    const g = boardCanvas.getContext('2d'), W = 1024, H = 566;
    g.setTransform(TXS, 0, 0, TXS, 0, 0);
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, info.golden ? '#fff6dc' : '#fbfaf6'); bg.addColorStop(1, info.golden ? '#f3dc9b' : '#eeebe3');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (info.golden) { g.strokeStyle = '#c9962e'; g.lineWidth = 16; g.strokeRect(8, 8, W - 16, H - 16); }
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#b8322a'; g.font = MARKER(40);
    g.fillText(info.meta || '', 48, 70);
    g.textAlign = 'right'; g.fillStyle = '#1d3f8f';
    if (!mark) g.fillText(info.counter || '', W - 48, 70);
    g.textAlign = 'center';
    let top = 100, maxH = H - 130;
    if (info.flag) { g.font = '130px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; g.fillText(info.flag, W / 2, 225); top = 255; maxH = H - top - 30; }
    const { size, lines } = fitText(g, info.text, W - 110, maxH - (mark ? 80 : 0), 84, 36, QFONT);
    g.fillStyle = '#0c1430';
    const lh = size * 1.12, blockH = lines.length * lh;
    let y = top + Math.max(0, (maxH - (mark ? 80 : 0) - blockH) / 2) + size * 0.85;
    for (const l of lines) { g.fillText(l, W / 2, y); y += lh; }
    if (mark) {
      g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = mark.ok ? '#1e9e62' : '#d63a2f';
      g.beginPath();
      // A tick or cross in the top corner, where the question number was, clear of the question.
      if (mark.ok) { g.moveTo(W - 150, 52); g.lineTo(W - 118, 84); g.lineTo(W - 58, 18); }
      else { g.moveTo(W - 140, 20); g.lineTo(W - 72, 88); g.moveTo(W - 72, 20); g.lineTo(W - 140, 88); }
      g.stroke();
      g.font = MARKER(52); g.fillStyle = '#1e9e62';
      const ans = `✓ ${mark.answer}`;
      g.fillText(ans.length > 34 ? ans.slice(0, 33) + '…' : ans, W / 2, H - 46);
      g.strokeStyle = '#1e9e62'; g.lineWidth = 5;
      const aw = Math.min(W - 100, g.measureText(ans).width);
      g.beginPath(); g.moveTo(W / 2 - aw / 2, H - 30); g.quadraticCurveTo(W / 2, H - 18, W / 2 + aw / 2, H - 32); g.stroke();
    }
    boardTex.needsUpdate = true;
  }
  if (document.fonts) Promise.all([document.fonts.load(MARKER(60)), document.fonts.load(QFONT(60)), document.fonts.load('800 60px Fraunces')]).then(() => { drawBack(backId); if (boardInfo) drawBoard(boardInfo); cards.forEach((c, i) => c.text && drawCard(c, i, c.text, c.gold)); }).catch(() => {});

  // Cards.
  const CARD_W = 0.36, CARD_H = 0.5;
  const cardShape = (() => {
    const s = new THREE.Shape(), w = CARD_W / 2, h = CARD_H / 2, r = 0.03;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    return s;
  })();
  const cardGeo = new THREE.ShapeGeometry(cardShape, 6);
  { // map UVs onto the card's bounding box
    const pos = cardGeo.attributes.position, uv = cardGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / CARD_W + 0.5, pos.getY(i) / CARD_H + 0.5);
  }
  const glowGeo = new THREE.ShapeGeometry(cardShape, 6);
  // The back of the cards: the player's chosen design from their collection (backs.js).
  const backCanvas = document.createElement('canvas'); backCanvas.width = 360 * TXS; backCanvas.height = 500 * TXS;
  const backTex = new THREE.CanvasTexture(backCanvas); backTex.colorSpace = THREE.SRGBColorSpace; backTex.anisotropy = MAX_ANISO;
  let backId = 'classic';
  function drawBack(id) {
    backId = id || 'classic';
    const g = backCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, backCanvas.width, backCanvas.height);
    if (window.TF_BACKS) window.TF_BACKS.draw(g, backId, backCanvas.width, backCanvas.height);
    backTex.needsUpdate = true;
  }
  drawBack('classic');
  const backMat = new THREE.MeshBasicMaterial({ map: backTex, side: THREE.FrontSide, toneMapped: false });
  const LETTERS = 'ABCD';
  const cards = [0, 1, 2, 3].map((i) => {
    const c = document.createElement('canvas'); c.width = 512 * TXS; c.height = 712 * TXS;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
    const g = new THREE.Group();
    const frontMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
    const front = new THREE.Mesh(cardGeo, frontMat);
    const back = new THREE.Mesh(cardGeo, backMat); back.rotation.y = Math.PI; back.position.z = -0.002;
    const glowMat = new THREE.MeshBasicMaterial({ color: GREEN.clone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const glowM = new THREE.Mesh(glowGeo, glowMat); glowM.scale.set(1.12, 1.09, 1); glowM.position.z = -0.004;
    g.add(glowM, front, back);
    g.visible = false;
    front.userData.cardIndex = i; back.userData.cardIndex = i;
    scene.add(g);
    return { g, c, tex, frontMat, glowMat, text: '', slot: new THREE.Vector3(), slotRot: new THREE.Euler(), removed: false };
  });
  const CARD_FONT = (s) => `800 ${s}px Inter, "Helvetica Neue", Arial, sans-serif`;
  function drawCard(card, i, text, gold) {
    const g = card.c.getContext('2d'), W = 512, H = 712;
    g.setTransform(TXS, 0, 0, TXS, 0, 0);
    g.clearRect(0, 0, W, H);
    const r = 40;
    g.fillStyle = gold ? '#fbefc8' : '#f7f2e6';
    g.beginPath(); if (g.roundRect) g.roundRect(0, 0, W, H, r); else g.rect(0, 0, W, H); g.fill();
    g.strokeStyle = gold ? '#b8841f' : '#c9a24d'; g.lineWidth = gold ? 12 : 5;
    g.beginPath(); if (g.roundRect) g.roundRect(22, 22, W - 44, H - 44, 26); else g.rect(22, 22, W - 44, H - 44); g.stroke();
    g.fillStyle = '#a8812c'; g.font = '700 74px Fraunces, Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(LETTERS[i], 52, 118);
    g.save(); g.translate(W - 52, H - 118 + 74); g.rotate(Math.PI); g.textAlign = 'left'; g.fillText(LETTERS[i], 0, 0); g.restore();
    // The answer sits in the top half of the card, so it reads even when the front row overlaps the back row.
    g.textAlign = 'center'; g.fillStyle = '#0d0f16';
    const boxTop = 138, boxH = 300;
    const { size, lines } = fitText(g, text, W - 96, boxH, 76, 28, CARD_FONT, 1.08);
    const lh = size * 1.08;
    let y = boxTop + Math.max(0, (boxH - lines.length * lh) / 2) + size * 0.82;
    for (const l of lines) { g.fillText(l, W / 2, y); y += lh; }
    card.tex.needsUpdate = true;
    card.text = text; card.gold = gold;
  }

  // Your hands, resting on the table either side of the cards.
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.85, metalness: 0 }); // dark suit sleeves
  const fpSkin = new THREE.MeshStandardMaterial({ color: 0xd9a383, roughness: 0.6, emissive: 0x3a1408, emissiveIntensity: 0.05 });
  function makeHandFP(sd) {
    const g = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.09, 16), sleeveMat); sleeve.rotation.x = Math.PI / 2; sleeve.position.z = 0.15;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.03, 16), shirtMat); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.09;
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.06, 12), fpSkin); wrist.rotation.x = Math.PI / 2; wrist.position.z = 0.055;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), fpSkin); palm.scale.set(1, 0.42, 1.15); palm.position.z = -0.01;
    g.add(sleeve, cuff, wrist, palm);
    const segGeo = new THREE.CapsuleGeometry(0.0105, 0.03, 4, 8);
    const fingers = [];
    for (let f = 0; f < 4; f++) {
      const base = new THREE.Group(); base.position.set(-0.032 + f * 0.021, -0.004, -0.062 + Math.abs(f - 1.5) * 0.006);
      const s1 = new THREE.Mesh(segGeo, fpSkin); s1.rotation.x = Math.PI / 2; s1.position.z = -0.02;
      const knuckle = new THREE.Group(); knuckle.position.z = -0.042; knuckle.rotation.x = 0.35;
      const s2 = new THREE.Mesh(segGeo, fpSkin); s2.rotation.x = Math.PI / 2; s2.position.z = -0.018; s2.scale.set(0.92, 0.85, 0.92);
      knuckle.add(s2); base.add(s1, knuckle); g.add(base);
      fingers.push({ base, knuckle });
    }
    const thumb = new THREE.Group(); thumb.position.set(-sd * 0.048, -0.004, 0.0); thumb.rotation.y = -sd * 0.9;
    const t1 = new THREE.Mesh(segGeo, fpSkin); t1.rotation.x = Math.PI / 2; t1.position.z = -0.025; t1.scale.setScalar(1.1);
    thumb.add(t1); g.add(thumb);
    g.visible = false;
    scene.add(g);
    // The simple hand above shows until the detailed hand model (models/hand.obj) has loaded.
    const simple = [wrist, palm, thumb, ...fingers.map((f) => f.base)];
    return { g, fingers, sd, simple, rest: new THREE.Vector3(), restRotY: 0 };
  }
  const hands = { L: makeHandFP(-1), R: makeHandFP(1) };
  function curl(hand, amt) { hand.fingers.forEach((f, k) => { f.base.rotation.x = amt * (0.5 + k * 0.05); f.knuckle.rotation.x = 0.35 + amt * 0.9; }); }

  // Where everything goes for this screen shape.
  const seat = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 60 };
  // Where a picked-up card is held: low enough that the question board stays in view above it.
  let inspectY = -0.28, inspectZ = -1.1;
  // At the table you sit right across from the host, at eye level: him close up with the question board
  // at his chest, the four cards on the felt between you, your hands resting at the bottom of the view.
  const SEAT = {
    portrait: { pos: [0, 1.36, 0.72], look: [0, 1.27, -1.2], fov: 68, board: [0, 1.17, -0.82, 0.5], cardScale: 0.74,
      xs: [-0.145, 0.145, -0.145, 0.145], zs: [-0.6, -0.6, -0.26, -0.26], ys: [0.84, 0.84, 0.83, 0.83], tilt: -1.12, hands: [0.42, 0.86, -0.46] },
    landscape: { pos: [0, 1.42, 1.0], look: [0, 1.22, -1.2], fov: 50, board: [0, 1.22, -0.86, 0.56], cardScale: 0.8,
      xs: [-0.48, -0.16, 0.16, 0.48], zs: [-0.4, -0.4, -0.4, -0.4], ys: [0.84, 0.84, 0.84, 0.84], tilt: -1.1, hands: [0.8, 0.86, -0.3] },
  };
  let cardScale = 1;
  function seatLayout() {
    const portrait = camera.aspect < 0.95, L = portrait ? SEAT.portrait : SEAT.landscape;
    inspectY = portrait ? -0.2 : -0.2; inspectZ = portrait ? -0.95 : -1.0;
    seat.pos.set(...L.pos); seat.look.set(...L.look); seat.fov = portrait ? L.fov : (wide ? L.fov - 4 : L.fov);
    board.position.set(L.board[0], L.board[1], L.board[2]); board.scale.setScalar(L.board[3]);
    cardScale = L.cardScale;
    cards.forEach((c, i) => {
      c.slot.set(L.xs[i], L.ys[i], L.zs[i]);
      c.slotRot.set(L.tilt, 0, portrait ? 0 : (1.5 - i) * 0.03);
      c.g.scale.setScalar(cardScale);
    });
    hands.L.rest.set(-L.hands[0], L.hands[1], L.hands[2]); hands.R.rest.set(L.hands[0], L.hands[1], L.hands[2]);
    hands.L.restRotY = 0.35; hands.R.restRotY = -0.35;
    for (const h of [hands.L, hands.R]) if (!h.busy) { h.g.position.copy(h.rest); h.g.rotation.set(0.05, h.restRotY, 0); }
  }

  let seated = false, walking = false, cardHandler = null, selected = -1, dealt = false, dealToken = 0;
  const camQ = new THREE.Quaternion();
  function inspectPose(out) {
    // A spot just in front of your eyes, slightly low: where you'd hold a card to read it.
    camera.updateMatrixWorld();
    out.pos = new THREE.Vector3(0, inspectY, inspectZ).applyMatrix4(camera.matrixWorld);
    out.quat = camera.getWorldQuaternion(camQ.clone());
    return out;
  }
  function moveCard(card, toPos, toQuat, ms, lift = 0) {
    const fromP = card.g.position.clone(), fromQ = card.g.quaternion.clone(), my = dealToken;
    return tween(ms, (p) => {
      if (my !== dealToken) return;
      card.g.position.lerpVectors(fromP, toPos, p);
      card.g.position.y += Math.sin(p * Math.PI) * lift;
      card.g.quaternion.slerpQuaternions(fromQ, toQuat, p);
    });
  }
  const slotQuat = (c) => new THREE.Quaternion().setFromEuler(c.slotRot);
  // A card held up off the table, tipped towards you.
  function liftPose(c, k = 1) {
    return { pos: c.slot.clone().add(new THREE.Vector3(0, 0.11 * k, 0.1 * k)), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(c.slotRot.x + 0.55 * k, 0, c.slotRot.z)) };
  }
  function reach(hand, to, ms = 260) {
    hand.busy = true;
    const from = hand.g.position.clone();
    return tween(ms, (p) => { hand.g.position.lerpVectors(from, to, p); curl(hand, p * 0.6); });
  }
  function handHome(hand, ms = 320) {
    const from = hand.g.position.clone();
    return tween(ms, (p) => { hand.g.position.lerpVectors(from, hand.rest, p); curl(hand, 0.6 * (1 - p)); }).then(() => { hand.busy = false; });
  }

  // ---------------------------------------------------------------- Studio production
  // Shadows from the overhead spotlight, beams from moving-head lights, a video wall behind the host,
  // confetti cannons, studio reflections and bloom. The heavy parts switch themselves off on slow phones.
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  const BASE = { key: key.intensity, spot: spot.intensity, hemi: hemi ? hemi.intensity : 0, fill: fill.intensity };
  const fx = { bloom: true, shadows: true };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.camera.near = 1; spot.shadow.camera.far = 10;
  [host, board, ...cards.map((c) => c.g), ...cases, hands.L.g, hands.R.g].forEach((o) => o.traverse((m) => {
    if (m.isMesh && !(m.material && m.material.blending === THREE.AdditiveBlending)) m.castShadow = true;
  }));
  top.receiveShadow = true; floor.receiveShadow = true;
  const spotHome = spot.target.position.clone(), spotCards = new THREE.Vector3(0, 0.84, -0.35);

  const rgba = (c, a) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;

  // The video wall.
  const wallCanvas = document.createElement('canvas'); wallCanvas.width = 768; wallCanvas.height = 288;
  const wallTex = new THREE.CanvasTexture(wallCanvas); wallTex.colorSpace = THREE.SRGBColorSpace;
  // Brighter than white, so only the screen and the lights glow (bloom), not the cards or the whiteboard.
  const wallScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.7), new THREE.MeshBasicMaterial({ map: wallTex, toneMapped: false, color: new THREE.Color(2.6, 2.6, 2.6) }));
  wallScreen.position.set(0, 2.85, -4.2);
  const wallFrame = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.9, 0.1), new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.8, roughness: 0.3 }));
  wallFrame.position.set(0, 2.85, -4.27);
  scene.add(wallFrame, wallScreen);
  const wallState = { text: 'TenFold.', sub: 'THE DAILY GAME SHOW', mode: 'logo' };
  const bursts = [];
  let wallLast = 0, burstAt = 0;
  function drawWall(now, color) {
    const g = wallCanvas.getContext('2d'), W = wallCanvas.width, H = wallCanvas.height, t = now / 1000;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.shadowBlur = 0;
    g.fillStyle = '#04050a'; g.fillRect(0, 0, W, H);
    const rg = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.62);
    rg.addColorStop(0, rgba(color, wallState.mode === 'tension' ? 0.25 + 0.15 * Math.sin(t * 6) : 0.45)); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { // sweeping light bars
      const x = ((t * (wallState.mode === 'tension' ? 30 : 80) + i * 150) % (W + 240)) - 120;
      const gr = g.createLinearGradient(x - 50, 0, x + 50, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, rgba(color, 0.14)); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.save(); g.translate(x, 0); g.transform(1, 0, -0.45, 1, 0, 0); g.fillRect(-50, 0, 100, H); g.restore();
    }
    if (wallState.mode === 'party') { // fireworks
      if (now > burstAt) { burstAt = now + 280 + Math.random() * 300; bursts.push({ x: 60 + Math.random() * (W - 120), y: 40 + Math.random() * (H * 0.6), t0: now, hue: Math.floor(Math.random() * 360) }); }
      for (let b = bursts.length - 1; b >= 0; b--) {
        const B = bursts[b], age = (now - B.t0) / 1000;
        if (age > 1.4) { bursts.splice(b, 1); continue; }
        g.fillStyle = `hsla(${B.hue},95%,65%,${1 - age / 1.4})`;
        for (let k = 0; k < 22; k++) {
          const a = (k / 22) * Math.PI * 2, r = 12 + age * 120;
          g.beginPath(); g.arc(B.x + Math.cos(a) * r, B.y + Math.sin(a) * r + age * age * 40, 3.2 * (1 - age / 1.6), 0, Math.PI * 2); g.fill();
        }
      }
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(0,0,0,0.32)';
    for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 2); // LED rows
    // Words only on big screens in the studio view: elsewhere the game's own header sits over the wall.
    if (seated || !wide) { wallTex.needsUpdate = true; return; }
    const pulse = wallState.mode === 'tension' ? 0.7 + 0.3 * Math.sin(t * 7) : 1;
    g.globalAlpha = pulse; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    let size = 104;
    g.font = `800 ${size}px Fraunces, Georgia, serif`;
    while (g.measureText(wallState.text).width > W - 60 && size > 40) { size -= 6; g.font = `800 ${size}px Fraunces, Georgia, serif`; }
    g.shadowColor = rgba(color, 1); g.shadowBlur = 28; g.fillStyle = '#fff';
    g.fillText(wallState.text, W / 2, H / 2 + size * 0.3);
    g.shadowBlur = 0;
    if (wallState.sub) {
      g.font = '700 24px Inter, system-ui, sans-serif'; g.fillStyle = rgba(color.clone().lerp(WHITE, 0.4), 1);
      if (g.letterSpacing !== undefined) g.letterSpacing = '6px';
      g.fillText(wallState.sub, W / 2, H / 2 + size * 0.3 + 46);
      if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
    }
    g.globalAlpha = 1;
    wallTex.needsUpdate = true;
  }

  // Moving-head lights with visible beams.
  const beamTex = (() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#555'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  })();
  const fixtureMat = new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: 0.8, roughness: 0.35 });
  const beams = [-3.1, -1.15, 1.15, 3.1].map((x, i) => {
    const geo = new THREE.ConeGeometry(0.9, 5.4, 28, 1, true); geo.translate(0, -2.7, 0);
    const mat = new THREE.MeshBasicMaterial({ color: AMBER.clone(), transparent: true, opacity: 0.11, alphaMap: beamTex, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(geo, mat);
    beam.position.set(x, 5.8, -2.4);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.32, 14), fixtureMat);
    head.position.copy(beam.position).add(new THREE.Vector3(0, 0.12, 0));
    scene.add(beam, head);
    return { beam, mat, phase: i * 1.7 + (i % 2) * 0.6, x };
  });
  let tension = 0, tensionWant = 0, flashBeams = 0, jolt = 0, punch = 0;

  // ---------------------------------------------------------------- The TenFold stage
  // A tiered round stage with gold trim and glowing edges under the host and your table, a big
  // TenFold video wall behind the host, light towers either side with chasing lights, a lighting truss
  // overhead, and a runway with edge lights leading up to the stage.
  glow.visible = false; // the warm lamp and the stage lights do this job now
  const STAGE_GOLD = new THREE.Color(0xe8b24a);
  const ledMat = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  // The floor: polished black, so the lights reflect in it.
  floor.material = new THREE.MeshStandardMaterial({ map: floorTex, color: 0x9a9aa6, roughness: 0.22, metalness: 0.55 });
  // The tiered stage.
  const stageGroup = new THREE.Group();
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x15161d, roughness: 0.35, metalness: 0.6 });
  const tierLed = ledMat(0xffc46a, 1.6);
  [[3.6, 0], [3.05, 0.1], [2.5, 0.2]].forEach(([r, y]) => {
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.1, 96), tierMat);
    tier.position.y = y + 0.05; tier.receiveShadow = true;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 160), tierLed);
    trim.rotation.x = Math.PI / 2; trim.position.y = y + 0.1;
    stageGroup.add(tier, trim);
  });
  scene.add(stageGroup);
  // The video wall: big, framed, behind the host.
  wallScreen.geometry.dispose();
  wallScreen.geometry = new THREE.PlaneGeometry(6.2, 2.33);
  wallScreen.position.set(0, 2.75, -4.2);
  wallFrame.visible = true;
  wallFrame.geometry.dispose();
  wallFrame.geometry = new THREE.BoxGeometry(6.4, 2.5, 0.1);
  wallFrame.position.set(0, 2.75, -4.27);
  const wallTrim = new THREE.Mesh(new THREE.BoxGeometry(6.44, 0.03, 0.12), ledMat(0xffc46a, 1.8));
  wallTrim.position.set(0, 1.49, -4.22);
  scene.add(wallTrim);
  // Light towers either side, with panels that chase upwards.
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x101117, roughness: 0.4, metalness: 0.7 });
  const towerPanels = [];
  [-1, 1].forEach((side) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.9, 0.5), towerMat);
    tower.position.set(side * 3.9, 1.95, -3.7);
    tower.rotation.y = -side * 0.35;
    scene.add(tower);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.MeshBasicMaterial({ color: STAGE_GOLD.clone(), toneMapped: false });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), m);
      panel.position.set(0, -1.6 + i * 0.4, 0.256);
      tower.add(panel);
      towerPanels.push({ m, i, side });
    }
  });
  // The lighting truss overhead, with the moving lights hanging from it.
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x2a2c33, roughness: 0.5, metalness: 0.8 });
  const truss = new THREE.Group();
  [-0.18, 0.18].forEach((dz) => [-0.18, 0.18].forEach((dy) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 8.6, 6), trussMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, dy, dz);
    truss.add(bar);
  }));
  truss.position.set(0, 6.05, -2.4);
  scene.add(truss);
  // The runway up to the stage, with edge lights.
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 7), new THREE.MeshStandardMaterial({ color: 0x4a0f1a, roughness: 0.75, metalness: 0.05 }));
  runway.rotation.x = -Math.PI / 2; runway.position.set(0, 0.004, 6.9);
  runway.receiveShadow = true;
  scene.add(runway);
  const runwayLights = [];
  for (let i = 0; i < 12; i++) [-0.8, 0.8].forEach((x) => {
    const m = new THREE.MeshBasicMaterial({ color: STAGE_GOLD.clone(), toneMapped: false });
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), m);
    dot.rotation.x = -Math.PI / 2; dot.position.set(x, 0.008, 3.7 + i * 0.55);
    scene.add(dot);
    runwayLights.push({ m, i });
  });
  // The panels around the back of the set light up again.
  scene.children.filter((o) => o.isMesh && o.material === panelMat).forEach((o) => { o.visible = true; });
  function animateStage(t, mood) {
    const fast = mood === 'party' ? 3 : 1;
    towerPanels.forEach(({ m, i, side }) => {
      const wave = 0.5 + 0.5 * Math.sin(t * 3 * fast - i * 0.7 + side);
      m.color.copy(STAGE_GOLD).multiplyScalar(0.35 + 1.4 * wave * wave);
    });
    runwayLights.forEach(({ m, i }) => {
      const wave = 0.5 + 0.5 * Math.sin(t * 4 * fast - i * 0.6);
      m.color.copy(STAGE_GOLD).multiplyScalar(0.4 + 1.6 * wave);
    });
  }

  // Confetti cannons.
  const CONF = 240;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.045, 0.075), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), CONF);
  confetti.frustumCulled = false; confetti.visible = false;
  const confPal = [0xffb020, 0xff4f81, 0x3cc98f, 0x5aa2ff, 0xa66bff, 0xffffff].map((c) => new THREE.Color(c));
  for (let i = 0; i < CONF; i++) confetti.setColorAt(i, confPal[i % confPal.length]);
  scene.add(confetti);
  const confS = Array.from({ length: CONF }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }));
  const dummy = new THREE.Object3D();
  let confUntil = 0;
  function launchConfetti() {
    confS.forEach((s, i) => {
      const side = i % 2 ? 1 : -1;
      s.p.set(side * 2.0, 0.95, seated ? 0.6 : -1.0);
      s.v.set(-side * (0.4 + Math.random() * 1.5), 3.4 + Math.random() * 2.8, (Math.random() - 0.3) * 1.6);
      s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      s.w.set(Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5);
    });
    confetti.visible = true;
    confUntil = performance.now() + 5200;
  }
  function stepStudio(now, t, dt) {
    tension += (tensionWant - tension) * damp(0.02, dt);
    flashBeams = Math.max(0, flashBeams - dt * 1.6);
    const dim = 1 - 0.6 * tension;
    key.intensity = BASE.key * dim; fill.intensity = BASE.fill * dim;
    if (hemi) hemi.intensity = (scene.environment ? 0.22 : BASE.hemi) * dim;
    // At the table the overhead spot is softer, so it never makes a glare patch near the cards.
    spot.intensity = BASE.spot * (seated ? 0.55 : 1) * (1 + 0.2 * tension);
    spot.target.position.lerpVectors(spotHome, spotCards, seated ? tension : 0);
    beams.forEach((b, i) => {
      const sweep = 1 - tension;
      b.beam.rotation.z = Math.sin(t * 0.45 + b.phase) * 0.38 * sweep + (b.x > 0 ? 0.32 : -0.32) * tension;
      b.beam.rotation.x = 0.3 + Math.sin(t * 0.33 + b.phase) * 0.22 * sweep + 0.45 * tension;
      b.mat.color.copy(cur.color);
      b.mat.opacity = (0.1 + 0.16 * flashBeams) * (0.55 + 0.45 * dim) * (fx.bloom ? 1 : 1.25);
    });
    if (bloomPass && now > bloomFrom && bloomPass.strength < 0.55) bloomPass.strength = Math.min(0.55, (now - bloomFrom) / 2500);
    wallScreen.material.color.setScalar(seated ? 0.85 : 1.12); // bright enough to glow, never a white blur
    if (now - wallLast > 66) { wallLast = now; drawWall(now, cur.color); }
    if (confetti.visible) {
      for (let i = 0; i < CONF; i++) {
        const s = confS[i];
        s.v.y -= 4.2 * dt; s.v.multiplyScalar(1 - 1.1 * dt);
        s.v.x += Math.sin(t * 3 + i) * 0.4 * dt;
        s.p.addScaledVector(s.v, dt);
        s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt;
        dummy.position.copy(s.p); dummy.rotation.copy(s.r); dummy.updateMatrix();
        confetti.setMatrixAt(i, dummy.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;
      if (now > confUntil) confetti.visible = false;
    }
  }

  // Studio reflections and bloom, loaded after the scene is up (the game works without them).
  const ADDON = THREE_URL.replace('build/three.module.min.js', 'examples/jsm/');
  let composer = null, bloomPass = null, bloomFrom = 0;
  function sizeComposer() {
    if (!composer) return;
    composer.setPixelRatio(Math.min(pixelRatio, 1.25));
    composer.setSize(window.innerWidth, window.innerHeight);
  }
  Promise.all(['environments/RoomEnvironment.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js']
    .map((f) => import(ADDON + f)))
    .then(([{ RoomEnvironment }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }]) => {
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.35;
      renderer.toneMappingExposure = 0.92;
      BASE.spot = 17; BASE.key = 1.25;
      pm.dispose();
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0, 0.5, 1.2);
      composer.addPass(bloomPass);
      bloomFrom = performance.now() + 800; // fade the glow in rather than switching it on
      composer.addPass(new OutputPass());
      sizeComposer();
    })
    .catch((e) => { if (window.console) console.warn('Studio effects unavailable:', e && e.message); });
  // The detailed hands: a textured, realistic pair (models/hand.obj). Each arrives with its wrist at the
  // origin, fingers forward (-z) and the back of the hand up, then replaces the simple hand.
  import(ADDON + 'loaders/OBJLoader.js').then(({ OBJLoader }) => {
    const tl = new THREE.TextureLoader();
    const map = tl.load('models/hand-color.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const normalMap = tl.load('models/hand-normal.jpg');
    const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.62, metalness: 0 });
    new OBJLoader().load('models/hand.obj', (obj) => {
      const parts = [];
      obj.traverse((m) => { if (m.isMesh) parts.push(m); });
      for (const m of parts) {
        const geo = m.geometry; geo.computeBoundingBox();
        const bb = geo.boundingBox, left = bb.max.x < 0; // the hand on the left of the model points its fingers to -x
        const wristX = left ? bb.max.x : bb.min.x;
        geo.translate(-wristX, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
        geo.rotateY(left ? -Math.PI / 2 : Math.PI / 2);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(0, -0.004, 0.12); // the wrist meets the shirt cuff
        mesh.scale.setScalar(0.86);
        const hand = left ? hands.L : hands.R; // thumbs inward
        hand.simple.forEach((o) => { o.visible = false; });
        hand.g.add(mesh);
        hand.model = mesh;
      }
    }, undefined, () => { /* keep the simple hands */ });
  }).catch(() => { /* keep the simple hands */ });

  // The host is a detailed 3D figure: the businessman (models/host.glb) all year, and Santa
  // (models/santa.glb) in December. Each loads when first needed; until then the simple host stands in.
  const HOST_MODELS = { normal: 'models/host.glb', xmas: 'models/santa.glb' };
  const hostModels = {}, hostLoading = {};
  let santaOn = false, santa = null; // santa: whichever detailed host is showing now
  const santaMats = [];
  const SANTA_Y = 0.3;
  // In the studio he stands behind the table (it's 2m across), so it hides him from the thighs down like a real
  // host's desk; when you sit down to play he steps up close. Standing inside the table cut his legs off at the shin.
  const HOST_STAND_Z = -0.8, HOST_SIT_Z = 0.05;
  const hostFailed = {};
  function showSanta() {
    // Whoever is meant to be hosting; until they've downloaded, whoever is already here keeps the seat warm.
    const wantKind = santaOn ? 'xmas' : 'normal';
    const want = hostModels[wantKind] ? wantKind : Object.keys(hostModels)[0] || wantKind;
    Object.entries(hostModels).forEach(([k, m]) => { m.visible = k === want; });
    santa = hostModels[want] || null;
    // Until the detailed host arrives the seat stays empty; the simple host only stands in if it can't load.
    const fallback = !santa && hostFailed[want];
    santaMats.length = 0;
    if (santa) santa.traverse((m) => { if (m.isMesh && m.material) santaMats.push(m.material); });
    const on = !fallback;
    body.visible = !on;
    chair.visible = chairEdge.visible = !on;
    hat.visible = santaOn && !on;
  }
  function loadHost(kind) {
    if (hostModels[kind] || hostLoading[kind]) return;
    hostLoading[kind] = true;
    import(ADDON + 'loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
      new GLTFLoader().load(HOST_MODELS[kind], (g) => {
        const m = g.scene;
        m.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.material) o.material.envMapIntensity = 0.6; } });
        m.position.set(0, SANTA_Y, seated ? HOST_SIT_Z : HOST_STAND_Z);
        m.visible = false;
        host.add(m);
        hostModels[kind] = m;
        showSanta();
        warmUp();
      }, undefined, () => { hostLoading[kind] = false; hostFailed[kind] = true; showSanta(); });
    }).catch(() => { hostLoading[kind] = false; hostFailed[kind] = true; showSanta(); });
  }
  // Prepare every material's shader up front (cards, board, lamp, both hosts), while you're still on the
  // home screen, so nothing has to compile mid-game.
  function warmUp() {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    idle(() => {
      const hidden = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      // compileAsync hands the work to the graphics driver in the background where it can, so this never blocks a frame.
      try { if (renderer.compileAsync) renderer.compileAsync(scene, camera).catch(() => {}); else renderer.compile(scene, camera); } catch { /* compiled on first use instead */ }
      hidden.forEach((o) => { o.visible = false; });
    });
  }
  const loadSanta = () => loadHost('xmas');
  // Load only the host the game asks for: the app sets the season as soon as the stage is ready, so in December
  // Santa is the only download (the regular host isn't fetched first and thrown away).
  setTimeout(() => { loadHost(santaOn ? 'xmas' : 'normal'); showSanta(); }, 0);
  showSanta();

  // Drop the expensive effects one at a time if frames are slow: bloom first, then shadows.
  function lighten() {
    if (fx.bloom && composer) { fx.bloom = false; return true; }
    if (fx.shadows) {
      fx.shadows = false; renderer.shadowMap.enabled = false; spot.castShadow = false; lampLight.castShadow = false;
      scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- State driven by the game
  const target = { color: AMBER.clone(), glow: 7 };
  let flashUntil = 0, flashColor = null, talkUntil = 0, nodUntil = 0, shakeUntil = 0, blinkAt = 0, pickHandler = null, casesShown = false;
  let smileUntil = 0, frownUntil = 0, glanceAt = 0, glance = { x: 0, y: 0, until: 0 }, voiceLevel = null, jawOpen = 0, moodName = 'lobby';
  const cur = { color: AMBER.clone() };

  // Camera: phones see the host in the top third; wide screens see him large on the left, with the game on the right.
  const camBase = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWant = new THREE.Vector3(), lookWant = new THREE.Vector3();
  let wide = false, baseFov = 62;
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
    baseFov = camera.fov;
    camera.updateProjectionMatrix();
    seatLayout();
    sizeComposer();
  }
  window.addEventListener('resize', layout);
  layout();

  // ---------------------------------------------------------------- Picking a case with a tap on the scene
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('button, a, input, label, .sheet, .opt, .case, .hud-row, .timer, .pips, .lives')) return;
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (casesShown && pickHandler) {
      const hit = ray.intersectObjects(cases, true).find((h) => h.object.userData.caseIndex != null);
      if (hit) pickHandler(hit.object.userData.caseIndex);
      return;
    }
    if (seated && dealt && cardHandler) {
      const hit = ray.intersectObjects(cards.filter((c) => c.g.visible && !c.removed).map((c) => c.g), true).find((h) => h.object.userData.cardIndex != null);
      cardHandler(hit ? hit.object.userData.cardIndex : -1);
    }
  }, { passive: true });

  // ---------------------------------------------------------------- Render loop (pauses when hidden)
  const damp = (k, dt) => 1 - Math.pow(k, dt);
  function applyArm(arm, p, t, extra) {
    arm.shoulder.rotation.x = p[0] + (extra ? extra[0] : 0);
    arm.shoulder.rotation.z = arm.sd * (p[1] + (extra ? extra[1] : 0));
    arm.elbow.rotation.x = p[2] + (extra ? extra[2] : 0);
  }
  // Smoothness first: every half second, if frames are averaging under ~50 fps, take one step down.
  // One-off hitches (loading, a tab switch) don't count. On big screens resolution goes before effects.
  const bootAt = performance.now();
  let last = bootAt, running = true, frames = 0, slowSum = 0, worst = 0;
  function sharpness(step) { pixelRatio = Math.max(1, +(pixelRatio - step).toFixed(2)); renderer.setPixelRatio(pixelRatio); layout(); }
  function degrade() {
    const px = window.innerWidth * window.innerHeight * pixelRatio * pixelRatio;
    if (fx.bloom && composer) { fx.bloom = false; return; }
    if (px > 2.4e6 && pixelRatio > 1) { sharpness(0.25); return; }
    if (lighten()) return;
    if (pixelRatio > 1) sharpness(0.25);
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    frames++; slowSum += now - last; worst = Math.max(worst, now - last);
    if (frames === 30) {
      if (now - bootAt > 3000 && worst < 250 && slowSum / 30 > 19.5 && !window.TF_KEEP_FX) degrade();
      frames = 0; slowSum = 0; worst = 0;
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

    holo.visible = !seated && body.visible; // the floating ring is for the simple host only
    animateStage(t, wallState.mode);
    // The lamp's light never leaves the scene (adding or removing a light makes every material rebuild its
    // shader, a visible hitch just as you sit down); only the fixture hides, and the light dims to nothing.
    if (lampShown !== seated) { lampShown = seated; lamp.children.forEach((c) => { if (!c.isLight && c !== lampLight.target) c.visible = seated; }); }
    // Both lights keep their shadows for the same reason, but only the one in use redraws its shadow each frame.
    spot.shadow.autoUpdate = !seated; lampLight.shadow.autoUpdate = seated;
    lampLight.intensity += ((seated ? 9 * (1 - 0.35 * tension) : 0) - lampLight.intensity) * damp(0.05, dt);
    lamp.rotation.z = Math.sin(t * 0.7) * 0.012; // it sways, just a little
    holo.rotation.x = Math.PI / 2 + Math.sin(t * 0.6) * 0.25;
    holo.rotation.z = t * 0.5;
    holo.position.y = TABLE_Y + 0.55 + Math.sin(t * 1.3) * 0.03;

    // ---- Host
    const talking = now < talkUntil;
    if (now > gestureUntil) gestureName = board.visible ? 'holdboard' : talking && baseGesture === 'rest' ? 'talk' : baseGesture;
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
    if (santa && santa.visible) {
      // Santa follows the host's leans and sways, breathes, and bobs his head while he talks.
      const talkingNow = performance.now() < talkUntil || (voiceLevel && voiceLevel() > 0.05);
      santa.rotation.set(body.rotation.x * 0.7 + (talkingNow ? Math.sin(t * 9) * 0.012 : 0), body.rotation.y, body.rotation.z);
      santa.position.y = SANTA_Y + Math.sin(t * 1.6) * 0.004;
      santa.position.z += ((seated ? HOST_SIT_Z : HOST_STAND_Z) - santa.position.z) * damp(0.08, dt);
      santa.scale.set(1, 1 + Math.sin(t * 1.6) * 0.004, 1);
      const lum = seated ? 1 : 0.72; // the studio spot is fierce on a white beard
      if (santaMats[0] && Math.abs(santaMats[0].color.r - lum) > 0.01) santaMats.forEach((m) => m.color.setScalar(lum));
    }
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
    dust.visible = !seated; // nothing floats between you and the question

    // Camera: at the table during questions (with a little head movement), else the studio view.
    if (!walking) {
      if (seated) {
        camWant.copy(seat.pos); camWant.x += Math.sin(t * 0.5) * 0.012; camWant.y += Math.sin(t * 0.9) * 0.008;
        camWant.lerp(seat.look, 0.07 * tension); // you lean in for the "final answer?" moment
        lookWant.copy(seat.look); lookWant.x += Math.sin(t * 0.37) * 0.02;
      } else {
        const push = moodName === 'final' ? 0.45 : moodName === 'question' || moodName === 'survival' ? 0.15 : moodName === 'done' ? -0.1 : 0;
        camWant.copy(camBase.pos); camWant.z -= push * (wide ? 0.9 : 0.6); camWant.y -= push * (wide ? 0.08 : 0.02);
        camWant.x += Math.sin(t * 0.2) * (wide ? 0.12 : 0.06);
        lookWant.copy(camBase.look);
      }
      camPos.lerp(camWant, damp(seated ? 0.02 : 0.25, dt));
      camLook.lerp(lookWant, damp(seated ? 0.02 : 0.25, dt));
    }
    // A quick punch-in on a hot streak, easing back out: the camera "leans in" with the crowd.
    const fovWant = (seated ? seat.fov : baseFov) - punch * (seated ? 3.2 : 4);
    punch = Math.max(0, punch - dt * 1.4);
    if (Math.abs(camera.fov - fovWant) > 0.01) { camera.fov += (fovWant - camera.fov) * damp(punch > 0 ? 0.0005 : 0.02, dt); camera.updateProjectionMatrix(); }
    // On wide screens the studio view is shifted left (game panel on the right); at the table it's centred.
    const wantOffset = wide && !seated, hasOffset = !!(camera.view && camera.view.enabled);
    if (wantOffset !== hasOffset) {
      if (wantOffset) camera.setViewOffset(window.innerWidth, window.innerHeight, window.innerWidth * 0.2, 0, window.innerWidth, window.innerHeight);
      else camera.clearViewOffset();
    }
    camera.position.copy(camPos);
    if (jolt > 0) { camera.position.x += (Math.random() - 0.5) * 0.024 * jolt; camera.position.y += (Math.random() - 0.5) * 0.016 * jolt; jolt = Math.max(0, jolt - dt * 3.5); }
    camera.lookAt(camLook);
    // Cards: the one you're looking at bobs gently; glows pulse after the reveal.
    cards.forEach((c, i) => { if (c.glowMat.opacity > 0) c.glowMat.opacity = 0.55 + Math.sin(t * 6 + i) * 0.2; });
    for (const h of [hands.L, hands.R]) if (h.g.visible && !h.busy) h.g.position.y = h.rest.y + Math.sin(t * 1.3 + h.sd) * 0.004;

    stepStudio(now, t, dt);
    // Glow (bloom) in the studio views; at the table it's off so the question and cards stay crisp.
    if (composer && fx.bloom && !seated && !walking) composer.render(); else renderer.render(scene, camera);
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
    react(kind, streak = 0) {
      const now = performance.now();
      flashColor = kind === 'right' ? GREEN : RED;
      // The studio gets louder with every right answer in a row: longer flash, brighter beams, a camera punch-in.
      const hot = kind === 'right' ? Math.min(3, Math.max(0, streak - 1)) : 0;
      flashUntil = now + 650 + hot * 250;
      flashBeams = 1 + hot * 0.35;
      if (hot > 0 && !reduceMotion()) punch = Math.min(1, 0.45 + hot * 0.18);
      if (kind === 'right') { nodUntil = now + 700; smileUntil = now + 1600; if (Math.random() < 0.55) Stage.gesture(Math.random() < 0.7 ? 'pump' : 'clap', 1100); }
      else { shakeUntil = now + 600; frownUntil = now + 1500; Stage.gesture(Math.random() < 0.5 ? 'wince' : 'shrug', 1100); }
    },
    gesture(name, ms = 1500) { if (POSES[name]) { gestureName = name; gestureUntil = performance.now() + ms; } },
    smile(ms = 1500) { smileUntil = performance.now() + ms; },
    talk(ms) { talkUntil = performance.now() + ms; },
    voice(fn) { voiceLevel = typeof fn === 'function' ? fn : null; },
    season(name) {
      const xmas = name === 'xmas';
      santaOn = xmas;
      loadHost(xmas ? 'xmas' : 'normal');
      showSanta();
      hat.visible = xmas && !santa;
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
    // ---- First person at the table
    seat(on, walkIn) {
      on = !!on;
      if (on === seated) return;
      seated = on;
      board.visible = false;
      hands.L.g.visible = hands.R.g.visible = on;
      if (!on) { Stage.clearCards(true); return; }
      seatLayout();
      if (walkIn && !reduceMotion()) {
        // Walk on from the back of the studio and sit down.
        walking = true;
        const from = new THREE.Vector3(0.3, 1.75, 7.2), lookFrom = new THREE.Vector3(0, 1.6, -1.5);
        camPos.copy(from); camLook.copy(lookFrom);
        tween(1700, (p) => {
          camPos.lerpVectors(from, seat.pos, p);
          camPos.y += Math.abs(Math.sin(p * Math.PI * 5)) * 0.035 * (1 - p) - Math.sin(p * Math.PI) * 0.05;
          camLook.lerpVectors(lookFrom, seat.look, p);
        }).then(() => { walking = false; });
      }
    },
    question(info) {
      const my = ++dealToken;
      board.visible = true;
      drawBoard(info);
      selected = -1;
      dealt = false;
      const hostHand = new THREE.Vector3(0.35, 1.05, -1.0);
      const dealStart = walking ? 1500 : 0;
      cards.forEach((c, i) => {
        drawCard(c, i, info.options[i] || '', info.golden);
        c.removed = false; c.frontMat.opacity = 1; c.glowMat.opacity = 0;
        c.g.visible = true;
        c.g.position.copy(hostHand);
        c.g.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI, 0));
        // Dealt face down (so your card design shows), then flipped over one by one, game-show style.
        const toQ = slotQuat(c), downQ = toQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
        const fromQ = c.g.quaternion.clone(), from = hostHand.clone();
        tween(380, (p) => {
          if (my !== dealToken) return;
          c.g.position.lerpVectors(from, c.slot, p); c.g.position.y += Math.sin(p * Math.PI) * 0.18;
          const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (1 - p) * Math.PI * 2, 0));
          c.g.quaternion.slerpQuaternions(fromQ, downQ, p).multiply(spin);
        }, dealStart + i * 85).then(() => {
          if (my !== dealToken) return;
          c.g.quaternion.copy(downQ);
          return tween(240, (p) => {
            if (my !== dealToken) return;
            c.g.quaternion.slerpQuaternions(downQ, toQ, ease(p));
            c.g.position.copy(c.slot); c.g.position.y += Math.sin(p * Math.PI) * 0.05;
          }, 60 + i * 70).then(() => { if (my === dealToken) { c.g.quaternion.copy(toQ); c.g.position.copy(c.slot); } });
        });
      });
      Stage.gesture('point', 900);
      return new Promise((res) => setTimeout(() => {
        if (my !== dealToken) return res();
        dealt = true;
        (info.removed || []).forEach((k) => Stage.removeCard(k, true));
        res();
      }, dealStart + 3 * 85 + 380 + 60 + 3 * 70 + 240));
    },
    onCard(fn) { cardHandler = fn; },
    // Show a card-back design from the collection (backs.js).
    cardBack(id) { if (id !== backId) drawBack(id); },
    get walking() { return walking; },
    // The video wall behind the host: big text, a small line under it, and a mode ('logo', 'tension', 'party').
    wall(text, sub = '', mode = 'logo') { wallState.text = String(text || ''); wallState.sub = String(sub || '').toUpperCase(); wallState.mode = mode; if (mode !== 'party') bursts.length = 0; },
    // The lights drop and close in on your cards while you wait for the reveal.
    tension(on) { tensionWant = on ? 1 : 0; },
    celebrate() { launchConfetti(); Stage.wall('Perfect ten!', 'Absolutely unreal', 'party'); },
    // 'high' (bloom, shadows) or 'low' for slower phones.
    quality(level) {
      const high = level !== 'low';
      fx.bloom = high;
      if (high !== fx.shadows) { fx.shadows = high; renderer.shadowMap.enabled = high; spot.castShadow = high; lampLight.castShadow = high; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
    },
    // Fly in from high above the studio (opening titles).
    swoop() { if (seated || reduceMotion()) return; camPos.set(camBase.pos.x + 1.5, camBase.pos.y + 3.2, camBase.pos.z + 7); camLook.copy(camBase.look); },
    // Where card i is on screen (used by tests and the tutorial).
    cardScreen(i) { const v = cards[i].g.getWorldPosition(new THREE.Vector3()).project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; },
    removeCard(k, instant) {
      const c = cards[k];
      if (!c || c.removed) return;
      c.removed = true;
      if (selected === k) selected = -1;
      const y0 = c.g.position.y;
      tween(instant ? 1 : 420, (p) => { c.frontMat.opacity = 1 - p * 0.8; c.g.position.y = y0 - p * 0.12; });
    },
    // Pick a card up to look at it (k), or put it back down (-1).
    select(k) {
      if (!dealt) return;
      const prev = selected;
      selected = k;
      if (prev >= 0 && prev !== k) moveCard(cards[prev], cards[prev].slot, slotQuat(cards[prev]), 260);
      if (k < 0) { handHome(hands.R); return; }
      // You lift the card up off the felt and tip it towards you: the question stays in view above it.
      const c = cards[k], up = liftPose(c);
      const hand = c.slot.x < 0 && hands.L ? hands.L : hands.R;
      reach(hand, c.slot.clone().add(new THREE.Vector3(0, -0.04, 0.14)), 200).then(() => {
        if (selected !== k) return handHome(hand);
        moveCard(c, up.pos, up.quat, 300, 0.03);
        reach(hand, up.pos.clone().add(new THREE.Vector3(hand.sd * 0.1, -0.12, 0.06)), 300);
      });
    },
    // After answering: the card you played goes down, the right one glows green, a wrong one red.
    reveal(correct, picked) {
      if (picked !== correct) jolt = 1; // you flinch
      dealt = false;
      if (picked >= 0) { const up = liftPose(cards[picked], 0.45); moveCard(cards[picked], up.pos, up.quat, 300, 0.04); }
      handHome(hands.L); handHome(hands.R);
      cards.forEach((c, i) => {
        if (i !== picked && i !== correct) c.frontMat.opacity = 0.45;
        if (i === correct) { c.glowMat.color.copy(GREEN); c.glowMat.opacity = 0.7; if (i !== picked) moveCard(c, c.slot.clone().add(new THREE.Vector3(0, 0.08, 0.05)), slotQuat(c), 300); }
        else if (i === picked) { c.glowMat.color.copy(RED); c.glowMat.opacity = 0.7; }
      });
      if (boardInfo) drawBoard(boardInfo, { ok: picked === correct, answer: cards[correct] ? cards[correct].text : '' });
    },
    clearCards(instant) {
      const my = ++dealToken; // a new deal cancels this clear-away, so it can't hide the new cards
      dealt = false; selected = -1;
      const back = new THREE.Vector3(0.35, 1.1, -1.0);
      cards.forEach((c, i) => {
        if (!c.g.visible) return;
        if (instant) { c.g.visible = false; return; }
        const from = c.g.position.clone();
        tween(260, (p) => { if (my !== dealToken) return; c.g.position.lerpVectors(from, back, p); c.g.position.y += Math.sin(p * Math.PI) * 0.1; }, i * 40)
          .then(() => { if (my === dealToken) { c.g.visible = false; c.glowMat.opacity = 0; } });
      });
      if (instant) board.visible = false;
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
