import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const DEG = Math.PI / 180;
const AU2U = a => 34 * Math.pow(a, 0.7); // compressed distance scale (visual units per AU)

/* ------------------------------------------------------------------ */
/*  Body data — J2000 orbital elements (a in AU, angles in deg,        */
/*  period in days). Sizes are visual, not to scale.                   */
/* ------------------------------------------------------------------ */
const BODIES = [
  {
    name: 'Mercury', kind: 'planet', a: 0.387, e: 0.2056, i: 7.005, Omega: 48.331, varpi: 77.456, L0: 252.251,
    period: 87.969, size: 1.0, tilt: 0.03, rotHours: 1407.6, color: 0x9c8e82, type: 'rocky',
    palette: ['#8d8177', '#6e6259', '#a89a8d'],
    blurb: 'The smallest planet and closest to the Sun, Mercury races through a noticeably eccentric orbit every 88 days.',
    facts: { 'Distance': '0.39 AU', 'Year': '88 days', 'Day': '59 Earth days', 'Radius': '2,440 km', 'Moons': '0', 'Temp': '−173 to 427 °C' }
  },
  {
    name: 'Venus', kind: 'planet', a: 0.723, e: 0.0068, i: 3.395, Omega: 76.68, varpi: 131.564, L0: 181.98,
    period: 224.701, size: 1.5, tilt: 177.4, rotHours: -5832.5, color: 0xe6c98f, type: 'rocky',
    palette: ['#e8cf9a', '#d4b478', '#f2e0b4'],
    blurb: 'Wrapped in crushing clouds of CO₂, Venus is the hottest planet — and it spins backwards, slower than it orbits.',
    facts: { 'Distance': '0.72 AU', 'Year': '225 days', 'Day': '243 Earth days', 'Radius': '6,052 km', 'Moons': '0', 'Temp': '~465 °C' }
  },
  {
    name: 'Earth', kind: 'planet', a: 1.0, e: 0.0167, i: 0.0, Omega: 0.0, varpi: 102.937, L0: 100.464,
    period: 365.256, size: 1.6, tilt: 23.44, rotHours: 23.93, color: 0x5b8fd6, type: 'earth',
    palette: ['#2f5fa8', '#3f75c4', '#3f8f52'],
    blurb: 'Home. The only world known to harbour life, two-thirds covered by liquid water and shielded by a magnetic field.',
    facts: { 'Distance': '1.00 AU', 'Year': '365.25 days', 'Day': '23.9 hours', 'Radius': '6,371 km', 'Moons': '1', 'Temp': '~15 °C avg' }
  },
  {
    name: 'Mars', kind: 'planet', a: 1.524, e: 0.0934, i: 1.85, Omega: 49.558, varpi: 336.06, L0: 355.433,
    period: 686.98, size: 1.2, tilt: 25.19, rotHours: 24.62, color: 0xc1633f, type: 'rocky',
    palette: ['#b3542f', '#8f4023', '#d1795a'],
    blurb: 'The rust-red desert world, host to the tallest volcano in the solar system and the prime target for human exploration.',
    facts: { 'Distance': '1.52 AU', 'Year': '687 days', 'Day': '24.6 hours', 'Radius': '3,390 km', 'Moons': '2', 'Temp': '−63 °C avg' }
  },
  {
    name: 'Jupiter', kind: 'planet', a: 5.203, e: 0.0484, i: 1.303, Omega: 100.464, varpi: 14.331, L0: 34.396,
    period: 4332.59, size: 4.5, tilt: 3.13, rotHours: 9.93, color: 0xc9a97e, type: 'gas',
    palette: ['#c9a97e', '#a9825d', '#e3cfae', '#8f6b4a', '#d9b98d'],
    blurb: 'A gas giant more massive than all other planets combined, spinning so fast its day lasts under ten hours.',
    facts: { 'Distance': '5.20 AU', 'Year': '11.9 years', 'Day': '9.9 hours', 'Radius': '69,911 km', 'Moons': '95', 'Temp': '−108 °C' }
  },
  {
    name: 'Saturn', kind: 'planet', a: 9.537, e: 0.0542, i: 2.485, Omega: 113.665, varpi: 92.598, L0: 49.954,
    period: 10759.22, size: 3.9, tilt: 26.73, rotHours: 10.7, color: 0xd8c08a, type: 'gas', rings: true,
    palette: ['#d8c08a', '#c4a874', '#e8d4a6', '#ab8f60'],
    blurb: 'The ringed jewel of the solar system. Its icy rings span 280,000 km yet are, on average, only about ten metres thick.',
    facts: { 'Distance': '9.54 AU', 'Year': '29.4 years', 'Day': '10.7 hours', 'Radius': '58,232 km', 'Moons': '146', 'Temp': '−139 °C' }
  },
  {
    name: 'Uranus', kind: 'planet', a: 19.191, e: 0.0472, i: 0.773, Omega: 74.006, varpi: 170.964, L0: 313.238,
    period: 30688.5, size: 2.6, tilt: 97.77, rotHours: -17.24, color: 0x9bd4d6, type: 'gas',
    palette: ['#9bd4d6', '#7fbec2', '#b8e4e6'],
    blurb: 'An ice giant knocked onto its side — it rolls around the Sun with its poles pointed almost at the ecliptic.',
    facts: { 'Distance': '19.2 AU', 'Year': '84 years', 'Day': '17.2 hours', 'Radius': '25,362 km', 'Moons': '28', 'Temp': '−197 °C' }
  },
  {
    name: 'Neptune', kind: 'planet', a: 30.069, e: 0.0086, i: 1.77, Omega: 131.784, varpi: 44.971, L0: 304.88,
    period: 60182, size: 2.5, tilt: 28.32, rotHours: 16.11, color: 0x4666d1, type: 'gas',
    palette: ['#4666d1', '#3a55b0', '#5f7ee0'],
    blurb: 'The windiest world, where supersonic storms tear through deep-blue methane skies 4.5 billion km from the Sun.',
    facts: { 'Distance': '30.1 AU', 'Year': '165 years', 'Day': '16.1 hours', 'Radius': '24,622 km', 'Moons': '16', 'Temp': '−201 °C' }
  },
  {
    name: 'Pluto', kind: 'dwarf planet', a: 39.482, e: 0.2488, i: 17.16, Omega: 110.299, varpi: 224.07, L0: 238.93,
    period: 90560, size: 0.8, tilt: 122.5, rotHours: -153.3, color: 0xb8a88f, type: 'rocky',
    palette: ['#b8a88f', '#94836c', '#d6c7ad'],
    blurb: 'The famous dwarf planet on a steeply tilted, highly eccentric orbit that sometimes brings it inside Neptune’s.',
    facts: { 'Distance': '39.5 AU', 'Year': '248 years', 'Day': '6.4 Earth days', 'Radius': '1,188 km', 'Moons': '5', 'Temp': '−229 °C' }
  },
];

