/**
 * Motore 3D Three.js r128 stile PS1 per il bosco, l'albero scavato,
 * le decorazioni Pokémon della tana, le lucine calde e l'illuminazione calibrata
 * (NoToneMapping + LinearEncoding + Lambert opaco per evitare sovraesposizione).
 */
window.RowletApp = window.RowletApp || {};

(function (app) {
  function makePixelTexture(size, drawFn) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createBarkTexture() {
    return makePixelTexture(32, (ctx, s) => {
      ctx.fillStyle = "#5B3B24";
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 2) {
        const shade = (x % 6 === 0) ? "#472C1A" : (x % 4 === 0 ? "#6C482E" : "#533520");
        ctx.fillStyle = shade;
        ctx.fillRect(x, 0, 2, s);
      }
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#3B2314" : "#7A5236";
        ctx.fillRect(Math.floor(Math.random() * s), Math.floor(Math.random() * s), 2, 4);
      }
    });
  }

  function createGrassTexture() {
    return makePixelTexture(32, (ctx, s) => {
      ctx.fillStyle = "#529143";
      ctx.fillRect(0, 0, s, s);
      const tones = ["#467E39", "#5DA14C", "#66AD52", "#3F7333"];
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = tones[i % tones.length];
        ctx.fillRect(Math.floor(Math.random() * s), Math.floor(Math.random() * s), 2, 2);
      }
    });
  }

  function createStrawTexture() {
    return makePixelTexture(32, (ctx, s) => {
      ctx.fillStyle = "#A97D38";
      ctx.fillRect(0, 0, s, s);
      const tones = ["#C29346", "#8F672B", "#D1A355", "#7B5621"];
      for (let i = 0; i < 85; i++) {
        ctx.fillStyle = tones[i % tones.length];
        const horizontal = i % 3 !== 0;
        ctx.fillRect(
          Math.floor(Math.random() * s),
          Math.floor(Math.random() * s),
          horizontal ? 5 : 2,
          horizontal ? 2 : 5
        );
      }
    });
  }

  function createSkyCanvasTexture(topHex, bottomHex) {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, topHex);
    g.addColorStop(1, bottomHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  // Piccola Poké Ball / Mega Ball low-poly
  function createPokeBall(isGreatBall) {
    const g = new THREE.Group();
    const topColor = isGreatBall ? 0x2B72C9 : 0xD63632;

    const topHalf = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: topColor, flatShading: true })
    );
    const botHalf = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xEDEAE4, flatShading: true })
    );
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.286, 0.286, 0.055, 10),
      new THREE.MeshLambertMaterial({ color: 0x1E1E22, flatShading: true })
    );
    const btnRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8),
      new THREE.MeshLambertMaterial({ color: 0x1E1E22, flatShading: true })
    );
    btnRing.rotation.x = Math.PI / 2;
    btnRing.position.z = 0.265;
    const btnCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.075, 8),
      new THREE.MeshLambertMaterial({ color: 0xF5F5F5, flatShading: true })
    );
    btnCore.rotation.x = Math.PI / 2;
    btnCore.position.z = 0.268;

    g.add(topHalf, botHalf, band, btnRing, btnCore);

    if (isGreatBall) {
      [-1, 1].forEach((side) => {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.075, 0.14, 0.22),
          new THREE.MeshLambertMaterial({ color: 0xE03B38, flatShading: true })
        );
        stripe.position.set(0.16 * side, 0.16, 0.09);
        stripe.rotation.z = side * -0.5;
        g.add(stripe);
      });
    }
    return g;
  }

  // Peluche Pikachu low-poly
  function createPikachuPlush() {
    const g = new THREE.Group();
    const yellow = new THREE.MeshLambertMaterial({ color: 0xF0C93C, flatShading: true });
    const brown = new THREE.MeshLambertMaterial({ color: 0x453022, flatShading: true });
    const red = new THREE.MeshLambertMaterial({ color: 0xE34C3E, flatShading: true });
    const dark = new THREE.MeshLambertMaterial({ color: 0x201818, flatShading: true });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 6), yellow);
    body.scale.set(1.0, 1.12, 0.85);
    body.position.y = 0.28;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 7, 6), yellow);
    head.position.y = 0.63;
    g.add(body, head);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 4), yellow);
      ear.position.set(0.15 * side, 0.90, -0.02);
      ear.rotation.z = side * -0.35;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 4), brown);
      tip.position.set(0.20 * side, 1.01, -0.02);
      tip.rotation.z = side * -0.35;

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 5, 4), red);
      cheek.position.set(0.15 * side, 0.59, 0.19);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), dark);
      eye.position.set(0.085 * side, 0.68, 0.22);
      g.add(ear, tip, cheek, eye);
    });

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.14), yellow);
    tail.position.set(-0.22, 0.38, -0.22);
    tail.rotation.set(-0.3, 0.3, 0.45);
    g.add(tail);
    return g;
  }

  // Peluche Sostituto (Substitute Doll)
  function createSubstitutePlush() {
    const g = new THREE.Group();
    const green = new THREE.MeshLambertMaterial({ color: 0x62A86C, flatShading: true });
    const belly = new THREE.MeshLambertMaterial({ color: 0xECE3C8, flatShading: true });
    const dark = new THREE.MeshLambertMaterial({ color: 0x1E261E, flatShading: true });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 5), green);
    body.position.y = 0.25;
    body.scale.set(1.0, 1.05, 0.92);
    const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), belly);
    tummy.position.set(0, 0.22, 0.13);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 5), green);
    head.position.set(0, 0.56, 0.04);
    head.scale.set(1.12, 0.9, 1.05);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.16), green);
    snout.position.set(0, 0.51, 0.24);
    g.add(body, tummy, head, snout);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.04), dark);
      eye.position.set(0.095 * side, 0.61, 0.22);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 3), green);
      ear.position.set(0.13 * side, 0.78, -0.02);
      ear.rotation.z = side * -0.25;
      g.add(eye, ear);
    });
    return g;
  }

  // Baccarancia (Oran Berry)
  function createOranBerry() {
    const g = new THREE.Group();
    const berry = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.17, 0),
      new THREE.MeshLambertMaterial({ color: 0x3D8BF2, flatShading: true })
    );
    berry.position.y = 0.16;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.025, 0.11, 4),
      new THREE.MeshLambertMaterial({ color: 0x5B3B24, flatShading: true })
    );
    stem.position.y = 0.34;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.18, 3),
      new THREE.MeshLambertMaterial({ color: 0x45A84E, flatShading: true })
    );
    leaf.position.set(0.08, 0.34, 0);
    leaf.rotation.z = -1.2;
    g.add(berry, stem, leaf);
    return g;
  }

  function createLowPolyTree(barkMat, leafMat, scale) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6), barkMat);
    trunk.position.y = 1.1;
    g.add(trunk);

    const tiers = [
      { r: 1.75, h: 2.3, y: 2.8 },
      { r: 1.38, h: 2.0, y: 4.1 },
      { r: 0.92, h: 1.6, y: 5.2 }
    ];
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), leafMat);
      cone.position.y = t.y;
      g.add(cone);
    });
    g.scale.setScalar(scale);
    return g;
  }

  app.createForestScene = function (canvas, initialConfig) {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance"
    });
    renderer.outputEncoding = THREE.LinearEncoding;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x9DC8EA, 18, 52);

    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 140);

    // Luci calibrate (anti-sovraesposizione!)
    const ambientLight = new THREE.AmbientLight(0xE8F0F8, 0.36);
    const sunKey = new THREE.DirectionalLight(0xFFF4DC, 0.62);
    sunKey.position.set(3.5, 5.5, 4.2);
    const fillBack = new THREE.DirectionalLight(0xB8D4EE, 0.18);
    fillBack.position.set(-3.5, 2.2, -3.0);
    const fairyLight = new THREE.PointLight(0xFFD492, 0.16, 8.0, 1.4);
    fairyLight.position.set(0, 2.6, 1.0);
    scene.add(ambientLight, sunKey, fillBack, fairyLight);

    // Sky dome + sole / luna / stelle
    const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(85, 16, 10), skyMat);
    scene.add(skyDome);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xFFF3B0, fog: false })
    );
    sunDisc.position.set(16, 22, -48);
    scene.add(sunDisc);

    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 12),
      new THREE.MeshBasicMaterial({ color: 0xDCE8FF, fog: false })
    );
    moonDisc.position.set(-14, 24, -48);
    scene.add(moonDisc);

    const starPos = [];
    for (let i = 0; i < 160; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 68;
      starPos.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 4,
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.7, transparent: true, opacity: 0, fog: false });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Terreno bosco
    const grassTex = createGrassTexture();
    grassTex.repeat.set(14, 14);
    const groundMat = new THREE.MeshLambertMaterial({ map: grassTex, flatShading: true });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 22), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    scene.add(ground);

    // Base collinetta dell'albero maestro
    const barkTex = createBarkTexture();
    barkTex.repeat.set(3, 3);
    const barkMat = new THREE.MeshLambertMaterial({ map: barkTex, flatShading: true });
    const barkInnerMat = new THREE.MeshLambertMaterial({ color: 0x362216, flatShading: true, side: THREE.DoubleSide });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x2E7037, flatShading: true });

    const rootMound = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 4.4, 0.7, 9),
      groundMat
    );
    rootMound.position.set(0, -0.35, -0.5);
    scene.add(rootMound);

    // -----------------------------------------------------------------------
    // Grande Albero Scavato (aperto sul fronte +Z, 210° chiusi dietro)
    // -----------------------------------------------------------------------
    const treeGroup = new THREE.Group();
    treeGroup.position.set(0, 0, -0.4);
    scene.add(treeGroup);

    // Parete cilindrica curva posteriore: lascia completamente libero +Z!
    const shellGeo = new THREE.CylinderGeometry(3.15, 3.45, 7.6, 12, 3, true, Math.PI * 0.42, Math.PI * 1.16);
    const shellMesh = new THREE.Mesh(shellGeo, barkInnerMat);
    shellMesh.position.y = 3.5;
    treeGroup.add(shellMesh);

    const outerShellGeo = new THREE.CylinderGeometry(3.38, 3.72, 7.6, 12, 3, true, Math.PI * 0.42, Math.PI * 1.16);
    const outerShell = new THREE.Mesh(outerShellGeo, barkMat);
    outerShell.position.y = 3.5;
    treeGroup.add(outerShell);

    // Due pilastri laterali (spalle dell'incavo) per incorniciare la tana
    [-1, 1].forEach((side) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 6.2, 6), barkMat);
      pillar.position.set(2.75 * side, 2.8, 0.68);
      pillar.rotation.z = side * -0.05;
      treeGroup.add(pillar);
    });

    // Architrave superiore e radici
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(6.1, 1.35, 1.45), barkMat);
    archTop.position.set(0, 5.2, 0.62);
    treeGroup.add(archTop);

    // Chioma alta dell'albero (fuori dal campo di Rowlet!)
    [
      { x: 0, y: 7.4, z: -0.6, r: 4.5 },
      { x: -3.2, y: 6.7, z: -0.2, r: 2.8 },
      { x: 3.3, y: 6.8, z: -0.1, r: 2.9 },
      { x: 0, y: 9.2, z: -0.8, r: 2.9 }
    ].forEach((c) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(c.r, 0), leafMat);
      puff.position.set(c.x, c.y, c.z);
      puff.scale.set(1.15, 0.62, 1.0);
      treeGroup.add(puff);
    });

    // -----------------------------------------------------------------------
    // Nido sporgente di paglia + pavimento interno tana
    // -----------------------------------------------------------------------
    const strawTex = createStrawTexture();
    strawTex.repeat.set(3, 3);
    const strawMat = new THREE.MeshLambertMaterial({ map: strawTex, flatShading: true });

    const nestFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.85, 0.42, 12), strawMat);
    nestFloor.position.set(0, -0.20, 0.35);
    scene.add(nestFloor);

    const nestRim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.34, 6, 14), strawMat);
    nestRim.rotation.x = Math.PI / 2;
    nestRim.position.set(0, 0.08, 0.35);
    nestRim.scale.set(1.05, 0.94, 0.85);
    scene.add(nestRim);

    // -----------------------------------------------------------------------
    // Decorazioni Pokémon nella tana
    // -----------------------------------------------------------------------
    const pokeBall = createPokeBall(false);
    pokeBall.position.set(-1.58, 0.25, 0.95);
    pokeBall.rotation.set(0.1, 0.55, -0.15);
    scene.add(pokeBall);

    const greatBall = createPokeBall(true);
    greatBall.position.set(1.62, 0.25, 0.88);
    greatBall.rotation.set(0.08, -0.6, 0.12);
    scene.add(greatBall);

    const pikachu = createPikachuPlush();
    pikachu.position.set(-1.58, 0.0, -0.68);
    pikachu.rotation.y = 0.58;
    pikachu.scale.setScalar(0.95);
    scene.add(pikachu);

    const substitute = createSubstitutePlush();
    substitute.position.set(1.60, 0.0, -0.72);
    substitute.rotation.y = -0.58;
    substitute.scale.setScalar(1.0);
    scene.add(substitute);

    const berry1 = createOranBerry();
    berry1.position.set(-1.05, 0.02, 1.48);
    scene.add(berry1);
    const berry2 = createOranBerry();
    berry2.position.set(1.08, 0.02, 1.52);
    berry2.scale.setScalar(0.84);
    scene.add(berry2);

    // -----------------------------------------------------------------------
    // Lucine calde (fairy lights) lungo due festoni nella cavità
    // -----------------------------------------------------------------------
    const fairyBulbs = [];
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x241B15 });
    const bulbGeo = new THREE.OctahedronGeometry(0.105, 0);
    const bulbPalette = [0xFFD56B, 0xFFAE70, 0xFFE8A3, 0x9DEEFF];

    const arcs = [
      { yBase: 4.15, sag: 0.72, z: 1.05, count: 9 },
      { yBase: 3.15, sag: 0.55, z: -0.35, count: 7 }
    ];
    arcs.forEach((arc, aIdx) => {
      const pts = [];
      for (let i = 0; i < arc.count; i++) {
        const t = i / (arc.count - 1);
        const x = THREE.MathUtils.lerp(-2.55, 2.55, t);
        const y = arc.yBase - Math.sin(t * Math.PI) * arc.sag;
        const z = arc.z + Math.cos((t - 0.5) * Math.PI) * 0.25;
        pts.push(new THREE.Vector3(x, y, z));

        const bMat = new THREE.MeshBasicMaterial({ color: bulbPalette[(i + aIdx) % bulbPalette.length] });
        const bulb = new THREE.Mesh(bulbGeo, bMat);
        bulb.position.set(x, y - 0.11, z);
        scene.add(bulb);
        fairyBulbs.push({ mesh: bulb, mat: bMat, phase: i * 0.8 + aIdx * 1.3 });
      }
      const wireCurve = new THREE.CatmullRomCurve3(pts);
      const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 14, 0.022, 4, false), wireMat);
      scene.add(wireMesh);
    });

    // -----------------------------------------------------------------------
    // Foresta attorno alla radura (fuori dalla visuale frontale!)
    // -----------------------------------------------------------------------
    const forestPositions = [
      [-8.5, -5.5, 1.15], [-12.0, 0.5, 1.3], [-9.2, 6.2, 1.05],
      [-5.5, -10.5, 1.25], [0.5, -12.5, 1.35], [6.8, -10.0, 1.18],
      [9.5, -4.8, 1.22], [11.8, 1.5, 1.12], [8.8, 6.8, 0.96],
      [-15.5, -10.5, 1.4], [14.5, -11.5, 1.35]
    ];
    forestPositions.forEach(([x, z, sc]) => {
      const tree = createLowPolyTree(barkMat, leafMat, sc);
      tree.position.set(x, -0.35, z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      scene.add(tree);
    });

    // Rocce e funghi decorativi
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x6F777E, flatShading: true });
    [[-4.6, 2.2, 0.55], [4.9, 1.9, 0.62], [-6.0, -1.5, 0.85], [5.8, -2.0, 0.72]].forEach(([x, z, r]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      rock.position.set(x, -0.18, z);
      rock.scale.set(1.2, 0.65, 1.0);
      scene.add(rock);
    });

    const shroomStemMat = new THREE.MeshLambertMaterial({ color: 0xEFE5D1, flatShading: true });
    const shroomCapMat = new THREE.MeshLambertMaterial({ color: 0xC93E36, flatShading: true });
    [[-3.6, 1.9], [-3.2, 2.3], [3.7, 2.1], [4.1, 1.6]].forEach(([x, z], i) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.28, 5), shroomStemMat);
      st.position.set(x, -0.22, z);
      const cp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 6), shroomCapMat);
      cp.position.set(x, -0.02, z);
      if (i % 2 === 1) {
        st.scale.setScalar(0.7);
        cp.scale.setScalar(0.7);
      }
      scene.add(st, cp);
    });

    // Nuvole low-poly lentissime
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xEEF4FA, transparent: true, opacity: 0.78 });
    const clouds = [];
    for (let i = 0; i < 6; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.BoxGeometry(2.6 - p * 0.4, 0.8, 1.4), cloudMat);
        puff.position.set((p - 1) * 1.4, p === 1 ? 0.35 : 0, 0);
        cg.add(puff);
      }
      cg.position.set((i - 2.5) * 12, 16 + (i % 3) * 2.5, -24 - (i % 2) * 8);
      scene.add(cg);
      clouds.push(cg);
    }

    // Lucciole notturne
    const ffCount = 28;
    const ffPositions = new Float32Array(ffCount * 3);
    const ffBase = [];
    for (let i = 0; i < ffCount; i++) {
      const bx = (Math.random() - 0.5) * 12;
      const by = 0.8 + Math.random() * 4.4;
      const bz = -1.5 + Math.random() * 5.2;
      ffBase.push([bx, by, bz, Math.random() * Math.PI * 2]);
      ffPositions[i * 3] = bx;
      ffPositions[i * 3 + 1] = by;
      ffPositions[i * 3 + 2] = bz;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPositions, 3));
    const ffMat = new THREE.PointsMaterial({ color: 0xFFE873, size: 0.22, transparent: true, opacity: 0 });
    const fireflies = new THREE.Points(ffGeo, ffMat);
    scene.add(fireflies);

    // -----------------------------------------------------------------------
    // Modello Rowlet_PS1 al centro del nido
    // -----------------------------------------------------------------------
    const rowlet = app.createRowletModel();
    rowlet.root.position.set(0, 0.04, 0.35);
    scene.add(rowlet.root);

    // -----------------------------------------------------------------------
    // Controlli Orbit manuali (zero dipendenze esterne!)
    // -----------------------------------------------------------------------
    const orbit = {
      yaw: 0,
      pitch: 0.14,
      dist: 7.4,
      targetYaw: 0,
      targetPitch: 0.14,
      targetDist: 7.4,
      dragging: false,
      moved: false,
      lastX: 0,
      lastY: 0,
      shake: 0
    };
    const lookTarget = new THREE.Vector3(0, 1.48, 0.25);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let onRowletPoke = null;

    canvas.addEventListener("pointerdown", (e) => {
      orbit.dragging = true;
      orbit.moved = false;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
    });

    window.addEventListener("pointermove", (e) => {
      if (!orbit.dragging) return;
      const dx = e.clientX - orbit.lastX;
      const dy = e.clientY - orbit.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) orbit.moved = true;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;

      orbit.targetYaw = THREE.MathUtils.clamp(orbit.targetYaw - dx * 0.006, -1.08, 1.08);
      orbit.targetPitch = THREE.MathUtils.clamp(orbit.targetPitch + dy * 0.005, -0.05, 0.52);
    });

    window.addEventListener("pointerup", (e) => {
      if (!orbit.dragging) return;
      const wasClick = !orbit.moved;
      orbit.dragging = false;
      if (wasClick) {
        const rect = canvas.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(rowlet.hitbox, false);
        if (hits.length > 0) {
          rowlet.triggerPoke();
          if (typeof onRowletPoke === "function") onRowletPoke();
        }
      }
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      orbit.targetDist = THREE.MathUtils.clamp(orbit.targetDist + e.deltaY * 0.004, 4.6, 11.2);
    }, { passive: false });

    // -----------------------------------------------------------------------
    // Impostazioni dinamiche: orario, luminosità, risoluzione PS1, jitter
    // -----------------------------------------------------------------------
    let currentTimePreset = initialConfig.timePresets[initialConfig.app.defaultTimeOfDay];
    let brightness = initialConfig.app.defaultBrightness;
    let currentRes = initialConfig.app.defaultResolution;
    let jitterEnabled = initialConfig.app.defaultJitter;

    function applyLighting() {
      const p = currentTimePreset;
      ambientLight.color.set(p.ambientColor);
      ambientLight.intensity = p.ambientIntensity * brightness;

      sunKey.color.set(p.sunColor);
      sunKey.intensity = p.sunIntensity * brightness;
      sunKey.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);

      fillBack.color.set(p.fillColor);
      fillBack.intensity = p.fillIntensity * brightness;
      fillBack.position.set(p.fillPos[0], p.fillPos[1], p.fillPos[2]);

      fairyLight.color.set(p.fairyColor);
      fairyLight.intensity = p.fairyIntensity * brightness;
      fairyLight.distance = p.fairyDistance;

      groundMat.color.set(p.grassTint);
      leafMat.color.set(p.leafTint);

      scene.fog.color.set(p.fogColor);
      scene.fog.near = p.fogNear;
      scene.fog.far = p.fogFar;

      skyMat.map = createSkyCanvasTexture(p.skyTop, p.skyBottom);
      skyMat.needsUpdate = true;

      sunDisc.visible = !!p.showSun;
      moonDisc.visible = !!p.showMoon;
      starMat.opacity = p.starsOpacity;
      ffMat.opacity = p.firefliesOpacity;
      cloudMat.color.set(p.showMoon ? 0x394D78 : (p.label === "Tramonto" ? 0xF7B88E : 0xEEF4FA));
    }

    function setTimeOfDay(key, config) {
      if (!config.timePresets[key]) return;
      currentTimePreset = config.timePresets[key];
      applyLighting();
    }

    function setBrightness(val) {
      brightness = THREE.MathUtils.clamp(val, 0.6, 1.3);
      applyLighting();
    }

    function setResolution(resKey, config) {
      currentRes = resKey;
      resize(config);
    }

    function setJitter(enabled) {
      jitterEnabled = !!enabled;
      if (!enabled) {
        rowlet.root.position.set(0, 0.04, 0.35);
      }
    }

    function recenter() {
      orbit.targetYaw = 0;
      orbit.targetPitch = 0.14;
      orbit.targetDist = 7.4;
    }

    function triggerShake(amount) {
      orbit.shake = Math.max(orbit.shake, amount || 0.25);
    }

    function resize(config) {
      const w = canvas.parentElement.clientWidth || window.innerWidth;
      const h = canvas.parentElement.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const resInfo = config.resolutions[currentRes] || { height: 360 };
      if (!resInfo.height) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
      } else {
        renderer.setPixelRatio(1);
        const targetH = Math.min(resInfo.height, h);
        const targetW = Math.max(160, Math.round(targetH * (w / h)));
        renderer.setSize(targetW, targetH, false);
      }
    }

    // Proiezione coordinate testa Rowlet -> pixel schermo per Zzz / ! / ★
    const tmpVec = new THREE.Vector3();
    function getHeadScreenPos() {
      rowlet.getHeadWorldPosition(tmpVec);
      tmpVec.project(camera);
      const w = canvas.parentElement.clientWidth || window.innerWidth;
      const h = canvas.parentElement.clientHeight || window.innerHeight;
      return {
        x: (tmpVec.x * 0.5 + 0.5) * w,
        y: (-tmpVec.y * 0.5 + 0.5) * h
      };
    }

    function updateAndRender(dt, elapsed) {
      rowlet.update(dt, elapsed);

      // Tremolio PS1 discreto e sicuro (zero shader injection!)
      if (jitterEnabled) {
        const snap = 140;
        const jx = Math.round(Math.sin(elapsed * 29) * 0.008 * snap) / snap;
        const jy = Math.round(Math.cos(elapsed * 23) * 0.006 * snap) / snap;
        rowlet.root.position.set(jx, 0.04 + jy, 0.35);
      }

      // Smooth orbit + scossa camera se svegli Rowlet
      orbit.yaw = THREE.MathUtils.lerp(orbit.yaw, orbit.targetYaw, Math.min(1, dt * 8));
      orbit.pitch = THREE.MathUtils.lerp(orbit.pitch, orbit.targetPitch, Math.min(1, dt * 8));
      orbit.dist = THREE.MathUtils.lerp(orbit.dist, orbit.targetDist, Math.min(1, dt * 8));

      let sx = 0, sy = 0;
      if (orbit.shake > 0.001) {
        sx = (Math.random() - 0.5) * orbit.shake;
        sy = (Math.random() - 0.5) * orbit.shake;
        orbit.shake = Math.max(0, orbit.shake - dt * 0.85);
      }

      const cx = Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
      const cy = lookTarget.y + Math.sin(orbit.pitch) * orbit.dist;
      const cz = lookTarget.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
      camera.position.set(cx + sx, cy + sy, cz);
      camera.lookAt(lookTarget);

      // Pulsazione morbida lucine calde
      fairyBulbs.forEach((b) => {
        const flicker = 0.82 + Math.sin(elapsed * 3.1 + b.phase) * 0.18;
        b.mesh.scale.setScalar(0.86 + currentTimePreset.fairyEmissive * 0.24 * flicker);
      });

      // Deriva nuvole
      clouds.forEach((c, idx) => {
        c.position.x += dt * (0.28 + idx * 0.04);
        if (c.position.x > 38) c.position.x = -38;
      });

      // Movimento lucciole
      const posArr = fireflies.geometry.attributes.position.array;
      for (let i = 0; i < ffCount; i++) {
        const [bx, by, bz, ph] = ffBase[i];
        posArr[i * 3] = bx + Math.sin(elapsed * 0.7 + ph) * 0.55;
        posArr[i * 3 + 1] = by + Math.sin(elapsed * 1.15 + ph * 1.3) * 0.35;
        posArr[i * 3 + 2] = bz + Math.cos(elapsed * 0.65 + ph) * 0.45;
      }
      fireflies.geometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    }

    applyLighting();
    resize(initialConfig);

    return {
      rowlet,
      setTimeOfDay,
      setBrightness,
      setResolution,
      setJitter,
      recenter,
      triggerShake,
      resize,
      getHeadScreenPos,
      updateAndRender,
      setOnRowletPoke(fn) {
        onRowletPoke = fn;
      }
    };
  };
})(window.RowletApp);
