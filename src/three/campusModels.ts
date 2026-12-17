import * as THREE from 'three';

export type Campus3DItemId =
  | 'headphones'
  | 'backpack'
  | 'books'
  | 'laptop'
  | 'sneakers'
  | 'watch'
  | 'accessories';

export interface Campus3DItemMeta {
  id: Campus3DItemId;
  label: string;
  category: string;
  bgHex: string;
  accentHex: string;
  tagline: string;
  partsCount: number;
}

export const CAMPUS_3D_ITEMS: Campus3DItemMeta[] = [
  {
    id: 'headphones',
    label: 'Headphones',
    category: 'Electronics',
    bgHex: '#76BFFF',
    accentHex: '#FF719C',
    tagline: 'Studio ANC · Dorm Quiet Mode',
    partsCount: 8,
  },
  {
    id: 'backpack',
    label: 'Backpack',
    category: 'Fashion',
    bgHex: '#A78BFA',
    accentHex: '#FFD83D',
    tagline: '16" Studio Pack · Weatherproof',
    partsCount: 9,
  },
  {
    id: 'books',
    label: 'Books',
    category: 'Books',
    bgHex: '#FFD83D',
    accentHex: '#FF719C',
    tagline: 'Core Semesters + Pencil Kit',
    partsCount: 9,
  },
  {
    id: 'laptop',
    label: 'Laptop',
    category: 'Electronics',
    bgHex: '#FF719C',
    accentHex: '#76BFFF',
    tagline: 'CAD Ready · Verified Student Spec',
    partsCount: 7,
  },
  {
    id: 'sneakers',
    label: 'Sneakers',
    category: 'Sports',
    bgHex: '#78DCA0',
    accentHex: '#FF719C',
    tagline: 'Campus Sprint · Mint Edition',
    partsCount: 10,
  },
  {
    id: 'watch',
    label: 'Watch',
    category: 'Accessories',
    bgHex: '#FFD83D',
    accentHex: '#76BFFF',
    tagline: 'Chronograph · Studio Timepiece',
    partsCount: 8,
  },
  {
    id: 'accessories',
    label: 'Accessories',
    category: 'Accessories',
    bgHex: '#A78BFA',
    accentHex: '#78DCA0',
    tagline: 'Drafting Compass · Scale Ruler',
    partsCount: 8,
  },
];

export function mapCategoryTo3DItem(category?: string): Campus3DItemId {
  switch ((category || '').toLowerCase()) {
    case 'electronics':
      return 'headphones';
    case 'books':
      return 'books';
    case 'fashion':
      return 'backpack';
    case 'sports':
      return 'sneakers';
    case 'accessories':
      return 'watch';
    case 'furniture':
      return 'laptop';
    case 'essentials':
      return 'accessories';
    default:
      return 'headphones';
  }
}

function makeGlossy(color: string, roughness = 0.22, clearcoat = 0.85, metalness = 0.08) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness: 0.14,
  });
}

function makeSatin(color: string, roughness = 0.45, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
  });
}

function makeMetal(color: string, roughness = 0.24, metalness = 0.86) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
  });
}

function createLaptopScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8F5ED';
    ctx.fillRect(0, 0, 512, 320);

    // Drafting grid
    ctx.strokeStyle = 'rgba(32,32,32,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (let y = 0; y < 320; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Header bar
    ctx.fillStyle = '#202020';
    ctx.fillRect(20, 20, 472, 36);
    ctx.fillStyle = '#FFD83D';
    ctx.fillRect(32, 30, 16, 16);
    ctx.fillStyle = '#FF719C';
    ctx.fillRect(54, 30, 16, 16);
    ctx.fillStyle = '#78DCA0';
    ctx.fillRect(76, 30, 16, 16);
    ctx.fillStyle = '#F8F5ED';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('CAMPUSLOOP STUDIO 3D', 106, 44);

    // Sketch cards inside display
    const cards = [
      { x: 24, y: 74, w: 146, h: 196, color: '#76BFFF', label: 'AUDIO' },
      { x: 183, y: 74, w: 146, h: 196, color: '#FF719C', label: 'DESIGN' },
      { x: 342, y: 74, w: 146, h: 196, color: '#78DCA0', label: 'EXCHANGE' },
    ];
    cards.forEach((c) => {
      ctx.fillStyle = '#202020';
      ctx.fillRect(c.x + 5, c.y + 5, c.w, c.h);
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = '#202020';
      ctx.lineWidth = 3;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = '#F8F5ED';
      ctx.fillRect(c.x + 14, c.y + 18, c.w - 28, 96);
      ctx.strokeRect(c.x + 14, c.y + 18, c.w - 28, 96);
      ctx.fillStyle = '#202020';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(c.label, c.x + 16, c.y + 148);
      ctx.fillStyle = 'rgba(32,32,32,0.75)';
      ctx.fillRect(c.x + 16, c.y + 162, 86, 10);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWatchDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8F5ED';
    ctx.fillRect(0, 0, 256, 256);

    ctx.translate(128, 128);
    ctx.strokeStyle = '#202020';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inner = i % 3 === 0 ? 86 : 96;
      ctx.beginPath();
      ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * 108, Math.sin(a) * 108);
      ctx.stroke();
    }

    // Accent sub-ring
    ctx.fillStyle = '#76BFFF';
    ctx.beginPath();
    ctx.arc(0, 42, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#202020';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Watch hands
    ctx.strokeStyle = '#202020';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-34, -46);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(54, -22);
    ctx.stroke();

    ctx.strokeStyle = '#FF719C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, 16);
    ctx.lineTo(36, -68);
    ctx.stroke();

    ctx.fillStyle = '#FFD83D';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#202020';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHeadphones(): THREE.Group {
  const group = new THREE.Group();
  const blueShell = makeGlossy('#76BFFF', 0.16, 0.92, 0.05);
  const pinkPad = makeGlossy('#FF719C', 0.25, 0.72, 0.04);
  const inkCushion = makeSatin('#202020', 0.62, 0.02);
  const chrome = makeMetal('#E7E4DA', 0.18, 0.9);
  const accentRing = makeGlossy('#FFD83D', 0.2, 0.85, 0.15);

  // Main headband arch
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.11, 20, 48, Math.PI * 1.08),
    blueShell,
  );
  band.rotation.z = -Math.PI * 0.04;
  band.position.y = 0.25;
  group.add(band);

  // Soft top cushion pad under headband
  const headPad = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.08, 16, 36, Math.PI * 0.72),
    pinkPad,
  );
  headPad.rotation.z = Math.PI * 0.14;
  headPad.position.y = 0.25;
  group.add(headPad);

  [-1, 1].forEach((side) => {
    // Aluminum slider arm
    const slider = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.44, 16), chrome);
    slider.position.set(side * 1.05, 0.04, 0);
    slider.rotation.z = side * 0.08;
    group.add(slider);

    // Outer glossy ear cup dome
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.24, 32), blueShell);
    cup.rotation.z = side * (Math.PI / 2);
    cup.position.set(side * 1.02, -0.34, 0);
    group.add(cup);

    // Accent chrome rim ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 12, 32), accentRing);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 1.13, -0.34, 0);
    group.add(ring);

    // Plush ear cushion
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.14, 18, 32), inkCushion);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(side * 0.87, -0.34, 0);
    group.add(cushion);
  });

  group.rotation.y = 0.35;
  group.rotation.z = -0.06;
  return group;
}