const SUN = {
  name: 'Sun', kind: 'star', size: 8, color: 0xffc457,
  blurb: 'A middle-aged G-type star containing 99.86% of the solar system’s mass. Every second it fuses 600 million tonnes of hydrogen.',
  facts: { 'Type': 'G2V star', 'Age': '4.6 byr', 'Radius': '696,340 km', 'Surface': '5,505 °C', 'Core': '15 M °C', 'Rotation': '~27 days' }
};

/* ------------------------------------------------------------------ */
/*  Renderer / scene / camera                                          */
/* ------------------------------------------------------------------ */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 20000);
camera.position.set(0, 150, 320);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxDistance = 2600;
controls.minDistance = 4;

scene.add(new THREE.AmbientLight(0x2a3448, 0.75));
const sunLight = new THREE.PointLight(0xfff4e0, 2.6, 0, 0);
scene.add(sunLight);

/* ------------------------------------------------------------------ */
/*  Procedural textures                                                */
/* ------------------------------------------------------------------ */
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function gasTexture(palette, seed = 1) {
  return canvasTexture(512, 256, (g, w, h) => {
    let s = seed;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = palette[0];
    g.fillRect(0, 0, w, h);
    let y = 0;
    while (y < h) {
      const bandH = 6 + rnd() * 26;
      const col = palette[Math.floor(rnd() * palette.length)];
      g.fillStyle = col;
      g.globalAlpha = 0.5 + rnd() * 0.5;
      const wob = rnd() * 6, ph = rnd() * Math.PI * 2;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 40 + ph) * wob);
      for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + bandH + Math.sin(x / 55 + ph) * wob);
      g.closePath();
      g.fill();
      y += bandH * 0.75;
    }
    // soft blur-ish overlay
    g.globalAlpha = 0.12;
    for (let i = 0; i < 40; i++) {
      g.fillStyle = palette[Math.floor(rnd() * palette.length)];
      const ex = rnd() * w, ey = rnd() * h, ew = 20 + rnd() * 90, eh = 3 + rnd() * 10;
      g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
}

