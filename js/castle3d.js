/**
 * Realistic Interactive 3D Royal Fairytale Castle (Three.js + OrbitControls)
 * - Procedural PBR masonry, gilded roof-shingle, and inlaid marble textures
 * - PMREM environment baked directly from the twilight-sunset sky for real metallic reflections
 * - Architectural detail: crenellations, corbels, arched recessed windows, buttresses,
 *   turned bridge balusters, arched piers, organic layered trees & fluttering pennants
 * - Subtle carved wall inscription: "it's vani's day" on the front marble curtain walls
 * Click & drag (or touch-drag) to orbit 360°, scroll/pinch to zoom.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class RoyalCastle3D {
  constructor(container) {
    this.container = container;
    this.mounted = false;
    this.running = false;
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.hasInteracted = false;
    this.onFirstInteract = null;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.waterUniforms = null;
    this.starUniforms = null;
    this.fireflies = null;
    this.petals = [];
    this.flags = [];
    this.lanternSprites = [];

    this._onResize = () => this.resize();
  }

  mount() {
    if (this.mounted || !this.container) return;
    this.mounted = true;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x282042);
    this.scene.fog = new THREE.FogExp2(0x3a2b52, 0.0076);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 340);
    this.camera.position.set(0, 10.2, 39.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.target.set(0, 8.6, -2.5);
    this.controls.minDistance = 10;
    this.controls.maxDistance = 64;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.482;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.28;
    this.controls.enablePan = false;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.controls.autoRotate = false;
      if (!this.hasInteracted) {
        this.hasInteracted = true;
        this.onFirstInteract?.();
      }
    });

    this.textures = this._createProceduralTextures();
    this._buildSkyAndEnvironment();
    this._buildLighting();
    this._buildWater();
    this._buildCastle();
    this._buildTerraceAndBridge();
    this._buildTreesAndMist();
    this._buildParticles();

    window.addEventListener('resize', this._onResize, { passive: true });
  }

  start() {
    if (!this.mounted) this.mount();
    if (this.running) return;
    this.running = true;
    this.clock.start();
    const loop = () => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(loop);
      this._update();
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resetView() {
    if (!this.camera || !this.controls) return;
    this.camera.position.set(0, 10.2, 39.5);
    this.controls.target.set(0, 8.6, -2.5);
    this.controls.autoRotate = true;
    this.controls.update();
  }

  resize() {
    if (!this.renderer || !this.camera || !this.container) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  _glowTexture(inner, mid) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, inner);
    g.addColorStop(0.4, mid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  /**
   * Generates crisp procedural PBR stone masonry, gilded roof shingles, marble paving,
   * and engraved wall inscription textures — zero external network requests.
   */
  _createProceduralTextures() {
    // 1. Carved Limestone / Ivory Marble Ashlar Blocks (color + bump)
    const makeStone = (baseRGB, tintRGB, repeatX, repeatY) => {
      const colC = document.createElement('canvas');
      const bmpC = document.createElement('canvas');
      colC.width = colC.height = 512;
      bmpC.width = bmpC.height = 512;
      const cx = colC.getContext('2d');
      const bx = bmpC.getContext('2d');

      cx.fillStyle = `rgb(${baseRGB})`;
      cx.fillRect(0, 0, 512, 512);
      bx.fillStyle = '#c8c8c8';
      bx.fillRect(0, 0, 512, 512);

      const rows = 12;
      const rowH = 512 / rows;
      const cols = 6;
      const colW = 512 / cols;

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let k = -1; k <= cols; k++) {
          const x = k * colW + offset;
          const y = r * rowH;
          const v = Math.sin(r * 19.3 + k * 41.7) * 0.5 + 0.5;
          const shade = 0.91 + v * 0.14;
          const [br, bg, bb] = baseRGB.split(',').map(Number);
          const [tr, tg, tb] = tintRGB.split(',').map(Number);
          const mix = v * 0.28;
          cx.fillStyle = `rgb(${Math.round((br * (1 - mix) + tr * mix) * shade)},${Math.round((bg * (1 - mix) + tg * mix) * shade)},${Math.round((bb * (1 - mix) + tb * mix) * shade)})`;
          cx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

          const bv = Math.round(180 + v * 58);
          bx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

          // Recessed mortar seam
          cx.strokeStyle = 'rgba(110, 92, 82, 0.26)';
          cx.lineWidth = 2.4;
          cx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
          bx.strokeStyle = '#5a5a5a';
          bx.lineWidth = 3;
          bx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
        }
      }

      // Fine mineral speckle weathering
      for (let i = 0; i < 2400; i++) {
        const sx = Math.random() * 512;
        const sy = Math.random() * 512;
        const dark = Math.random() > 0.5;
        cx.fillStyle = dark ? 'rgba(90,74,66,0.06)' : 'rgba(255,250,242,0.09)';
        cx.fillRect(sx, sy, 2, 2);
        bx.fillStyle = dark ? 'rgba(120,120,120,0.22)' : 'rgba(240,240,240,0.22)';
        bx.fillRect(sx, sy, 2, 2);
      }

      const map = new THREE.CanvasTexture(colC);
      const bump = new THREE.CanvasTexture(bmpC);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeatX, repeatY);
      bump.repeat.set(repeatX, repeatY);
      return { map, bump };
    };

    // 2. Scalloped Gilded Gold Roof Shingles (color + bump)
    const makeGoldRoof = (repeatX, repeatY) => {
      const colC = document.createElement('canvas');
      const bmpC = document.createElement('canvas');
      colC.width = colC.height = 256;
      bmpC.width = bmpC.height = 256;
      const cx = colC.getContext('2d');
      const bx = bmpC.getContext('2d');

      cx.fillStyle = '#c8962e';
      cx.fillRect(0, 0, 256, 256);
      bx.fillStyle = '#707070';
      bx.fillRect(0, 0, 256, 256);

      const rows = 10;
      const cols = 10;
      const rw = 256 / cols;
      const rh = 256 / rows;
      for (let r = 0; r <= rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let k = -1; k <= cols; k++) {
          const x = k * rw + off;
          const y = r * rh;
          const v = Math.sin(r * 13.7 + k * 27.3) * 0.5 + 0.5;
          const g = cx.createLinearGradient(x, y, x, y + rh);
          g.addColorStop(0, `rgb(${Math.round(212 + v * 28)},${Math.round(162 + v * 30)},${Math.round(62 + v * 22)})`);
          g.addColorStop(0.55, `rgb(${Math.round(244 + v * 11)},${Math.round(206 + v * 20)},${Math.round(108 + v * 26)})`);
          g.addColorStop(1, `rgb(${Math.round(168 + v * 20)},${Math.round(120 + v * 16)},${Math.round(42 + v * 12)})`);
          cx.fillStyle = g;
          cx.beginPath();
          cx.arc(x + rw / 2, y + rh * 0.45, rw * 0.54, 0, Math.PI, false);
          cx.lineTo(x, y);
          cx.closePath();
          cx.fill();
          cx.strokeStyle = 'rgba(110, 72, 18, 0.45)';
          cx.lineWidth = 1.2;
          cx.stroke();

          bx.fillStyle = `rgb(${Math.round(165 + v * 70)},${Math.round(165 + v * 70)},${Math.round(165 + v * 70)})`;
          bx.beginPath();
          bx.arc(x + rw / 2, y + rh * 0.45, rw * 0.52, 0, Math.PI, false);
          bx.lineTo(x, y);
          bx.closePath();
          bx.fill();
        }
      }
      const map = new THREE.CanvasTexture(colC);
      const bump = new THREE.CanvasTexture(bmpC);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeatX, repeatY);
      bump.repeat.set(repeatX, repeatY);
      return { map, bump };
    };

    // 3. Inlaid Cream Marble Bridge Paving
    const makePaving = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#efe5d7';
      ctx.fillRect(0, 0, 512, 512);
      const s = 64;
      for (let y = 0; y < 512; y += s) {
        for (let x = 0; x < 512; x += s) {
          const alt = ((x / s) + (y / s)) % 2 === 0;
          ctx.fillStyle = alt ? '#f5ede2' : '#e6d9c7';
          ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
          ctx.strokeStyle = 'rgba(186, 152, 92, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
        }
      }
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(2, 6);
      return map;
    };

    // 4. Bold, high-contrast readable royal plaque: "IT'S VANI'S PLACE"
    const makeInscription = () => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 192;
      const ctx = c.getContext('2d');

      // Warm cream-gold carved stone plaque backing for instant readability against every wall
      const bg = ctx.createLinearGradient(0, 0, 0, 192);
      bg.addColorStop(0, '#fdf6e6');
      bg.addColorStop(0.5, '#f4e4c2');
      bg.addColorStop(1, '#e8cfa0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1024, 192);

      // Ornate double antique-gold & dark bronze border
      ctx.strokeStyle = '#6f4714';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 1004, 172);
      ctx.strokeStyle = '#c89638';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, 976, 144);

      // Crisp bold uppercase lettering readable from every distance & orbit angle
      ctx.font = '900 78px "Cinzel", Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Subtle bevel highlight + dark espresso-bronze ink for maximum contrast
      ctx.fillStyle = 'rgba(255, 250, 232, 0.9)';
      ctx.fillText("IT'S VANI'S PLACE", 512, 101);
      ctx.strokeStyle = '#2d1908';
      ctx.lineWidth = 3;
      ctx.strokeText("IT'S VANI'S PLACE", 512, 97);
      ctx.fillStyle = '#381e08';
      ctx.fillText("IT'S VANI'S PLACE", 512, 97);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    };

    return {
      ivoryStone: makeStone('238,228,216', '214,198,186', 2, 2),
      blushStone: makeStone('232,208,208', '208,182,190', 2, 2),
      goldRoof: makeGoldRoof(4, 2),
      paving: makePaving(),
      inscription: makeInscription(),
    };
  }

  _buildSkyAndEnvironment() {
    const skyGeo = new THREE.SphereGeometry(185, 36, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {},
      vertexShader: `varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 zenith = vec3(0.12, 0.16, 0.34);
          vec3 mid = vec3(0.48, 0.40, 0.60);
          vec3 horizon = vec3(0.95, 0.78, 0.73);
          vec3 warmSide = vec3(1.0, 0.88, 0.72);
          vec3 col = mix(horizon, mid, smoothstep(0.46, 0.72, h));
          col = mix(col, zenith, smoothstep(0.68, 0.98, h));
          float sunGlow = pow(max(0.0, dot(dir, normalize(vec3(-0.72, 0.18, -0.58)))), 5.0);
          col = mix(col, warmSide, sunGlow * 0.72);
          float lowHaze = smoothstep(0.52, 0.42, h);
          col = mix(col, vec3(0.84, 0.71, 0.72), lowHaze * 0.36);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(skyMesh);

    // Bake realistic twilight-sunset PMREM environment map directly from the sky shader!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), skyMat));
    this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();

    // Subtle twinkling stars high in the sky
    const starPos = [];
    const starPh = [];
    for (let i = 0; i < 1600; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(155);
      v.y = Math.abs(v.y) * 0.86 + 24;
      starPos.push(v.x, v.y, v.z);
      starPh.push(Math.random() * Math.PI * 2);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    sg.setAttribute('aPhase', new THREE.Float32BufferAttribute(starPh, 1));
    this.starUniforms = { uTime: { value: 0 } };
    this.scene.add(new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `attribute float aPhase; uniform float uTime; varying float vTw;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vTw = 0.35 + 0.65 * sin(uTime * 1.4 + aPhase);
          gl_PointSize = 1.4 + vTw * 1.9;
        }`,
      fragmentShader: `varying float vTw;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vec3(1.0, 0.96, 0.9), smoothstep(0.5, 0.0, d) * vTw * 0.82);
        }`,
    })));

    // Pale luminous moon
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(4.0, 48),
      new THREE.MeshBasicMaterial({ color: 0xfff5e0, fog: false })
    );
    moon.position.set(58, 52, -108);
    moon.lookAt(0, 0, 0);
    this.scene.add(moon);

    const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this._glowTexture('rgba(255,244,214,0.45)', 'rgba(220,190,235,0.16)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonHalo.position.set(58, 52, -110);
    moonHalo.scale.set(28, 28, 1);
    this.scene.add(moonHalo);
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0xf6d8e8, 0x4b3b5a, 0.85);
    this.scene.add(hemi);

    // Warm golden-hour directional sunlight carving real architectural shadows
    const sun = new THREE.DirectionalLight(0xffe0b2, 1.85);
    sun.position.set(-46, 36, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 145;
    const d = 40;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);

    // Subtle cool twilight fill from the opposite side
    const rim = new THREE.DirectionalLight(0xb2c2f5, 0.72);
    rim.position.set(44, 24, -30);
    this.scene.add(rim);

    // Warm candlelit entrance glow spilling across the bridge
    const gateLight = new THREE.PointLight(0xffcb78, 22, 30, 1.4);
    gateLight.position.set(0, 3.8, 5.2);
    this.scene.add(gateLight);
  }

  _buildWater() {
    this.waterUniforms = { uTime: { value: 0 } };
    const waterGeo = new THREE.CircleGeometry(140, 80);
    const waterMat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      vertexShader: `varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `uniform float uTime; varying vec3 vWorld;
        void main() {
          float r = length(vWorld.xz);
          float w1 = sin(vWorld.x * 0.42 + uTime * 0.9) * cos(vWorld.z * 0.55 - uTime * 0.7);
          float w2 = sin(r * 1.1 - uTime * 1.25) * 0.5 + 0.5;
          float micro = sin(vWorld.x * 1.9 - uTime * 1.4) * sin(vWorld.z * 2.1 + uTime * 1.1) * 0.5 + 0.5;
          vec3 deepCol = vec3(0.16, 0.16, 0.29);
          vec3 skyReflect = vec3(0.66, 0.53, 0.62);
          vec3 warmReflect = vec3(1.0, 0.85, 0.64);
          float castleRefl = exp(-pow(vWorld.x * 0.08, 2.0)) * smoothstep(52.0, 12.0, vWorld.z) * smoothstep(-4.0, 14.0, vWorld.z);
          float sunStreak = pow(max(0.0, 1.0 - abs(vWorld.x + 12.0) * 0.022), 2.4) * smoothstep(82.0, 8.0, r);
          vec3 col = mix(deepCol, skyReflect, 0.34 + 0.12 * w1 + 0.06 * w2);
          col += warmReflect * (sunStreak * (0.28 + 0.1 * micro) + castleRefl * (0.22 + 0.08 * w2));
          float fogFade = smoothstep(54.0, 134.0, r);
          col = mix(col, vec3(0.55, 0.47, 0.60), fogFade * 0.68);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    this.scene.add(water);
  }

  _buildCastle() {
    const castle = new THREE.Group();
    castle.position.set(0, 0.4, -4);

    // Photorealistic PBR masonry & gilded roof materials
    const ivory = new THREE.MeshStandardMaterial({
      map: this.textures.ivoryStone.map,
      bumpMap: this.textures.ivoryStone.bump,
      bumpScale: 0.16,
      roughness: 0.72,
      metalness: 0.04,
    });
    const blushMarble = new THREE.MeshStandardMaterial({
      map: this.textures.blushStone.map,
      bumpMap: this.textures.blushStone.bump,
      bumpScale: 0.14,
      roughness: 0.66,
      metalness: 0.05,
    });
    const trimStone = new THREE.MeshStandardMaterial({ color: 0xf6ece1, roughness: 0.56, metalness: 0.06 });
    const goldRoofMat = new THREE.MeshStandardMaterial({
      map: this.textures.goldRoof.map,
      bumpMap: this.textures.goldRoof.bump,
      bumpScale: 0.14,
      color: 0xf9d876,
      roughness: 0.24,
      metalness: 0.88,
      emissive: 0x3b2604,
      emissiveIntensity: 0.18,
    });
    const goldMetal = new THREE.MeshStandardMaterial({
      color: 0xf6cf68,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x422a04,
      emissiveIntensity: 0.18,
    });
    const windowGlow = new THREE.MeshStandardMaterial({
      color: 0xfff0c6, emissive: 0xffbc58, emissiveIntensity: 1.45, roughness: 0.18,
    });
    const frameDark = new THREE.MeshStandardMaterial({ color: 0x3b2c2a, roughness: 0.85 });
    const grass = new THREE.MeshStandardMaterial({ color: 0x364939, roughness: 0.94 });

    // Island masonry seawall + lush manicured lawn + curved perimeter balustrade
    const island = new THREE.Mesh(new THREE.CylinderGeometry(20.6, 22.6, 1.9, 56), ivory);
    island.position.y = -0.1;
    island.receiveShadow = true;
    castle.add(island);

    const seawallCap = new THREE.Mesh(new THREE.TorusGeometry(20.5, 0.32, 10, 64), trimStone);
    seawallCap.rotation.x = Math.PI / 2;
    seawallCap.position.y = 0.88;
    castle.add(seawallCap);

    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(19.9, 19.9, 0.22, 56), grass);
    lawn.position.y = 0.86;
    lawn.receiveShadow = true;
    castle.add(lawn);

    // Helper: realistic recessed arched window with stone surround & warm glowing panes
    const addWindow = (parent, x, y, z, rotY, w = 0.56, h = 1.15) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      wg.rotation.y = rotY;
      const surround = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.16), trimStone);
      wg.add(surround);
      const recess = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.18), frameDark);
      recess.position.z = 0.02;
      wg.add(recess);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, h - 0.06, 0.19), windowGlow);
      pane.position.z = 0.03;
      wg.add(pane);
      // Center mullion cross
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, h - 0.02, 0.22), frameDark);
      vBar.position.z = 0.035;
      wg.add(vBar);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.04, 0.22), frameDark);
      hBar.position.set(0, h * 0.12, 0.035);
      wg.add(hBar);
      parent.add(wg);
    };

    // Helper: crenellated battlement row along straight walls
    const addCrenellations = (x, y, z, length, count) => {
      const step = length / count;
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(step * 0.52, 0.65, 0.68), trimStone);
        m.position.set(x - length / 2 + step * (i + 0.5), y, z);
        m.castShadow = true;
        castle.add(m);
      }
    };

    // Helper: detailed medieval-fairytale tower with plinth, corbels, gilded shingle roof/dome & pennant
    const addTower = ({ x, z, radius, height, roofH, wallMat = ivory, dome = false, windows = 2, flag = false }) => {
      const g = new THREE.Group();
      g.position.set(x, 0.9, z);

      // Stepped stone plinth base
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.24, 1.35, 28), trimStone);
      plinth.position.y = 0.65;
      plinth.receiveShadow = true;
      g.add(plinth);

      // Tapered stone shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 28), wallMat);
      shaft.position.y = height / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      g.add(shaft);

      // Corbel ring brackets under parapet
      const corbelCount = Math.max(8, Math.round(radius * 7));
      for (let i = 0; i < corbelCount; i++) {
        const a = (i / corbelCount) * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.34), trimStone);
        c.position.set(Math.sin(a) * (radius * 1.04), height - 0.55, Math.cos(a) * (radius * 1.04));
        c.rotation.y = a;
        g.add(c);
      }

      // Parapet collar & gold cornice
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.2, radius * 1.1, 0.72, 28), trimStone);
      collar.position.y = height - 0.05;
      collar.castShadow = true;
      g.add(collar);

      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.18, 0.1, 12, 32), goldMetal);
      goldRing.rotation.x = Math.PI / 2;
      goldRing.position.y = height + 0.32;
      g.add(goldRing);

      // Shingled golden onion dome OR pitched golden turret cone
      if (dome) {
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const r = radius * 1.2 * Math.sin(Math.PI * (1 - t) * 0.92) * (1 + 0.24 * Math.sin(t * Math.PI));
          pts.push(new THREE.Vector2(Math.max(0.02, r), t * roofH));
        }
        const onion = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), goldRoofMat);
        onion.position.y = height + 0.26;
        onion.castShadow = true;
        g.add(onion);
      } else {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.28, roofH, 32), goldRoofMat);
        cone.position.y = height + roofH / 2 + 0.22;
        cone.castShadow = true;
        g.add(cone);
      }

      // Slender gilded spire finial
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 2.35, 10), goldMetal);
      finial.position.y = height + roofH + 1.25;
      g.add(finial);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), goldMetal);
      orb.position.y = height + roofH + 1.7;
      g.add(orb);

      // Optional fluttering silk royal pennant
      if (flag) {
        const flagGeo = new THREE.PlaneGeometry(1.9, 0.68, 12, 2);
        flagGeo.translate(0.95, 0, 0);
        const flagMat = new THREE.MeshStandardMaterial({
          color: 0xe695b8, side: THREE.DoubleSide, roughness: 0.55,
        });
        const pennant = new THREE.Mesh(flagGeo, flagMat);
        pennant.position.set(0, height + roofH + 2.0, 0);
        g.add(pennant);
        this.flags.push(pennant);
      }

      // Recessed warm windows wrapped around the tower
      for (let row = 0; row < windows; row++) {
        const wy = height * (0.4 + row * 0.28);
        const count = radius > 1.7 ? 6 : 4;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + row * 0.45;
          addWindow(g, Math.sin(ang) * (radius * 0.99), wy, Math.cos(ang) * (radius * 0.99), ang, 0.42, 0.88);
        }
      }

      castle.add(g);
    };

    // Main multi-tier masonry keep
    const baseKeep = new THREE.Mesh(new THREE.BoxGeometry(16.8, 5.8, 11.4), ivory);
    baseKeep.position.set(0, 3.8, -0.5);
    baseKeep.castShadow = true;
    baseKeep.receiveShadow = true;
    castle.add(baseKeep);

    const upperKeep = new THREE.Mesh(new THREE.BoxGeometry(9.8, 6.4, 7.8), blushMarble);
    upperKeep.position.set(0, 9.5, -1.2);
    upperKeep.castShadow = true;
    castle.add(upperKeep);

    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.4, 4), goldRoofMat);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.position.set(0, 14.9, -1.2);
    keepRoof.castShadow = true;
    castle.add(keepRoof);

    const keepTrim = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.45, 8.4), goldMetal);
    keepTrim.position.set(0, 12.7, -1.2);
    castle.add(keepTrim);

    // Tall grand central palace spires with royal pennants
    addTower({ x: 0.6, z: -1.4, radius: 1.95, height: 19.2, roofH: 9.6, wallMat: blushMarble, windows: 3, flag: true });
    addTower({ x: -2.0, z: -1.9, radius: 1.48, height: 15.8, roofH: 6.6, wallMat: ivory, windows: 2, flag: true });
    addTower({ x: 2.9, z: -0.6, radius: 1.2, height: 14.0, roofH: 5.8, wallMat: ivory, windows: 2 });

    // Golden onion-dome pavilions
    addTower({ x: -4.6, z: 0.4, radius: 1.88, height: 10.8, roofH: 5.0, dome: true, wallMat: ivory, windows: 2 });
    addTower({ x: 5.5, z: 0.8, radius: 1.58, height: 9.8, roofH: 4.4, dome: true, wallMat: ivory, windows: 2 });

    // Front grand arched palace portal
    const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(5.8, 6.4, 2.3), ivory);
    portalFrame.position.set(0, 4.1, 5.2);
    portalFrame.castShadow = true;
    portalFrame.receiveShadow = true;
    castle.add(portalFrame);

    // Archway recess + glowing golden interior gate
    const portalArch = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 2.45, 28), frameDark);
    portalArch.rotation.x = Math.PI / 2;
    portalArch.position.set(0, 3.3, 5.2);
    castle.add(portalArch);

    const portalGlow = new THREE.Mesh(new THREE.CircleGeometry(1.18, 28), windowGlow);
    portalGlow.position.set(0, 3.3, 6.38);
    castle.add(portalGlow);

    const portalGable = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.2, 4), goldRoofMat);
    portalGable.rotation.y = Math.PI / 4;
    portalGable.position.set(0, 9.8, 5.2);
    portalGable.castShadow = true;
    castle.add(portalGable);

    // Golden clock medallion above entrance arch
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.22, 28), goldMetal);
    clock.rotation.x = Math.PI / 2;
    clock.position.set(0, 6.45, 6.38);
    castle.add(clock);

    // Front stone curtain walls with crenellations & recessed colonnade windows
    const wallWing = new THREE.Mesh(new THREE.BoxGeometry(28.4, 4.6, 3.2), ivory);
    wallWing.position.set(0, 3.15, 2.8);
    wallWing.castShadow = true;
    wallWing.receiveShadow = true;
    castle.add(wallWing);

    addCrenellations(-8.6, 5.75, 4.05, 7.6, 7);
    addCrenellations(8.6, 5.75, 4.05, 7.6, 7);

    // Bold, readable "IT'S VANI'S PLACE" plaques mounted on EVERY castle wall (360°!)
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: this.textures.inscription,
      emissive: 0xfff0cc,
      emissiveMap: this.textures.inscription,
      emissiveIntensity: 0.28,
      roughness: 0.42,
      metalness: 0.08,
    });
    const addWallSign = (x, y, z, rotY, w = 6.2, h = 1.18) => {
      const sg = new THREE.Group();
      sg.position.set(x, y, z);
      sg.rotation.y = rotY;
      // Thin dark-gold backing frame giving architectural depth
      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.14), goldMetal);
      sg.add(back);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plaqueMat);
      face.position.z = 0.09;
      sg.add(face);
      castle.add(sg);
    };

    // 1. Front curtain walls (left & right wings)
    addWallSign(-8.6, 4.45, 4.45, 0, 6.2, 1.18);
    addWallSign(8.6, 4.45, 4.45, 0, 6.2, 1.18);
    // 2. Front grand entrance frieze directly beneath the clock
    addWallSign(0, 5.18, 6.42, 0, 4.9, 0.94);
    // 3. Upper central keep front facade (high, unmistakable from afar)
    addWallSign(0, 10.6, 2.75, 0, 7.6, 1.44);
    // 4. Base keep side walls (left & right flanks)
    addWallSign(-8.46, 4.65, -0.5, -Math.PI / 2, 7.4, 1.4);
    addWallSign(8.46, 4.65, -0.5, Math.PI / 2, 7.4, 1.4);
    // 5. Upper central keep side walls (left & right flanks)
    addWallSign(-4.96, 10.6, -1.2, -Math.PI / 2, 6.0, 1.14);
    addWallSign(4.96, 10.6, -1.2, Math.PI / 2, 6.0, 1.14);
    // 6. Rear castle facade walls (base keep + upper keep facing back)
    addWallSign(0, 4.8, -6.26, Math.PI, 9.2, 1.72);
    addWallSign(0, 10.6, -5.16, Math.PI, 7.6, 1.44);

    // Recessed warm colonnade windows along front wings
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const ax = side * (5.2 + i * 2.1);
        addWindow(castle, ax, 2.75, 4.42, 0, 0.62, 1.35);
      }
    }

    // Twin front gate towers
    addTower({ x: -3.7, z: 5.2, radius: 1.2, height: 8.8, roofH: 4.8, wallMat: blushMarble, windows: 2 });
    addTower({ x: 3.7, z: 5.2, radius: 1.2, height: 8.8, roofH: 4.8, wallMat: blushMarble, windows: 2 });

    // Outer bastion turrets
    addTower({ x: -12.8, z: 3.4, radius: 1.6, height: 8.6, roofH: 5.2, wallMat: ivory, windows: 2 });
    addTower({ x: 12.8, z: 3.4, radius: 1.6, height: 8.6, roofH: 5.2, wallMat: ivory, windows: 2 });
    addTower({ x: -15.6, z: -2.0, radius: 1.45, height: 7.6, roofH: 4.9, wallMat: ivory, windows: 1 });
    addTower({ x: 15.6, z: -2.0, radius: 1.45, height: 7.6, roofH: 4.9, wallMat: ivory, windows: 1 });

    // Rear spires for complete 360° realism
    addTower({ x: -7.8, z: -4.2, radius: 1.7, height: 11.6, roofH: 6.0, wallMat: blushMarble, windows: 2, flag: true });
    addTower({ x: 7.8, z: -4.2, radius: 1.7, height: 11.6, roofH: 6.0, wallMat: blushMarble, windows: 2, flag: true });
    addTower({ x: 0, z: -7.0, radius: 2.15, height: 13.0, roofH: 6.4, dome: true, wallMat: ivory, windows: 2 });

    this.scene.add(castle);
  }

  _buildTerraceAndBridge() {
    const stone = new THREE.MeshStandardMaterial({
      map: this.textures.paving, roughness: 0.44, metalness: 0.08,
    });
    const trim = new THREE.MeshStandardMaterial({ color: 0xf4ebe1, roughness: 0.56 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf0c55d, roughness: 0.28, metalness: 0.85 });
    const lanternGlass = new THREE.MeshBasicMaterial({ color: 0xffe9ad });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x3b5941, roughness: 0.92 });
    const rosePink = new THREE.MeshStandardMaterial({ color: 0xf2a8bf, roughness: 0.65 });
    const roseCream = new THREE.MeshStandardMaterial({ color: 0xfce7dc, roughness: 0.65 });

    // Inlaid marble bridge deck + supporting masonry piers down into the lake
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.9, 28), stone);
    deck.position.set(0, 0.6, 22);
    deck.receiveShadow = true;
    this.scene.add(deck);

    for (const pz of [14, 24, 34]) {
      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 2.2), trim);
        pier.position.set(side * 4.2, -0.5, pz);
        this.scene.add(pier);
      }
    }

    // Golden inlaid center runner
    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 26), gold);
    runner.position.set(0, 1.07, 22);
    this.scene.add(runner);

    // Turned stone balusters + coping rail + warm golden lanterns + blush rose planters
    const haloTex = this._glowTexture('rgba(255,232,168,0.85)', 'rgba(255,180,100,0.22)');
    for (const side of [-1, 1]) {
      const capRail = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 28), trim);
      capRail.position.set(side * 4.6, 2.02, 22);
      this.scene.add(capRail);

      for (let bz = 9; bz <= 35; bz += 1.35) {
        const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.95, 10), trim);
        baluster.position.set(side * 4.6, 1.48, bz);
        this.scene.add(baluster);
      }

      for (const lz of [12, 20, 28, 34]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.6, 0.72), trim);
        post.position.set(side * 4.6, 1.72, lz);
        this.scene.add(post);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.2, 10), gold);
        pole.position.set(side * 4.6, 3.5, lz);
        this.scene.add(pole);

        const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), lanternGlass);
        bulb.position.set(side * 4.6, 4.72, lz);
        this.scene.add(bulb);

        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        glow.position.set(side * 4.6, 4.72, lz);
        glow.scale.set(3.2, 3.2, 1);
        this.scene.add(glow);
        this.lanternSprites.push(glow);

        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 12), bushMat);
        bush.scale.set(1.18, 0.62, 1.35);
        bush.position.set(side * 3.65, 1.2, lz);
        this.scene.add(bush);
        for (let b = 0; b < 5; b++) {
          const rose = new THREE.Mesh(
            new THREE.SphereGeometry(0.17 + Math.random() * 0.09, 8, 8),
            b % 2 === 0 ? rosePink : roseCream
          );
          rose.position.set(
            side * 3.65 + (Math.random() - 0.5) * 1.05,
            1.48 + Math.random() * 0.24,
            lz + (Math.random() - 0.5) * 1.25
          );
          this.scene.add(rose);
        }
      }
    }
  }

  _buildTreesAndMist() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3d3a, roughness: 0.94 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x3f5440, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ color: 0x4f6149, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ color: 0x5c6452, roughness: 0.92 }),
    ];

    const coords = [
      [-26, -12, 1.25], [-31, -2, 1.45], [-25, 10, 1.1], [-34, -22, 1.5],
      [26, -10, 1.25], [32, 0, 1.4], [27, 12, 1.12], [35, -20, 1.45],
      [-18, -28, 1.35], [19, -28, 1.35], [0, -34, 1.45],
    ];
    coords.forEach(([x, z, s], idx) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.52 * s, 3.8 * s, 10), trunkMat);
      trunk.position.y = 1.9 * s;
      g.add(trunk);

      // Organic multi-cluster canopy
      const clusters = [
        [0, 4.9, 0, 2.3],
        [-1.3, 4.3, 0.7, 1.75],
        [1.3, 4.2, -0.5, 1.8],
        [0.4, 5.8, -0.4, 1.6],
      ];
      clusters.forEach(([cx, cy, cz, r], k) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 12), leafMats[(idx + k) % leafMats.length]);
        puff.position.set(cx * s, cy * s, cz * s);
        puff.scale.y = 0.85;
        g.add(puff);
      });
      this.scene.add(g);
    });

    // Soft shoreline mist ribbons floating right above the calm lake
    const mistTex = this._glowTexture('rgba(244,230,224,0.28)', 'rgba(204,186,210,0.08)');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const mist = new THREE.Sprite(new THREE.SpriteMaterial({
        map: mistTex, transparent: true, depthWrite: false, opacity: 0.45,
      }));
      mist.position.set(Math.cos(a) * 28, 1.6 + Math.random() * 1.2, Math.sin(a) * 24 - 4);
      mist.scale.set(22, 6, 1);
      this.scene.add(mist);
    }
  }

  _buildParticles() {
    const ffPos = [];
    const ffPhase = [];
    for (let i = 0; i < 65; i++) {
      ffPos.push((Math.random() - 0.5) * 44, 1.5 + Math.random() * 18, -14 + Math.random() * 52);
      ffPhase.push(Math.random() * Math.PI * 2);
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(ffPos, 3));
    fg.setAttribute('aPhase', new THREE.Float32BufferAttribute(ffPhase, 1));
    this.fireflies = new THREE.Points(fg, new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTex: { value: this._glowTexture('rgba(255,244,200,1)', 'rgba(255,198,136,0.35)') },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `attribute float aPhase; uniform float uTime; varying float vGlow;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.7 + aPhase) * 0.8;
          p.x += cos(uTime * 0.5 + aPhase * 1.2) * 0.7;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vGlow = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * 1.8 + aPhase * 2.0), 2.0);
          gl_PointSize = clamp(240.0 / -mv.z * (0.6 + 0.4 * vGlow), 4.0, 24.0);
        }`,
      fragmentShader: `uniform sampler2D uTex; varying float vGlow;
        void main() {
          vec4 t = texture2D(uTex, gl_PointCoord);
          if (t.a < 0.02) discard;
          gl_FragColor = vec4(t.rgb * vGlow, t.a * vGlow);
        }`,
    }));
    this.scene.add(this.fireflies);

    const petalGeo = new THREE.CircleGeometry(0.16, 6);
    petalGeo.scale(1.3, 0.75, 1);
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xf9cbd8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(petalGeo, petalMat);
      m.position.set((Math.random() - 0.5) * 40, Math.random() * 24 + 2, -6 + Math.random() * 44);
      m.userData = {
        sp: 0.55 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        rotX: Math.random() * 2 - 1,
        rotZ: Math.random() * 2 - 1,
      };
      this.scene.add(m);
      this.petals.push(m);
    }
  }

  _update() {
    const t = this.clock.getElapsedTime();
    if (this.waterUniforms) this.waterUniforms.uTime.value = t;
    if (this.starUniforms) this.starUniforms.uTime.value = t;
    if (this.fireflies) this.fireflies.material.uniforms.uTime.value = t;

    for (let i = 0; i < this.lanternSprites.length; i++) {
      const s = 2.95 + Math.sin(t * 2.4 + i * 1.1) * 0.28;
      this.lanternSprites[i].scale.set(s, s, 1);
    }

    // Subtle silk flag breeze on the highest spires
    for (let f = 0; f < this.flags.length; f++) {
      const flag = this.flags[f];
      const pos = flag.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, Math.sin(x * 3.1 - t * 3.6 + f * 1.3) * 0.14 * (x / 1.9));
      }
      pos.needsUpdate = true;
    }

    for (const p of this.petals) {
      const u = p.userData;
      p.position.y -= u.sp * 0.025;
      p.position.x += Math.sin(t * 0.8 + u.phase) * 0.015;
      p.rotation.x += u.rotX * 0.018;
      p.rotation.z += u.rotZ * 0.022;
      if (p.position.y < 0.8) {
        p.position.y = 24 + Math.random() * 4;
        p.position.x = (Math.random() - 0.5) * 40;
      }
    }
  }
}