function buildBackpack(): THREE.Group {
  const group = new THREE.Group();
  const purplePack = makeGlossy('#A78BFA', 0.26, 0.78, 0.05);
  const yellowAccent = makeGlossy('#FFD83D', 0.22, 0.88, 0.08);
  const inkTrim = makeSatin('#202020', 0.55, 0.05);
  const mintBottle = makeGlossy('#78DCA0', 0.18, 0.9, 0.08);
  const metalBuckle = makeMetal('#E5E7EB', 0.2, 0.9);

  // Main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.95, 0.86), purplePack);
  body.position.set(0, -0.05, 0);
  group.add(body);

  // Rounded top dome
  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.43, 1.54, 24, 1, false, 0, Math.PI),
    purplePack,
  );
  dome.rotation.z = Math.PI / 2;
  dome.rotation.x = -Math.PI / 2;
  dome.position.set(0, 0.92, 0);
  group.add(dome);

  // Front utility pouch
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.86, 0.28), yellowAccent);
  pouch.position.set(0, -0.38, 0.52);
  group.add(pouch);

  // Zipper trim bar
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.3), inkTrim);
  zipper.position.set(0, 0.04, 0.52);
  group.add(zipper);

  // Top haul loop
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 12, 24, Math.PI), inkTrim);
  handle.position.set(0, 1.32, -0.06);
  group.add(handle);

  // Twin vertical front straps + metallic buckles
  [-0.36, 0.36].forEach((x) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.06), inkTrim);
    strap.position.set(x, 0.22, 0.46);
    group.add(strap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), metalBuckle);
    buckle.position.set(x, -0.25, 0.67);
    group.add(buckle);
  });

  // Side water bottle pocket + mint flask
  const pocket = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.65, 20), inkTrim);
  pocket.position.set(0.88, -0.52, 0);
  group.add(pocket);

  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.92, 20), mintBottle);
  bottle.position.set(0.88, -0.18, 0);
  group.add(bottle);

  group.rotation.y = -0.36;
  return group;
}

function buildBooks(): THREE.Group {
  const group = new THREE.Group();
  const paper = makeSatin('#F8F5ED', 0.65, 0.0);
  const specs = [
    { y: -0.58, rot: -0.06, color: '#FF719C', w: 1.95, h: 0.36, d: 1.35 },
    { y: -0.2, rot: 0.1, color: '#76BFFF', w: 1.82, h: 0.32, d: 1.28 },
    { y: 0.15, rot: -0.04, color: '#FFD83D', w: 1.68, h: 0.3, d: 1.22 },
  ];

  specs.forEach((b) => {
    const book = new THREE.Group();
    const coverMat = makeGlossy(b.color, 0.24, 0.78, 0.04);

    // Paper pages core
    const pages = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.1, b.h - 0.06, b.d - 0.08), paper);
    pages.position.x = 0.03;
    book.add(pages);

    // Top & bottom hardcovers
    const topCover = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.045, b.d), coverMat);
    topCover.position.y = b.h / 2 - 0.022;
    book.add(topCover);

    const botCover = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.045, b.d), coverMat);
    botCover.position.y = -b.h / 2 + 0.022;
    book.add(botCover);

    // Spine
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.09, b.h, b.d), coverMat);
    spine.position.x = -b.w / 2 + 0.04;
    book.add(spine);

    book.position.y = b.y;
    book.rotation.y = b.rot;
    group.add(book);
  });

  // Drafting pencil balanced diagonally on top book
  const pencil = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 1.55, 6),
    makeGlossy('#FFD83D', 0.25, 0.7, 0.05),
  );
  shaft.rotation.z = Math.PI / 2;
  pencil.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.22, 6),
    makeSatin('#E9D5B5', 0.7, 0),
  );
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 0.88;
  pencil.add(tip);

  const lead = new THREE.Mesh(
    new THREE.ConeGeometry(0.024, 0.09, 6),
    makeSatin('#202020', 0.4, 0.1),
  );
  lead.rotation.z = -Math.PI / 2;
  lead.position.x = 0.96;
  pencil.add(lead);

  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.14, 14),
    makeGlossy('#FF719C', 0.35, 0.6, 0),
  );
  eraser.rotation.z = Math.PI / 2;
  eraser.position.x = -0.83;
  pencil.add(eraser);

  pencil.position.set(0.05, 0.38, 0.1);
  pencil.rotation.y = 0.38;
  group.add(pencil);

  group.rotation.y = 0.28;
  return group;
}

