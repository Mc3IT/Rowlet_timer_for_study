/**
 * Modello 3D Rowlet_PS1 convertito fedelmente dallo script Blender dell'utente.
 * Coordinate: Blender (X, Y, Z) -> Three.js (X, Z, -Y), fronte verso +Z.
 * Materiali opachi flat-shaded stile PS1 (nessuna specularità).
 */
window.RowletApp = window.RowletApp || {};

(function (app) {
  function retroMat(hex, opts) {
    const options = opts || {};
    if (options.basic) {
      return new THREE.MeshBasicMaterial({
        color: hex,
        side: options.side || THREE.FrontSide
      });
    }
    return new THREE.MeshLambertMaterial({
      color: hex,
      flatShading: true,
      vertexColors: !!options.vertexColors,
      side: options.side || THREE.FrontSide
    });
  }

  // Z frontale esatta sulla superficie dell'ellissoide corpo
  const BODY_CY = 1.1;
  const BODY_RX = 1.05;
  const BODY_RY = 1.05;
  const BODY_RZ = 0.95;

  function bodyFrontZ(x, y) {
    const v = 1.0 - (x / BODY_RX) * (x / BODY_RX) - ((y - BODY_CY) / BODY_RY) * ((y - BODY_CY) / BODY_RY);
    return v > 0 ? BODY_RZ * Math.sqrt(v) : 0;
  }

  // Corpo low-poly 12×8 con vertexColors PER QUAD (evita tagli diagonali seghettati)
  function createBodyGeometry() {
    const wSeg = 12;
    const hSeg = 8;
    const geo = new THREE.SphereGeometry(1.0, wSeg, hSeg);
    geo.scale(BODY_RX, BODY_RY, BODY_RZ);

    const idx = geo.index.array;
    const pos = geo.attributes.position;

    const colBody = new THREE.Color(0xEEDAB2);
    const colBelly = new THREE.Color(0xFFF6E5);

    const outPositions = [];
    const outColors = [];

    function pushTri(i0, i1, i2, color) {
      const ids = [i0, i1, i2];
      for (let k = 0; k < 3; k++) {
        const vi = ids[k];
        outPositions.push(pos.getX(vi), pos.getY(vi), pos.getZ(vi));
        outColors.push(color.r, color.g, color.b);
      }
    }

    let cursor = 0;
    for (let iy = 0; iy < hSeg; iy++) {
      for (let ix = 0; ix < wSeg; ix++) {
        if (iy === 0 || iy === hSeg - 1) {
          // Calotta polare: 1 triangolo per segmento
          const a = idx[cursor], b = idx[cursor + 1], c = idx[cursor + 2];
          const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
          const color = cz > 0.22 ? colBelly : colBody;
          pushTri(a, b, c, color);
          cursor += 3;
        } else {
          // Fascia intermedia: 2 triangoli condividono lo stesso quad
          const a = idx[cursor], b = idx[cursor + 1], c = idx[cursor + 2];
          const d = idx[cursor + 3], e = idx[cursor + 4], f = idx[cursor + 5];
          const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c) + pos.getZ(d) + pos.getZ(e) + pos.getZ(f)) / 6;
          const color = cz > 0.18 ? colBelly : colBody;
          pushTri(a, b, c, color);
          pushTri(d, e, f, color);
          cursor += 6;
        }
      }
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(outPositions, 3));
    out.setAttribute("color", new THREE.Float32BufferAttribute(outColors, 3));
    out.computeVertexNormals();
    return out;
  }

  // Maschera facciale incurvata sopra l'ellissoide per zero compenetrazione
  function createFaceMaskGeometry() {
    const geo = new THREE.SphereGeometry(0.76, 8, 5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 0.96;
      let y = pos.getY(i) * 0.80;
      const zLocal = pos.getZ(i);
      const wy = y + 1.25;
      const surfaceZ = bodyFrontZ(x, wy);
      // Solo la calotta anteriore sporge leggermente sopra il corpo
      const zOffset = zLocal >= 0 ? 0.032 + zLocal * 0.038 : -0.02;
      pos.setXYZ(i, x, y, surfaceZ + zOffset);
    }
    const nonIdx = geo.toNonIndexed();
    nonIdx.computeVertexNormals();
    return nonIdx;
  }

  app.createRowletModel = function () {
    const root = new THREE.Group();
    root.name = "Rowlet_PS1";

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Palette fedele allo script Blender
    const matBody = retroMat(0xEEDAB2);
    const matBodyVC = retroMat(0xFFFFFF, { vertexColors: true });
    const matBelly = retroMat(0xFFF6E5);
    const matBeak = retroMat(0xFF8A24);
    const matBowtie = retroMat(0x3E9656);
    const matLeafAccent = retroMat(0x2C6E3D);
    const matEyeDark = retroMat(0x382823);
    const matEyePup = retroMat(0xFFFFFF, { basic: true });
    const matFeet = retroMat(0xFF8A24);
    const matWingIn = retroMat(0xD8BF95);

    // 1. Corpo (sfera low-poly con vertex colors per quad)
    const bodyMesh = new THREE.Mesh(createBodyGeometry(), matBodyVC);
    bodyMesh.name = "Rowlet_Body";
    bodyMesh.position.set(0, BODY_CY, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyPivot.add(bodyMesh);

    // 2. Maschera facciale incurvata (aderente senza clipping)
    const faceMesh = new THREE.Mesh(createFaceMaskGeometry(), matBelly);
    faceMesh.name = "Rowlet_FaceMask";
    faceMesh.position.set(0, 1.25, 0);
    faceMesh.receiveShadow = true;
    bodyPivot.add(faceMesh);

    // 3. Occhi esagonali + riflesso + palpebre sonno + sopracciglia arrabbiate
    const eyes = [];
    const eyelids = [];
    const angryBrows = [];

    [-1, 1].forEach((side) => {
      const ex = 0.28 * side;
      const ey = 1.35;
      const ez = bodyFrontZ(ex, ey) + 0.056;

      const eyeGroup = new THREE.Group();
      eyeGroup.name = side === 1 ? "Rowlet_EyeGroup_R" : "Rowlet_EyeGroup_L";
      eyeGroup.position.set(ex, ey, ez);

      // Orientamento tangente all'ellissoide del corpo
      const yaw = Math.atan2(ex / (BODY_RX * BODY_RX), ez / (BODY_RZ * BODY_RZ));
      const pitch = -Math.atan2((ey - BODY_CY) / (BODY_RY * BODY_RY), Math.sqrt((ex / (BODY_RX * BODY_RX)) ** 2 + (ez / (BODY_RZ * BODY_RZ)) ** 2));
      eyeGroup.rotation.set(pitch * 0.55, yaw * 0.85, THREE.MathUtils.degToRad(-8 * side));

      // Disco esagonale piatto con spessore PS1
      const eyeGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.032, 6);
      eyeGeo.rotateX(Math.PI / 2);
      const eyeMesh = new THREE.Mesh(eyeGeo, matEyeDark);
      eyeMesh.scale.set(0.90, 1.22, 1.0);
      eyeGroup.add(eyeMesh);

      // Pupilla quadrata (punto luce retrò)
      const pupilMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.068), matEyePup);
      pupilMesh.position.set(-0.042 * side, 0.068, 0.022);
      eyeGroup.add(pupilMesh);

      // Palpebra chiusa per sonno e battito ciglia
      const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.046, 0.036), matEyeDark);
      lidMesh.position.set(0, -0.01, 0.015);
      lidMesh.visible = false;
      eyeGroup.add(lidMesh);

      // Sopracciglio arrabbiato a V
      const browMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.056, 0.044), matLeafAccent);
      browMesh.position.set(0, 0.21, 0.026);
      browMesh.rotation.z = THREE.MathUtils.degToRad(26 * side);
      browMesh.visible = false;
      eyeGroup.add(browMesh);

      bodyPivot.add(eyeGroup);
      eyes.push(eyeGroup);
      eyelids.push(lidMesh);
      angryBrows.push(browMesh);
    });

    // 4. Becco (piramide 4 facce rivolta verso +Z e leggermente verso il basso)
    const beakZ = bodyFrontZ(0, 1.20) + 0.044;
    const beakGeo = new THREE.ConeGeometry(0.095, 0.25, 4);
    beakGeo.rotateY(Math.PI / 4);
    const beakMesh = new THREE.Mesh(beakGeo, matBeak);
    beakMesh.name = "Rowlet_Beak";
    beakMesh.position.set(0, 1.20, beakZ + 0.055);
    beakMesh.rotation.set(THREE.MathUtils.degToRad(108), 0, 0);
    beakMesh.scale.set(1.22, 1.32, 0.80);
    bodyPivot.add(beakMesh);

    // 5. Papillon di foglie (Bowtie)
    const bowCenterZ = bodyFrontZ(0, 0.85) + 0.038;
    const bowGroup = new THREE.Group();
    bowGroup.name = "Rowlet_Bowtie";
    bowGroup.position.set(0, 0.85, bowCenterZ);

    const leafL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), matBowtie);
    leafL.position.set(-0.17, 0.0, 0.0);
    leafL.rotation.set(THREE.MathUtils.degToRad(6), THREE.MathUtils.degToRad(18), THREE.MathUtils.degToRad(95));
    leafL.scale.set(1.0, 1.0, 0.42);
    bowGroup.add(leafL);

    const leafR = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), matBowtie);
    leafR.position.set(0.17, 0.0, 0.0);
    leafR.rotation.set(THREE.MathUtils.degToRad(6), THREE.MathUtils.degToRad(-18), THREE.MathUtils.degToRad(-95));
    leafR.scale.set(1.0, 1.0, 0.42);
    bowGroup.add(leafR);

    const leafKnot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 4, 3), matLeafAccent);
    leafKnot.position.set(0, 0, 0.025);
    leafKnot.scale.set(1.0, 0.82, 0.65);
    bowGroup.add(leafKnot);

    bodyPivot.add(bowGroup);

    // 6. Ali articolate con pivot alla spalla + inserto interno marrone
    const wings = [];
    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Group();
      shoulder.name = side === 1 ? "Rowlet_WingPivot_R" : "Rowlet_WingPivot_L";
      shoulder.position.set(0.95 * side, 1.32, -0.04);

      const outerWing = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.86, 4), matBody);
      outerWing.position.set(0.08 * side, -0.24, 0.0);
      outerWing.rotation.set(THREE.MathUtils.degToRad(12), 0, THREE.MathUtils.degToRad(160 * side));
      outerWing.scale.set(0.28, 1.0, 1.08);
      outerWing.castShadow = true;
      shoulder.add(outerWing);

      const innerWing = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.66, 3), matWingIn);
      innerWing.position.set(0.04 * side, -0.26, 0.01);
      innerWing.rotation.set(THREE.MathUtils.degToRad(12), 0, THREE.MathUtils.degToRad(160 * side));
      innerWing.scale.set(0.22, 1.0, 0.88);
      shoulder.add(innerWing);

      shoulder.userData.side = side;
      bodyPivot.add(shoulder);
      wings.push(shoulder);
    });

    // 7. Zampette e 3 artigli frontali appoggiati sulla paglia del nido (y = 0)
    const feet = [];
    [-1, 1].forEach((side) => {
      const footGroup = new THREE.Group();
      footGroup.name = side === 1 ? "Rowlet_Foot_R" : "Rowlet_Foot_L";
      footGroup.position.set(0.31 * side, 0.08, 0.16);
      footGroup.rotation.y = THREE.MathUtils.degToRad(14 * side);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.24), matFeet);
      base.position.set(0, 0.02, 0);
      footGroup.add(base);

      [-25, 0, 25].forEach((deg, idx) => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.16, 3), matFeet);
        claw.position.set((idx - 1) * 0.078, 0.01, 0.16);
        claw.rotation.set(THREE.MathUtils.degToRad(86), 0, THREE.MathUtils.degToRad(-deg));
        footGroup.add(claw);
      });

      root.add(footGroup);
      feet.push(footGroup);
    });

    // 8. Coda posteriore a foglia
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.40, 3), matBowtie);
    tail.name = "Rowlet_Tail";
    tail.position.set(0, 0.62, -0.84);
    tail.rotation.set(THREE.MathUtils.degToRad(-122), 0, 0);
    tail.scale.set(1.25, 1.0, 0.34);
    bodyPivot.add(tail);

    // Hitbox comoda per cliccare Rowlet
    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.set(0, 1.1, 0);
    hitbox.name = "Rowlet_Hitbox";
    root.add(hitbox);

    // Stato animazioni
    let mood = "awake";
    let blinkTimer = 2.6;
    let blinkLeft = 0;
    let pokeTime = 0;

    function applyEyeVisuals(closed) {
      eyes.forEach((grp, idx) => {
        const pupil = grp.children[1];
        const mainEye = grp.children[0];
        mainEye.visible = !closed;
        pupil.visible = !closed;
        eyelids[idx].visible = closed;
        angryBrows[idx].visible = mood === "angry";
      });
    }

    function setMood(newMood) {
      mood = newMood;
      if (mood === "sleeping") {
        applyEyeVisuals(true);
      } else {
        applyEyeVisuals(false);
      }
    }

    function triggerPoke() {
      pokeTime = 0.65;
    }

    function update(dt, elapsed) {
      if (pokeTime > 0) {
        pokeTime = Math.max(0, pokeTime - dt);
      }
      const pokeHop = pokeTime > 0 ? Math.sin((pokeTime / 0.65) * Math.PI) * 0.42 : 0;

      // Reset pose morbida
      bodyPivot.rotation.set(0, 0, 0);
      bodyPivot.position.set(0, 0, 0);
      bodyPivot.scale.set(1, 1, 1);

      if (mood === "awake") {
        // Respiro leggero e dondolio curioso
        bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.03 + pokeHop;
        bodyPivot.rotation.z = Math.sin(elapsed * 1.1) * 0.035;
        bodyPivot.rotation.y = Math.sin(elapsed * 0.55) * 0.14;
        const breathe = 1 + Math.sin(elapsed * 2.2) * 0.014;
        bodyPivot.scale.set(breathe, 1 / breathe, breathe);

        wings.forEach((w) => {
          const s = w.userData.side;
          const flap = pokeTime > 0 ? Math.sin(elapsed * 32) * 0.45 : Math.sin(elapsed * 2.2) * 0.06;
          w.rotation.z = s * (0.04 + flap);
        });

        // Battito ciglia
        blinkTimer -= dt;
        if (blinkTimer <= 0 && blinkLeft <= 0) {
          blinkLeft = 0.13;
          blinkTimer = 2.5 + Math.random() * 2.8;
        }
        if (blinkLeft > 0) {
          blinkLeft -= dt;
          applyEyeVisuals(true);
        } else {
          applyEyeVisuals(false);
        }
      } else if (mood === "sleeping") {
        // Respiro profondo e testa leggermente appoggiata
        const s = Math.sin(elapsed * 1.35);
        bodyPivot.position.y = s * 0.025 - 0.04 + pokeHop * 0.25;
        bodyPivot.rotation.x = 0.10 + s * 0.02;
        bodyPivot.rotation.z = 0.06;
        const breathe = 1 + s * 0.038;
        bodyPivot.scale.set(breathe, 1 - s * 0.025, breathe);
        wings.forEach((w) => {
          w.rotation.z = w.userData.side * -0.08;
        });
        applyEyeVisuals(true);
      } else if (mood === "angry") {
        // Scossa rapida, battito d'ali frenetico, sopracciglia a V
        bodyPivot.position.y = Math.abs(Math.sin(elapsed * 11)) * 0.22 + pokeHop * 0.3;
        bodyPivot.rotation.z = Math.sin(elapsed * 26) * 0.08;
        bodyPivot.rotation.y = Math.sin(elapsed * 18) * 0.12;
        wings.forEach((w) => {
          w.rotation.z = w.userData.side * (0.45 + Math.sin(elapsed * 28) * 0.38);
        });
        applyEyeVisuals(false);
      } else if (mood === "happy") {
        // Saltelli gioiosi e giravolta celebrativa
        bodyPivot.position.y = Math.abs(Math.sin(elapsed * 6.5)) * 0.34 + pokeHop * 0.3;
        bodyPivot.rotation.y = Math.sin(elapsed * 2.8) * 0.45;
        wings.forEach((w) => {
          w.rotation.z = w.userData.side * (0.55 + Math.sin(elapsed * 14) * 0.32);
        });
        applyEyeVisuals(false);
      }
    }

    // Per far proiettare facilmente i simboli Zzz / ! / ★ sopra la testa
    function getHeadWorldPosition(target) {
      target.set(0, 2.35, 0.2);
      return root.localToWorld(target);
    }

    return {
      root,
      hitbox,
      setMood,
      getMood: () => mood,
      triggerPoke,
      update,
      getHeadWorldPosition
    };
  };
})(window.RowletApp);