function rockyTexture(palette, seed = 1) {
  return canvasTexture(512, 256, (g, w, h) => {
    let s = seed;
    const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    g.fillStyle = palette[0];
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = palette[Math.floor(rnd() * palette.length)];
      g.globalAlpha = 0.05 + rnd() * 0.25;
      const r = 1 + rnd() * rnd() * 22;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
}

function earthTexture() {
  return canvasTexture(512, 256, (g, w, h) => {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#20406e'); grad.addColorStop(0.5, '#2f5fa8'); grad.addColorStop(1, '#20406e');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // continents: clustered green-brown blobs
    for (let c = 0; c < 14; c++) {
      const cx = rnd() * w, cy = h * 0.15 + rnd() * h * 0.7;
      for (let i = 0; i < 90; i++) {
        g.fillStyle = rnd() > 0.35 ? '#3f8f52' : '#8a7a4d';
        g.globalAlpha = 0.5 + rnd() * 0.5;
        const a = rnd() * Math.PI * 2, d = rnd() * rnd() * 46;
        g.beginPath(); g.arc(cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d, 2 + rnd() * 7, 0, Math.PI * 2); g.fill();
      }
    }
    // polar caps
    g.globalAlpha = 0.9; g.fillStyle = '#e8f2fa';
    g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
    // clouds
    g.globalAlpha = 0.16; g.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 26, 2 + rnd() * 5, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
}

function glowTexture(inner, outer) {
  return canvasTexture(256, 256, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.25, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

function ringTexture() {
  return canvasTexture(512, 32, (g, w, h) => {
    let s = 3;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let x = 0; x < w; x++) {
      const t = x / w;
      let a = 0.15 + 0.75 * Math.pow(Math.sin(t * Math.PI), 0.5) * (0.55 + 0.45 * Math.sin(t * 40 + rnd()));
      if (t > 0.62 && t < 0.7) a *= 0.15; // Cassini division
      const shade = 190 + Math.floor(rnd() * 50);
      g.fillStyle = `rgba(${shade},${shade - 20},${shade - 55},${Math.max(0, Math.min(1, a))})`;
      g.fillRect(x, 0, 1, h);
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Starfield, milky way, nebulae                                      */
/* ------------------------------------------------------------------ */
function makeStars() {
  const group = new THREE.Group();
  const starColors = [[0.72, 0.8, 1], [1, 1, 1], [1, 0.92, 0.78], [1, 0.8, 0.62], [0.85, 0.88, 1]];

  function cloud(count, rMin, rMax, size, bright, band) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const bandTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05, 0, 0.35));
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      if (band) {
        // gaussian-ish spread around a great circle: the Milky Way
        const a = Math.random() * Math.PI * 2;
        const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.35;
        v.set(Math.cos(a), spread * 0.45, Math.sin(a)).normalize();
        v.applyQuaternion(bandTilt);
      } else {
        v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
      }
      const r = rMin + Math.random() * (rMax - rMin);
      pos[i * 3] = v.x * r; pos[i * 3 + 1] = v.y * r; pos[i * 3 + 2] = v.z * r;
      const c = starColors[Math.floor(Math.random() * starColors.length)];
      const b = bright * (0.35 + Math.random() * 0.65);
      col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size, vertexColors: true, sizeAttenuation: false,
      transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
    });
    group.add(new THREE.Points(geo, mat));
  }

  cloud(9000, 2600, 4200, 1.1, 0.55, false);   // faint background
  cloud(1600, 2400, 4000, 2.0, 1.0, false);    // bright foreground stars
  cloud(7000, 2800, 4200, 1.3, 0.5, true);     // milky way band

  // nebula sprites
  const nebCols = [['rgba(120,80,220,0.5)', 'rgba(60,30,140,0.18)'], ['rgba(60,160,220,0.45)', 'rgba(20,70,140,0.16)'], ['rgba(220,90,160,0.4)', 'rgba(120,30,90,0.14)']];
  for (let i = 0; i < 7; i++) {
    const [a, b] = nebCols[i % nebCols.length];
    const mat = new THREE.SpriteMaterial({
      map: glowTexture(a, b), blending: THREE.AdditiveBlending,
      depthWrite: false, transparent: true, opacity: 0.16
    });
    const sp = new THREE.Sprite(mat);
    const v = new THREE.Vector3(Math.random() * 2 - 1, (Math.random() * 2 - 1) * 0.7, Math.random() * 2 - 1).normalize().multiplyScalar(3600);
    sp.position.copy(v);
    sp.scale.setScalar(1400 + Math.random() * 1600);
    group.add(sp);
  }
  return group;
}
scene.add(makeStars());

/* ------------------------------------------------------------------ */
/*  Sun                                                                */
/* ------------------------------------------------------------------ */
const sunGroup = new THREE.Group();
const sunMesh = new THREE.Mesh(
  new THREE.IcosahedronGeometry(SUN.size, 4),
  new THREE.MeshBasicMaterial({ map: rockyTexture(['#ffb84d', '#ff9a2e', '#ffd98a', '#ff8321'], 11), color: 0xffdd99 })
);
sunGroup.add(sunMesh);

const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture('rgba(255,190,90,1)', 'rgba(255,120,30,0.35)'),
  blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
}));
sunGlow.scale.setScalar(SUN.size * 4.5);
sunGroup.add(sunGlow);

const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture('rgba(255,220,160,0.55)', 'rgba(255,150,60,0.12)'),
  blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7
}));
sunHalo.material.opacity = 0.4;
sunHalo.scale.setScalar(SUN.size * 11);
sunGroup.add(sunHalo);
scene.add(sunGroup);

