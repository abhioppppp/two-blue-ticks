"use client";

import { useEffect, useMemo, useRef } from "react";
import { createPortal, useFrame } from "@react-three/fiber";
import {
  Color,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderTarget,
} from "three";
import { TIERS } from "@/config/quality";
import { neutral } from "@/config/tokens";
import { PHONE } from "@/config/world";
import { INSTALL } from "@/lib/journey/flashback";
import { journey } from "@/lib/journey/runtime";
import { ramp, smooth } from "@/lib/state/machine";
import { drawInstall, INSTALL_BAR, SCREEN_LAYOUT } from "@/lib/three/screenArt";
import { precompile } from "@/lib/three/precompile";
import { useEnvStore } from "@/stores/env";
import { memorySlot } from "../memorySlot";
import { KEY_TILE, useKeyHalves } from "../objects/KeyParts";
import { DISPLAY, DISPLAY_Y, Phone } from "../objects/Phone";
import { makeScreenCanvas } from "../objects/Phones";

/** The memory's own light: cooler and softer than the present-day table (DECISIONS.md D-22). */
const MEMORY = { sky: "#d9e1eb", ground: "#ccd6e1", shade: "#a9b8c9", sun: "#eef3fa" } as const;
const PUBLIC = "#fbfaf7";
/** Keys are drawn larger here than on the table, so they read in a 280 px card. */
/** Key pairs are drawn larger here than on the table, so they read in a 280 px card. */
const TILE_SCALE = 1.3;
const PAIRS = [-1.6, 0, 1.6];
/** The phone lies sideways to fit the landscape card: its drawer (local [0.85, -2.2]) ends up back left. */
const DRAWER_TOP = PHONE.wall + 0.2;
const DRAWER: [number, number] = [-2.2, -0.85];
const SCREEN_Y = PHONE.thickness + 0.004;

const tmpA = new Vector3();
const tmpB = new Vector3();

/** The install moment: a progress bar fills, three key pairs rise out of the phone and split; the public halves fly
 *  off to the server, the private halves sink into the drawer. Every pose is a function of journey progress. */