function buildLaptop(): THREE.Group {
  const group = new THREE.Group();
  const aluminum = makeMetal('#D9D7CE', 0.22, 0.82);
  const darkKey = makeSatin('#202020', 0.55, 0.08);
  const purpleStylus = makeGlossy('#A78BFA', 0.18, 0.9, 0.06);
  const screenTex = createLaptopScreenTexture();
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });

  // Unibody base
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 1.48), aluminum);
  base.position.set(0, -0.45, 0.22);
  group.add(base);

  // Keyboard well
  const keys = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.02, 0.72), darkKey);
  keys.position.set(0, -0.395, 0.05);
  group.add(keys);

  // Trackpad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.015, 0.44), makeMetal('#BFBDB4', 0.28, 0.7));
  pad.position.set(0, -0.396, 0.68);
  group.add(pad);

  // Hinge bar
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.68, 16), darkKey);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, -0.39, -0.5);
  group.add(hinge);

  // Open display assembly
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, -0.39, -0.5);
  lidGroup.rotation.x = -0.24;

  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 0.065), aluminum);
  lidShell.position.set(0, 0.69, 0);
  lidGroup.add(lidShell);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.28, 0.015), darkKey);
  bezel.position.set(0, 0.69, 0.036);
  lidGroup.add(bezel);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.16), screenMat);
  screen.position.set(0, 0.69, 0.046);
  lidGroup.add(screen);

  group.add(lidGroup);

  // Glossy Purple Studio Stylus floating beside keyboard
  const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1.18, 16), purpleStylus);
  stylus.rotation.x = Math.PI / 2;
  stylus.rotation.z = -0.22;
  stylus.position.set(1.28, -0.36, 0.3);
  group.add(stylus);

  group.rotation.y = -0.32;
  return group;
}

function buildSneakers(): THREE.Group {
  const group = new THREE.Group();
  const mintUpper = makeGlossy('#78DCA0', 0.25, 0.72, 0.04);
  const paperMidsole = makeGlossy('#F8F5ED', 0.22, 0.8, 0.02);
  const inkOutsole = makeSatin('#202020', 0.65, 0.02);
  const pinkTab = makeGlossy('#FF719C', 0.2, 0.86, 0.05);
  const yellowLace = makeGlossy('#FFD83D', 0.25, 0.75, 0.02);

  // Rubber tread outsole
  const outsole = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.96), inkOutsole);
  outsole.position.set(0, -0.52, 0);
  group.add(outsole);

  // Chunky paper midsole
  const midsole = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.28, 0.92), paperMidsole);
  midsole.position.set(0, -0.32, 0);
  group.add(midsole);

  // Heel quarter block
  const heelQuarter = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 0.84), mintUpper);
  heelQuarter.position.set(-0.46, 0.18, 0);
  group.add(heelQuarter);

  // Sculpted toe box
  const toeBox = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.96, 20), mintUpper);
  toeBox.rotation.z = Math.PI / 2;
  toeBox.scale.set(0.62, 1, 1.0);
  toeBox.position.set(0.54, -0.02, 0);
  group.add(toeBox);

  // Rounded toe cap
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), paperMidsole);
  toeCap.scale.set(1.05, 0.56, 1.0);
  toeCap.position.set(0.82, -0.06, 0);
  group.add(toeCap);

  // Padded ankle collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 14, 24), pinkTab);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.35, 1, 1);
  collar.position.set(-0.48, 0.56, 0);
  group.add(collar);

  // Signature pink heel loop
  const heelLoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.22), pinkTab);
  heelLoop.position.set(-1.05, 0.52, 0);
  heelLoop.rotation.z = 0.25;
  group.add(heelLoop);

  // 4 cross lace bars
  for (let i = 0; i < 4; i++) {
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.56, 12), yellowLace);
    lace.rotation.x = Math.PI / 2;
    lace.position.set(0.06 + i * 0.16, 0.25 - i * 0.035, 0);
    lace.rotation.z = -0.35;
    group.add(lace);
  }

  // Side accent stripe
  [-0.44, 0.44].forEach((z) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.04), pinkTab);
    stripe.position.set(-0.08, 0.02, z);
    stripe.rotation.z = 0.18;
    group.add(stripe);
  });

  group.rotation.y = -0.45;
  group.rotation.z = 0.08;
  return group;
}