/* ------------------------------------------------------------------ */
/*  Planets, orbits, moon, rings                                       */
/* ------------------------------------------------------------------ */
function solveKepler(M, e) {
  let E = M;
  for (let k = 0; k < 8; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

// position from orbital elements at d days since J2000 (three.js coords, Y up)
function orbitalPosition(el, d, out) {
  const n = (2 * Math.PI) / el.period;
  const M = (el.L0 - el.varpi) * DEG + n * d;
  const E = solveKepler(M % (2 * Math.PI), el.e);
  const aV = AU2U(el.a);
  const xp = aV * (Math.cos(E) - el.e);
  const yp = aV * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  const w = (el.varpi - el.Omega) * DEG, O = el.Omega * DEG, inc = el.i * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(inc), si = Math.sin(inc);
  const x = (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp;
  const y = (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp;
  const z = (sw * si) * xp + (cw * si) * yp;
  return out.set(x, z, -y);
}

function makeOrbitLine(el, color) {
  const pts = [];
  // offset d so the sweep starts at mean anomaly 0, then cover one full period
  const n = (2 * Math.PI) / el.period;
  const d0 = -((el.L0 - el.varpi) * DEG) / n;
  for (let k = 0; k <= 256; k++) {
    pts.push(orbitalPosition(el, d0 + (k / 256) * el.period, new THREE.Vector3()));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
  return new THREE.Line(geo, mat);
}

const orbitGroup = new THREE.Group();
scene.add(orbitGroup);

const planets = []; // { data, group, mesh, spinRad }
for (const p of BODIES) {
  const group = new THREE.Group();

  let map;
  if (p.type === 'gas') map = gasTexture(p.palette, p.name.length * 31 + 7);
  else if (p.type === 'earth') map = earthTexture();
  else map = rockyTexture(p.palette, p.name.length * 17 + 3);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(p.size, 48, 32),
    new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 })
  );
  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = p.tilt * DEG;
  tiltGroup.add(mesh);
  group.add(tiltGroup);

  if (p.rings) {
    const inner = p.size * 1.35, outer = p.size * 2.35;
    const ringGeo = new THREE.RingGeometry(inner, outer, 96, 1);
    // map ring texture radially
    const uv = ringGeo.attributes.uv, posA = ringGeo.attributes.position, v3 = new THREE.Vector3();
    for (let i = 0; i < uv.count; i++) {
      v3.fromBufferAttribute(posA, i);
      uv.setXY(i, (v3.length() - inner) / (outer - inner), 0.5);
    }
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      map: ringTexture(), side: THREE.DoubleSide, transparent: true, depthWrite: false
    }));
    ring.rotation.x = -Math.PI / 2;
    tiltGroup.add(ring);
  }

  scene.add(group);
  orbitGroup.add(makeOrbitLine(p, p.color));
  planets.push({ data: p, group, mesh, spinRad: (24 / p.rotHours) * 2 * Math.PI });
}

