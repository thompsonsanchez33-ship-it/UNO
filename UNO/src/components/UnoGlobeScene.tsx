import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ASSETS } from '../data/unoContent';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const MISSION_HUBS: Array<{ name: string; lat: number; lon: number }> = [
  { name: 'New York HQ', lat: 40.71, lon: -74.0 },
  { name: 'Geneva', lat: 46.2, lon: 6.14 },
  { name: 'Cyprus', lat: 35.12, lon: 33.42 },
  { name: 'Southern Lebanon', lat: 33.27, lon: 35.2 },
  { name: 'South Sudan', lat: 4.85, lon: 31.58 },
  { name: 'DR Congo', lat: -1.67, lon: 29.22 },
  { name: 'Central African Rep.', lat: 4.39, lon: 18.55 },
  { name: 'Abuja Liaison', lat: 9.07, lon: 7.4 },
  { name: 'New Delhi', lat: 28.61, lon: 77.21 },
  { name: 'Montevideo', lat: -34.9, lon: -56.16 },
  { name: 'Golan Heights', lat: 32.98, lon: 35.75 },
  { name: 'Western Sahara', lat: 27.15, lon: -13.2 },
];

const ARC_PAIRS: Array<[number, number]> = [
  [0, 1],
  [1, 3],
  [1, 4],
  [1, 5],
  [1, 6],
  [0, 9],
  [7, 4],
  [8, 5],
  [3, 10],
  [2, 3],
  [1, 11],
  [7, 6],
];

function latLonToVector3(lat: number, lon: number, radius: number, out: THREE.Vector3): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
  return out;
}

function createGlobeAlbedoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Deep diplomatic blue ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#003e7e');
  grad.addColorStop(0.5, '#0056ad');
  grad.addColorStop(1, '#003870');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Crisp light tactical lat/lon graticule
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Simplified recognizable continent silhouettes (equirectangular lon/lat)
  const continents: Array<Array<[number, number]>> = [
    // North America
    [
      [-168, 66], [-140, 70], [-112, 70], [-92, 63], [-75, 60], [-56, 51],
      [-65, 44], [-75, 35], [-81, 25], [-88, 29], [-97, 26], [-95, 18],
      [-84, 11], [-79, 9], [-86, 15], [-98, 17], [-110, 24], [-117, 32],
      [-124, 42], [-128, 52], [-140, 59], [-160, 56],
    ],
    // Greenland
    [
      [-55, 81], [-32, 82], [-20, 74], [-28, 65], [-42, 60], [-52, 67],
    ],
    // South America
    [
      [-79, 10], [-62, 10], [-50, 2], [-35, -7], [-39, -18], [-44, -24],
      [-54, -34], [-63, -43], [-68, -55], [-74, -49], [-72, -32], [-71, -18],
      [-81, -4],
    ],
    // Europe
    [
      [-9, 37], [-9, 43], [-2, 47], [2, 51], [8, 55], [10, 58], [5, 61],
      [14, 67], [26, 70], [40, 67], [46, 56], [42, 45], [30, 46], [26, 41],
      [19, 40], [14, 43], [8, 44], [3, 42], [-5, 36],
    ],
    // Africa
    [
      [-17, 15], [-10, 29], [-2, 35], [10, 37], [20, 32], [32, 31],
      [41, 15], [51, 11], [44, 2], [40, -11], [35, -24], [28, -33],
      [18, -34], [14, -22], [12, -6], [8, 4], [-5, 5], [-15, 11],
    ],
    // Asia
    [
      [27, 41], [35, 37], [44, 38], [50, 29], [58, 22], [53, 16], [43, 13],
      [35, 29], [38, 37], [45, 42], [46, 56], [40, 67], [68, 70], [105, 73],
      [140, 71], [174, 66], [160, 57], [142, 53], [135, 42], [127, 36],
      [121, 32], [120, 23], [109, 20], [104, 10], [99, 2], [97, 16],
      [88, 22], [80, 11], [77, 8], [72, 20], [66, 25], [58, 25],
    ],
    // Australia
    [
      [114, -22], [122, -16], [133, -12], [142, -11], [150, -21],
      [153, -29], [149, -37], [139, -36], [129, -32], [116, -34],
    ],
    // UK / Japan accents
    [
      [-6, 50], [2, 51], [-1, 57], [-6, 56],
    ],
    [
      [130, 31], [136, 35], [142, 41], [140, 44], [136, 38],
    ],
  ];

  const project = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * width,
    ((90 - lat) / 180) * height,
  ];

  for (const poly of continents) {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const [x, y] = project(lon, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = '#edf3f9';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Subtle topographic dot stipple inside map
  ctx.fillStyle = 'rgba(186, 220, 255, 0.25)';
  for (let i = 0; i < 420; i++) {
    const px = ((i * 73) % width);
    const py = ((i * 137) % (height - 80)) + 40;
    ctx.fillRect(px, py, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createSatelliteGroup(accentMat: THREE.Material, bodyMat: THREE.Material, panelMat: THREE.Material): THREE.Group {
  const sat = new THREE.Group();

  // Main hexagonal bus
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 6), bodyMat);
  sat.add(bus);

  // Solar wings left & right
  const wingGeo = new THREE.BoxGeometry(0.28, 0.01, 0.09);
  const leftWing = new THREE.Mesh(wingGeo, panelMat);
  leftWing.position.set(-0.2, 0, 0);
  sat.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, panelMat);
  rightWing.position.set(0.2, 0, 0);
  sat.add(rightWing);

  // Dish antenna facing globe
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.04, 12), bodyMat);
  dish.position.set(0, -0.07, 0);
  sat.add(dish);

  // Lime beacon tip
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), accentMat);
  beacon.position.set(0, 0.075, 0);
  sat.add(beacon);

  return sat;
}