function buildWatch(): THREE.Group {
  const group = new THREE.Group();
  const goldCase = makeGlossy('#FFD83D', 0.16, 0.92, 0.72);
  const inkStrap = makeSatin('#202020', 0.52, 0.05);
  const blueBuckle = makeGlossy('#76BFFF', 0.18, 0.9, 0.15);
  const dialTex = createWatchDialTexture();
  const dialMat = new THREE.MeshBasicMaterial({ map: dialTex });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    clearcoat: 1,
  });

  // Top & Bottom sculpted strap segments
  const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.05, 0.14), inkStrap);
  topStrap.position.set(0, 0.95, -0.06);
  topStrap.rotation.x = 0.28;
  group.add(topStrap);

  const botStrap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.05, 0.14), inkStrap);
  botStrap.position.set(0, -0.95, -0.06);
  botStrap.rotation.x = -0.28;
  group.add(botStrap);

  // Case drum
  const watchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.24, 36), goldCase);
  watchBody.rotation.x = Math.PI / 2;
  group.add(watchBody);

  // Chamfered bezel ring
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.075, 16, 36), goldCase);
  bezel.position.z = 0.1;
  group.add(bezel);

  // Custom graphic dial
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.56, 36), dialMat);
  dial.position.z = 0.125;
  group.add(dial);

  // Crystal lens
  const crystal = new THREE.Mesh(new THREE.CircleGeometry(0.57, 36), crystalMat);
  crystal.position.z = 0.145;
  group.add(crystal);

  // Side crown & pusher
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 16), blueBuckle);
  crown.rotation.z = Math.PI / 2;
  crown.position.set(0.72, 0, 0);
  group.add(crown);

  const keeper = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.2), blueBuckle);
  keeper.position.set(0, -1.18, -0.14);
  keeper.rotation.x = -0.28;
  group.add(keeper);

  group.rotation.y = 0.26;
  return group;
}

function buildAccessories(): THREE.Group {
  const group = new THREE.Group();
  const pinkMetal = makeGlossy('#FF719C', 0.2, 0.88, 0.22);
  const brass = makeMetal('#FFD83D', 0.22, 0.85);
  const purpleInk = makeGlossy('#A78BFA', 0.22, 0.85, 0.08);
  const mintAccent = makeGlossy('#78DCA0', 0.22, 0.85, 0.08);
  const steel = makeMetal('#202020', 0.3, 0.7);

  // Hinged Drafting Compass (V-shape)
  const compass = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), brass);
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0.92, 0);
  compass.add(head);

  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 16), steel);
  knob.position.set(0, 1.12, 0);
  compass.add(knob);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.75, 0.08), brass);
  legL.position.set(-0.32, 0.12, 0);
  legL.rotation.z = -0.34;
  compass.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.75, 0.08), brass);
  legR.position.set(0.32, 0.12, 0);
  legR.rotation.z = 0.34;
  compass.add(legR);

  const wheelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 12), steel);
  wheelBar.rotation.z = Math.PI / 2;
  wheelBar.position.set(0, 0.15, 0);
  compass.add(wheelBar);

  compass.position.set(-0.22, 0.05, 0.18);
  compass.rotation.z = 0.14;
  group.add(compass);

  // Architectural Scale Ruler (angled behind)
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.18), pinkMetal);
  ruler.position.set(0.55, -0.05, -0.15);
  ruler.rotation.z = -0.45;
  ruler.rotation.y = 0.3;
  group.add(ruler);

  // Studio Badge Clip / Eraser Cube
  const studioCube = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.22), mintAccent);
  studioCube.position.set(-0.78, -0.58, -0.1);
  studioCube.rotation.set(0.2, 0.4, -0.15);
  group.add(studioCube);

  // Fountain Pen cap accent
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 1.55, 16), purpleInk);
  pen.position.set(0.12, -0.48, 0.42);
  pen.rotation.z = Math.PI / 2 - 0.18;
  group.add(pen);

  group.rotation.y = 0.25;
  return group;
}

export function createCampus3DModel(id: Campus3DItemId): THREE.Group {
  switch (id) {
    case 'headphones':
      return buildHeadphones();
    case 'backpack':
      return buildBackpack();
    case 'books':
      return buildBooks();
    case 'laptop':
      return buildLaptop();
    case 'sneakers':
      return buildSneakers();
    case 'watch':
      return buildWatch();
    case 'accessories':
      return buildAccessories();
    default:
      return buildHeadphones();
  }
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial & { map?: THREE.Texture | null };
        if (std.map) std.map.dispose();
        m.dispose();
      });
    }
  });
}