// Earth's moon
const earthEntry = planets.find(pl => pl.data.name === 'Earth');
const moonPivot = new THREE.Group();
moonPivot.rotation.x = 5.14 * DEG;
const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.45, 24, 16),
  new THREE.MeshStandardMaterial({ map: rockyTexture(['#9a9a9a', '#7c7c7c', '#b5b5b0'], 29), roughness: 1 })
);
moonMesh.position.x = 4.2;
moonPivot.add(moonMesh);
earthEntry.group.add(moonPivot);

/* ------------------------------------------------------------------ */
/*  Asteroid belt                                                      */
/* ------------------------------------------------------------------ */
const belt = (() => {
  const count = 3200;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = 2.1 + Math.random() * 1.25;
    const r = AU2U(a) * (0.98 + Math.random() * 0.04);
    const t = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(t) * r;
    pos[i * 3 + 1] = (Math.random() + Math.random() - 1) * 3.2;
    pos[i * 3 + 2] = Math.sin(t) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xa89a86, size: 2.1, sizeAttenuation: true, transparent: true, opacity: 0.6, depthWrite: false,
    map: glowTexture('rgba(255,240,220,1)', 'rgba(255,240,220,0.35)')
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  return pts;
})();

/* ------------------------------------------------------------------ */
/*  Post-processing                                                    */
/* ------------------------------------------------------------------ */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.75, 0.82);
composer.addPass(bloom);

/* ------------------------------------------------------------------ */
/*  Time state                                                         */
/* ------------------------------------------------------------------ */
const state = {
  simDays: Date.now() / 86400000 - 10957.5, // days since J2000, starting "now"
  daysPerSec: 1,
  playing: true,
  selected: null, // planet entry or 'sun' or null
};