export function UnoGlobeScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setFallbackMode(true);
      return;
    }

    let isSoftwareGl = false;
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) {
        setFallbackMode(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setFallbackMode(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xffffff, 0.032);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.65, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Environment map for brushed metallic gimbal rings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Three-point bright studio lighting rig for white/blue canvas
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbfd8f5, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(5, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2a84e0, 1.3);
    rimLight.position.set(-5, 2.2, -4);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const globeRadius = 1.72;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const globeTexture = createGlobeAlbedoTexture(maxAniso);

    // Primary Globe Mesh
    const globeGeo = new THREE.SphereGeometry(globeRadius, 64, 48);
    const globeMat = new THREE.MeshStandardMaterial({
      map: globeTexture,
      roughness: 0.44,
      metalness: 0.18,
      envMapIntensity: 0.85,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    rootGroup.add(globeMesh);

    // Subtle geometric latitude/longitude wireframe cage slightly above surface
    const cageGeo = new THREE.SphereGeometry(globeRadius + 0.02, 24, 16);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rootGroup.add(cageMesh);

    // Outer translucent atmospheric rim shell
    const atmosGeo = new THREE.SphereGeometry(globeRadius + 0.12, 48, 36);
    const atmosMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e6bc8,
      transparent: true,
      opacity: 0.1,
      roughness: 0.25,
      metalness: 0.08,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    atmosMesh.renderOrder = 2;
    rootGroup.add(atmosMesh);

    // Brushed metallic orbital gimbal rings (deep blue + silver institutional palette)
    const silverMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0xbcd0e4,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 0.4,
      anisotropy: 0.6,
    });
    const limeMetalMat = new THREE.MeshStandardMaterial({
      color: 0x004c97,
      metalness: 0.72,
      roughness: 0.26,
      emissive: 0x00264d,
      emissiveIntensity: 0.35,
    });
    const darkChassisMat = new THREE.MeshStandardMaterial({
      color: 0x0b223d,
      metalness: 0.55,
      roughness: 0.45,
    });

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.022, 16, 120), silverMetalMat);
    ringOuter.rotation.x = Math.PI * 0.42;
    ringOuter.rotation.y = Math.PI * 0.12;
    rootGroup.add(ringOuter);

    const ringAccent = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.016, 12, 100), limeMetalMat);
    ringAccent.rotation.x = -Math.PI * 0.32;
    ringAccent.rotation.z = Math.PI * 0.22;
    rootGroup.add(ringAccent);

    // Equatorial UNO laurel-inspired arc cradles (symmetrical deep-blue metallic arcs)
    const arcGeo = new THREE.TorusGeometry(2.58, 0.032, 12, 72, Math.PI * 0.85);
    const leftLaurel = new THREE.Mesh(arcGeo, limeMetalMat);
    leftLaurel.rotation.z = Math.PI * 0.58;
    rootGroup.add(leftLaurel);

    const rightLaurel = new THREE.Mesh(arcGeo, limeMetalMat);
    rightLaurel.rotation.z = -Math.PI * 0.43;
    rootGroup.add(rightLaurel);

    // Instanced Mission Hub Beacons on globe surface
    const beaconGeo = new THREE.SphereGeometry(0.038, 12, 12);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x3fa3ff,
      emissive: 0x0052a3,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, MISSION_HUBS.length);
    const beaconRingGeo = new THREE.TorusGeometry(0.068, 0.008, 8, 24);
    const beaconRings = new THREE.InstancedMesh(beaconRingGeo, silverMetalMat, MISSION_HUBS.length);

    MISSION_HUBS.forEach((hub, idx) => {
      latLonToVector3(hub.lat, hub.lon, globeRadius + 0.025, _vec3A);
      _dummy.position.copy(_vec3A);
      _dummy.lookAt(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      beacons.setMatrixAt(idx, _dummy.matrix);
      beaconRings.setMatrixAt(idx, _dummy.matrix);
    });
    beacons.instanceMatrix.needsUpdate = true;
    beaconRings.instanceMatrix.needsUpdate = true;
    beacons.computeBoundingSphere();
    beaconRings.computeBoundingSphere();
    globeMesh.add(beacons);
    globeMesh.add(beaconRings);

    // Geodesic Curved Mission Link Arcs
    const arcMaterial = new THREE.MeshBasicMaterial({
      color: 0x0e6bc8,
      transparent: true,
      opacity: 0.72,
    });
    const arcGeometries: THREE.TubeGeometry[] = [];
    ARC_PAIRS.forEach(([fromIdx, toIdx]) => {
      const a = MISSION_HUBS[fromIdx];
      const b = MISSION_HUBS[toIdx];
      latLonToVector3(a.lat, a.lon, globeRadius + 0.02, _vec3A);
      latLonToVector3(b.lat, b.lon, globeRadius + 0.02, _vec3B);
      const dist = _vec3A.distanceTo(_vec3B);
      _mid.copy(_vec3A).add(_vec3B).multiplyScalar(0.5).normalize().multiplyScalar(globeRadius + 0.22 + dist * 0.16);
      const curve = new THREE.QuadraticBezierCurve3(_vec3A.clone(), _mid.clone(), _vec3B.clone());
      const tube = new THREE.TubeGeometry(curve, 32, 0.0085, 6, false);
      arcGeometries.push(tube);
      globeMesh.add(new THREE.Mesh(tube, arcMaterial));
    });

    // Two orbiting composite 3D command satellites
    const satOrbitA = new THREE.Group();
    const satA = createSatelliteGroup(beaconMat, silverMetalMat, darkChassisMat);
    satA.position.set(2.38, 0, 0);
    satOrbitA.add(satA);
    satOrbitA.rotation.x = Math.PI * 0.42;
    satOrbitA.rotation.y = Math.PI * 0.12;
    rootGroup.add(satOrbitA);

    const satOrbitB = new THREE.Group();
    const satB = createSatelliteGroup(beaconMat, silverMetalMat, darkChassisMat);
    satB.position.set(-2.14, 0, 0);
    satOrbitB.add(satB);
    satOrbitB.rotation.x = -Math.PI * 0.32;
    satOrbitB.rotation.z = Math.PI * 0.22;
    rootGroup.add(satOrbitB);

    // Subtle instanced orbital particles
    const starCount = 120;
    const starGeo = new THREE.SphereGeometry(0.012, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: 0x004c97, transparent: true, opacity: 0.24 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const r = 4.2 + (i % 7) * 0.45;
      const angle = (i * 2.39996) % (Math.PI * 2);
      const elev = ((i / starCount) - 0.5) * 4.5;
      _dummy.position.set(Math.cos(angle) * r, elev, Math.sin(angle) * r - 1.5);
      _dummy.scale.setScalar(0.7 + (i % 4) * 0.25);
      _dummy.updateMatrix();
      stars.setMatrixAt(i, _dummy.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
    stars.computeBoundingSphere();
    scene.add(stars);

    // Gentle starting rotation aimed toward Europe/Africa/Middle East peacekeeping sectors
    let targetRotY = -0.55;
    let currentRotY = -0.55;
    let targetRotX = 0.2;
    let currentRotX = 0.2;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.0065;
      targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.0045, -0.75, 0.75);
    };
    const onPointerUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setFallbackMode(true);
    };
    const onContextRestored = () => {
      setFallbackMode(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragging) {
        targetRotY += delta * 0.14;
      }
      currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 4.5, delta);
      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 4.5, delta);

      globeMesh.rotation.y = currentRotY;
      globeMesh.rotation.x = currentRotX;
      cageMesh.rotation.y = currentRotY;
      cageMesh.rotation.x = currentRotX;

      satOrbitA.rotation.z += delta * 0.38;
      satOrbitB.rotation.y -= delta * 0.28;
      leftLaurel.rotation.y = Math.sin(now * 0.00035) * 0.08;
      rightLaurel.rotation.y = Math.sin(now * 0.00035) * 0.08;

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      globeGeo.dispose();
      globeMat.dispose();
      globeTexture.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      beaconRingGeo.dispose();
      silverMetalMat.dispose();
      limeMetalMat.dispose();
      darkChassisMat.dispose();
      arcMaterial.dispose();
      arcGeometries.forEach((g) => g.dispose());
      starGeo.dispose();
      starMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackMode) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-[#F4F8FC] border border-[#D2E0EE]">
        <img
          src={ASSETS.seal}
          alt="International Monetary Fund Seal"
          referrerPolicy="no-referrer"
          className="h-64 w-64 object-contain opacity-95 sm:h-72 sm:w-72"
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D UNO Peacekeeping Command Globe"
      />
    </div>
  );
}