function InstallMoment() {
  const pub = useRef<(Mesh | null)[]>([]);
  const priv = useRef<(Mesh | null)[]>([]);
  const glass = useRef(1);
  const screen = useMemo(() => makeScreenCanvas(), []);
  const drawn = useRef(false);
  const fill = useRef<Mesh>(null);
  const halves = useKeyHalves();
  const mats = useMemo(
    () => ({
      pub: new MeshStandardMaterial({ color: PUBLIC, roughness: 0.45 }),
      priv: new MeshStandardMaterial({ color: neutral.graphite, roughness: 0.4, metalness: 0.3 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      screen.tex.dispose();
      mats.pub.dispose();
      mats.priv.dispose();
    },
    [screen, mats],
  );

  useFrame(() => {
    const t = journey.j - 1;
    const barT = smooth(ramp(t, INSTALL.barStart, INSTALL.barEnd));
    const rise = smooth(ramp(t, ...INSTALL.rise));
    const split = smooth(ramp(t, ...INSTALL.split));
    const away = smooth(ramp(t, ...INSTALL.away));
    const sink = smooth(ramp(t, INSTALL.away[0], INSTALL.away[0] + 0.2));

    // The install screen is drawn once; the bar's fill is a strip on the glass that grows with progress.
    if (!drawn.current) {
      drawn.current = true;
      drawInstall(screen.ctx);
      screen.tex.needsUpdate = true;
    }
    // The glass clears once installed, so the drawer inside is visible.
    glass.current = 1 - 0.88 * smooth(ramp(t, INSTALL.rise[0], INSTALL.rise[1]));
    const f = fill.current;
    if (f) {
      const full = (INSTALL_BAR.w / SCREEN_LAYOUT.w) * DISPLAY.w;
      const w = Math.max(0.001, barT * full);
      f.visible = glass.current > 0.5;
      f.scale.x = w;
      f.position.x = ((INSTALL_BAR.x / SCREEN_LAYOUT.w) - 0.5) * DISPLAY.w + w / 2;
      (f.material as MeshStandardMaterial).opacity = glass.current;
    }

    PAIRS.forEach((dx, i) => {
      const y = SCREEN_Y + 0.12 + rise * 1.35;
      const p = pub.current[i];
      if (p) {
        p.visible = rise > 0.001 && away < 0.999;
        tmpA.set(dx - 0.16 * split, y + 0.42 * split, 0.2);
        // Off to the server: up and away towards the back of the table, out of the card.
        tmpB.set(5 + dx * 1.2, 7, -9);
        p.position.lerpVectors(tmpA, tmpB, away);
        p.position.y += Math.sin(Math.PI * away) * 1.2;
        p.scale.setScalar(Math.max(0.001, rise * TILE_SCALE * (1 - 0.45 * away)));
      }
      const q = priv.current[i];
      if (q) {
        q.visible = rise > 0.001;
        tmpA.set(dx + 0.16 * split, y, 0.2);
        // Into the drawer, stacked; the seam side sits over the drawer's middle.
        tmpB.set(DRAWER[0] - 0.2, DRAWER_TOP + KEY_TILE.thick * 0.7 + i * (KEY_TILE.thick + 0.035), DRAWER[1]);
        q.position.lerpVectors(tmpA, tmpB, sink);
        q.scale.setScalar(Math.max(0.001, rise * TILE_SCALE * (1 - 0.3 * sink)));
      }
    });
  });

  const shadows = TIERS[useEnvStore((st) => st.quality.tier)].shadows;

  return (
    <>
      <hemisphereLight args={[MEMORY.sky, MEMORY.shade, 1.6]} />
      <directionalLight
        position={[-6, 12, 8]}
        intensity={2.1}
        color={MEMORY.sun}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-radius={4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={MEMORY.ground} roughness={0.95} />
      </mesh>
      <Phone at={[0, 0, 0]} finish="yours" screen={screen.tex} glass={glass} rotationY={Math.PI / 2} />
      {/* The install bar's fill, on the glass, in the phone's own frame */}
      <group rotation-y={Math.PI / 2}>
        <mesh
          ref={fill}
          position={[0, DISPLAY_Y + 0.0009, ((INSTALL_BAR.y + INSTALL_BAR.h / 2) / SCREEN_LAYOUT.h - 0.5) * DISPLAY.h]}
          rotation-x={-Math.PI / 2}
          scale={[0.001, (INSTALL_BAR.h / SCREEN_LAYOUT.h) * DISPLAY.h, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial color={neutral.graphite} roughness={0.5} transparent />
        </mesh>
      </group>
      {PAIRS.map((_, i) => (
        <group key={i}>
          <mesh ref={(m) => void (pub.current[i] = m)} geometry={halves.pub} material={mats.pub} castShadow visible={false} />
          <mesh ref={(m) => void (priv.current[i] = m)} geometry={halves.priv} material={mats.priv} castShadow visible={false} />
        </group>
      ))}
    </>
  );
}

/**
 * Takes over the frame's final render (priority 1, so R3F does not render by itself): the main scene first, then,
 * while the memory card is visible, the install moment into a multisampled render target, composited into the card's
 * window with the card's opacity. The window's rectangle is read from the DOM, so the card's layout (desktop, mobile)
 * lives in CSS alone. Costs nothing outside scene 1.
 */
export function MemoryInset() {
  const parts = useMemo(() => {
    const scene = new Scene();
    scene.background = new Color(MEMORY.sky);
    const camera = new PerspectiveCamera(34, 16 / 10, 0.1, 100);
    camera.position.set(0.8, 6.4, 7.6);
    camera.lookAt(0, 1.0, -0.3);
    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
    const quadMat = new MeshBasicMaterial({ map: target.texture, transparent: true, depthTest: false, depthWrite: false });
    const quad = new Mesh(new PlaneGeometry(2, 2), quadMat);
    const quadScene = new Scene();
    quadScene.add(quad);
    const quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return { scene, camera, target, quad, quadMat, quadScene, quadCam };
  }, []);

  useEffect(
    () => () => {
      parts.target.dispose();
      parts.quad.geometry.dispose();
      parts.quadMat.dispose();
    },
    [parts],
  );

  const compiled = useRef(false);
  useFrame(({ gl, scene, camera, size }) => {
    gl.render(scene, camera);
    // Same studio reflections as the table (environment/Studio.tsx).
    parts.scene.environment = scene.environment;
    parts.scene.environmentIntensity = scene.environmentIntensity;
    if (!compiled.current && scene.environment) {
      compiled.current = true;
      void precompile(gl, parts.scene, parts.camera);
    }
    const w = memorySlot.on;
    const el = memorySlot.current;
    if (w <= 0.001 || !el) return;
    const r = el.getBoundingClientRect();
    const c = gl.domElement.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const pr = gl.getPixelRatio();
    const pw = Math.round(r.width * pr);
    const ph = Math.round(r.height * pr);
    if (parts.target.width !== pw || parts.target.height !== ph) parts.target.setSize(pw, ph);
    const aspect = r.width / r.height;
    if (Math.abs(parts.camera.aspect - aspect) > 1e-4) {
      parts.camera.aspect = aspect;
      parts.camera.updateProjectionMatrix();
    }
    gl.setRenderTarget(parts.target);
    gl.render(parts.scene, parts.camera);
    gl.setRenderTarget(null);

    const x = r.left - c.left;
    const y = c.height - (r.top - c.top) - r.height;
    parts.quadMat.opacity = w;
    const autoClear = gl.autoClear;
    gl.autoClear = false;
    gl.setViewport(x, y, r.width, r.height);
    gl.setScissor(x, y, r.width, r.height);
    gl.setScissorTest(true);
    gl.render(parts.quadScene, parts.quadCam);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.autoClear = autoClear;
  }, 1);

  return createPortal(<InstallMoment />, parts.scene);
}