const SPEED_MIN = 1 / 86400, SPEED_MAX = 1000;
const speedSlider = document.getElementById('speed');
function speedToSlider(dps) {
  return 1000 * (Math.log10(dps) - Math.log10(SPEED_MIN)) / (Math.log10(SPEED_MAX) - Math.log10(SPEED_MIN));
}
function sliderToSpeed(t) {
  return Math.pow(10, Math.log10(SPEED_MIN) + (t / 1000) * (Math.log10(SPEED_MAX) - Math.log10(SPEED_MIN)));
}
speedSlider.value = speedToSlider(state.daysPerSec);

function fmtSpeed(dps) {
  const secPerSec = dps * 86400;
  if (secPerSec < 1.5) return '1× · real time';
  if (secPerSec < 120) return `${secPerSec.toFixed(0)} sec/s`;
  const minPerSec = dps * 1440;
  if (minPerSec < 120) return `${minPerSec.toFixed(0)} min/s`;
  const hrPerSec = dps * 24;
  if (hrPerSec < 23.5) return `${hrPerSec.toFixed(1)} hr/s`;
  if (dps < 14) return `${dps.toFixed(1)} days/s`;
  if (dps < 61) return `${(dps / 7).toFixed(1)} weeks/s`;
  if (dps < 350) return `${(dps / 30.44).toFixed(1)} months/s`;
  return `${(dps / 365.25).toFixed(2)} years/s`;
}

const elDate = document.getElementById('sim-date');
const elClock = document.getElementById('sim-clock');
const elReadout = document.getElementById('speed-readout');
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

function updateClockHUD() {
  const date = new Date((state.simDays + 10957.5) * 86400000);
  elDate.textContent = dateFmt.format(date);
  elClock.textContent = timeFmt.format(date) + ' UTC';
  elReadout.textContent = state.playing ? fmtSpeed(state.daysPerSec) : 'Paused';
}

/* ------------------------------------------------------------------ */
/*  HUD wiring                                                         */
/* ------------------------------------------------------------------ */
const btnPlay = document.getElementById('btn-play');
const icPlay = document.getElementById('ic-play');
const icPause = document.getElementById('ic-pause');

function setPlaying(on) {
  state.playing = on;
  icPlay.style.display = on ? 'none' : 'block';
  icPause.style.display = on ? 'block' : 'none';
}
btnPlay.addEventListener('click', () => setPlaying(!state.playing));
addEventListener('keydown', e => {
  if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); setPlaying(!state.playing); }
  if (e.code === 'Escape') select(null);
});

const presetBtns = [...document.querySelectorAll('.presets button')];
function markPreset() {
  presetBtns.forEach(b => b.classList.toggle('active', Math.abs(Math.log10(+b.dataset.dps / state.daysPerSec)) < 0.02));
}
presetBtns.forEach(b => b.addEventListener('click', () => {
  state.daysPerSec = +b.dataset.dps;
  speedSlider.value = speedToSlider(state.daysPerSec);
  setPlaying(true);
  markPreset();
}));
speedSlider.addEventListener('input', () => {
  state.daysPerSec = sliderToSpeed(+speedSlider.value);
  markPreset();
});
markPreset();

// toggles
const orbitTgl = document.getElementById('tgl-orbits');
const labelTgl = document.getElementById('tgl-labels');
const beltTgl = document.getElementById('tgl-belt');
orbitTgl.addEventListener('click', () => { orbitGroup.visible = !orbitGroup.visible; orbitTgl.classList.toggle('active', orbitGroup.visible); });
beltTgl.addEventListener('click', () => { belt.visible = !belt.visible; beltTgl.classList.toggle('active', belt.visible); });

// labels
const labelLayer = document.getElementById('labels');
const labelEls = new Map(); // name -> el
function makeLabel(name, target) {
  const el = document.createElement('div');
  el.className = 'body-label';
  el.textContent = name;
  el.addEventListener('click', () => select(target));
  labelLayer.appendChild(el);
  labelEls.set(name, el);
  return el;
}
makeLabel('Sun', 'sun');
planets.forEach(pl => makeLabel(pl.data.name, pl));
labelTgl.addEventListener('click', () => {
  const on = labelLayer.style.display !== 'none';
  labelLayer.style.display = on ? 'none' : '';
  labelTgl.classList.toggle('active', !on);
});

// nav list
const navList = document.getElementById('nav-list');
const navItems = new Map();
function addNavItem(name, colorCss, target) {
  const b = document.createElement('button');
  b.className = 'nav-item';
  b.innerHTML = `<span class="dot" style="background:${colorCss};color:${colorCss}"></span>${name}`;
  b.addEventListener('click', () => select(target));
  navList.appendChild(b);
  navItems.set(name, b);
}
addNavItem('Sun', '#ffc457', 'sun');
planets.forEach(pl => addNavItem(pl.data.name, '#' + pl.data.color.toString(16).padStart(6, '0'), pl));
document.getElementById('btn-free').addEventListener('click', () => { select(null); goHome(); });

// info card
const infoEl = document.getElementById('info');
document.getElementById('info-close').addEventListener('click', () => select(null));

function showInfo(data, colorCss) {
  document.getElementById('info-name').textContent = data.name;
  document.getElementById('info-kind').textContent = data.kind;
  document.getElementById('info-blurb').textContent = data.blurb;
  document.getElementById('info-dot').style.background = colorCss;
  document.getElementById('info-dot').style.color = colorCss;
  const grid = document.getElementById('info-grid');
  grid.innerHTML = '';
  for (const [k, v] of Object.entries(data.facts)) {
    const d = document.createElement('div');
    d.className = 'stat';
    d.innerHTML = `<div class="k">${k}</div><div class="v">${v}</div>`;
    grid.appendChild(d);
  }
  infoEl.classList.remove('hidden');
}

/* ------------------------------------------------------------------ */
/*  Selection / camera flight                                          */
/* ------------------------------------------------------------------ */
const fly = { active: false, t: 0, fromPos: new THREE.Vector3(), fromTgt: new THREE.Vector3() };
const homeFly = { active: false, t: 0, fromPos: new THREE.Vector3(), fromTgt: new THREE.Vector3() };
const HOME_POS = new THREE.Vector3(0, 150, 320);
const tmpV = new THREE.Vector3();
const prevTarget = new THREE.Vector3();

function goHome() {
  homeFly.active = true;
  homeFly.t = 0;
  homeFly.fromPos.copy(camera.position);
  homeFly.fromTgt.copy(controls.target);
}

function targetPosition(sel, out) {
  if (sel === 'sun') return out.set(0, 0, 0);
  return sel.group.getWorldPosition(out);
}
function targetSize(sel) { return sel === 'sun' ? SUN.size : sel.data.size; }

function select(sel) {
  state.selected = sel;
  navItems.forEach((b, name) => {
    const active = sel && (sel === 'sun' ? name === 'Sun' : name === sel.data.name);
    b.classList.toggle('active', !!active);
  });
  labelEls.forEach((el, name) => {
    const active = sel && (sel === 'sun' ? name === 'Sun' : name === sel.data.name);
    el.classList.toggle('selected', !!active);
  });
  if (!sel) { infoEl.classList.add('hidden'); return; }

  const data = sel === 'sun' ? SUN : sel.data;
  const colorCss = sel === 'sun' ? '#ffc457' : '#' + sel.data.color.toString(16).padStart(6, '0');
  showInfo(data, colorCss);

  targetPosition(sel, tmpV);
  prevTarget.copy(tmpV);
  homeFly.active = false;
  fly.active = true;
  fly.t = 0;
  fly.fromPos.copy(camera.position);
  fly.fromTgt.copy(controls.target);
}

// click-to-select via raycast
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downXY = null;
canvas.addEventListener('pointerdown', e => { downXY = [e.clientX, e.clientY]; homeFly.active = false; });
canvas.addEventListener('pointerup', e => {
  if (!downXY) return;
  const moved = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]);
  downXY = null;
  if (moved > 5) return;
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const meshes = [sunMesh, ...planets.map(p => p.mesh)];
  const hits = raycaster.intersectObjects(meshes, false);
  if (!hits.length) return;
  const hit = hits[0].object;
  if (hit === sunMesh) select('sun');
  else select(planets.find(p => p.mesh === hit));
});

/* ------------------------------------------------------------------ */
/*  Main loop                                                          */
/* ------------------------------------------------------------------ */
const clock = new THREE.Clock();
const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
let hintTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (state.playing) state.simDays += state.daysPerSec * dt;
  const d = state.simDays;

  // planet positions & spin
  for (const pl of planets) {
    orbitalPosition(pl.data, d, pl.group.position);
    pl.mesh.rotation.y = (pl.spinRad * d) % (Math.PI * 2);
  }
  // moon
  moonPivot.rotation.y = ((2 * Math.PI) / 27.322) * d;
  // belt drifts at ~4.6yr average period
  belt.rotation.y = -((2 * Math.PI) / 1680) * d;
  // sun breathing glow
  sunGlow.material.opacity = 0.9 + Math.sin(performance.now() / 900) * 0.08;

  // return flight to the overview
  if (homeFly.active) {
    homeFly.t += dt / 1.4;
    const k = easeInOut(Math.min(homeFly.t, 1));
    camera.position.lerpVectors(homeFly.fromPos, HOME_POS, k);
    controls.target.lerpVectors(homeFly.fromTgt, new THREE.Vector3(0, 0, 0), k);
    if (homeFly.t >= 1) homeFly.active = false;
  }

  // camera follow / flight
  if (state.selected) {
    targetPosition(state.selected, tmpV);
    if (fly.active) {
      fly.t += dt / 1.4;
      const k = easeInOut(Math.min(fly.t, 1));
      const dist = targetSize(state.selected) * 7 + 4;
      let dir;
      if (state.selected === 'sun') {
        dir = fly.fromPos.clone().sub(tmpV);
        dir.y = Math.abs(dir.y) + dist * 0.25;
      } else {
        // arrive on the sunlit side, slightly above and to the side
        dir = tmpV.clone().multiplyScalar(-1).normalize();
        dir.add(new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(0.45));
        dir.y += 0.38;
      }
      dir.normalize();
      const goalPos = tmpV.clone().add(dir.multiplyScalar(dist));
      camera.position.lerpVectors(fly.fromPos, goalPos, k);
      controls.target.lerpVectors(fly.fromTgt, tmpV, k);
      if (fly.t >= 1) fly.active = false;
      prevTarget.copy(tmpV);
    } else {
      // keep relative offset while the body moves
      const delta = tmpV.clone().sub(prevTarget);
      camera.position.add(delta);
      controls.target.copy(tmpV);
      prevTarget.copy(tmpV);
    }
  }

  controls.update();
  updateClockHUD();
  updateLabels();

  hintTimer += dt;
  if (hintTimer > 10) document.getElementById('hint').classList.add('fade');

  composer.render();
}

const labelV = new THREE.Vector3();
function updateLabels() {
  if (labelLayer.style.display === 'none') return;
  labelEls.forEach((el, name) => {
    let size;
    if (name === 'Sun') { labelV.set(0, 0, 0); size = SUN.size; }
    else {
      const pl = planets.find(p => p.data.name === name);
      pl.group.getWorldPosition(labelV);
      size = pl.data.size;
    }
    labelV.y += size * 1.7;
    labelV.project(camera);
    const behind = labelV.z > 1;
    if (behind || Math.abs(labelV.x) > 1.05 || Math.abs(labelV.y) > 1.05) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    el.style.left = ((labelV.x * 0.5 + 0.5) * innerWidth) + 'px';
    el.style.top = ((-labelV.y * 0.5 + 0.5) * innerHeight) + 'px';
  });
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

updateClockHUD();
animate();
