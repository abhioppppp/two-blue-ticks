import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

/**
 * The message slip as a thin sheet of paper that can roll up into a scroll (scene 3) and unroll again (scene 8).
 * Built as two surfaces (the printed top, the plain back) sharing one deformation, computed on the CPU only when the
 * roll changes: a few hundred vertices.
 *
 * Rolling, for `roll` r from 0 to 1: the front part of the sheet, length r × depth, wraps round a cylinder that
 * rests on the sheet where the flat part ends, curling up and back over the top, so the words end up inside. The
 * radius shrinks a little per turn, so the turns never pass through each other. `scrollCenter` says where the
 * scroll's axis is, so the caller can keep it centred in the capsule.
 */
export const SLIP_SIZE = { w: 1.84, d: 1.0, thickness: 0.012 } as const;
const NZ = 96;
const NX = 6;
/** Outer radius of the finished scroll: the whole depth makes about 1.15 turns. */
const R0 = SLIP_SIZE.d / (2 * Math.PI * 1.15) + 0.008;
/** How much the radius shrinks per turn (a little more than the paper's thickness). */
const PITCH = SLIP_SIZE.thickness * 1.6;
/** The flat sheet's gentle curl: its long edges lift slightly, like real paper. */
const CURL = 0.022;

export interface SlipGeometry {
  top: BufferGeometry;
  back: BufferGeometry;
  /** Deforms both surfaces for `roll` (0 flat, 1 rolled) and writes where the curl's axis is (local) into `center`. */
  set(roll: number, center: Vector3): void;
}

function grid(): BufferGeometry {
  const g = new BufferGeometry();
  const count = (NX + 1) * (NZ + 1);
  const uv: number[] = [];
  const index: number[] = [];
  for (let iz = 0; iz <= NZ; iz++) {
    for (let ix = 0; ix <= NX; ix++) uv.push(ix / NX, 1 - iz / NZ);
  }
  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const a = iz * (NX + 1) + ix;
      const b = a + 1;
      const c = a + NX + 1;
      const d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  g.setAttribute("position", new Float32BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("normal", new Float32BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

export function createSlipGeometry(): SlipGeometry {
  const top = grid();
  const back = grid();
  // The back faces down: reverse its winding.
  const idx = back.getIndex()!;
  for (let i = 0; i < idx.count; i += 3) {
    const t = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, t);
  }
  const { w, d, thickness } = SLIP_SIZE;
  const z0 = -d / 2;
  const z1 = d / 2;
  const p = new Vector3();
  const n = new Vector3();
  let last = -1;

  /** Position and outward (top-side) normal of the sheet at depth z, for roll r. */
  const at = (x: number, z: number, r: number) => {
    const contact = z1 - r * d;
    const lift = CURL * (1 - r) * (x / (w / 2)) ** 2;
    if (z <= contact || r <= 0) {
      p.set(x, lift, z);
      n.set(0, 1, 0);
      return;
    }
    const s = z - contact;
    const theta = s / R0;
    const rad = Math.max(0.02, R0 - (PITCH * theta) / (2 * Math.PI));
    // Centre of the curl sits above the contact line; the sheet goes forward, up and back over the top.
    p.set(x, R0 - rad * Math.cos(theta) + lift, contact + rad * Math.sin(theta));
    // The printed side faces the axis: the words end up inside the scroll.
    n.set(0, Math.cos(theta), -Math.sin(theta));
  };

  return {
    top,
    back,
    set(roll, center) {
      const r = Math.min(1, Math.max(0, roll));
      center.set(0, R0, z1 - r * d);
      if (Math.abs(r - last) < 1e-5) return;
      last = r;
      const tp = top.getAttribute("position") as Float32BufferAttribute;
      const tn = top.getAttribute("normal") as Float32BufferAttribute;
      const bp = back.getAttribute("position") as Float32BufferAttribute;
      const bn = back.getAttribute("normal") as Float32BufferAttribute;
      let i = 0;
      for (let iz = 0; iz <= NZ; iz++) {
        const z = z0 + (iz / NZ) * d;
        for (let ix = 0; ix <= NX; ix++) {
          const x = -w / 2 + (ix / NX) * w;
          at(x, z, r);
          tp.setXYZ(i, p.x, p.y, p.z);
          tn.setXYZ(i, n.x, n.y, n.z);
          bp.setXYZ(i, p.x - n.x * thickness, p.y - n.y * thickness, p.z - n.z * thickness);
          bn.setXYZ(i, -n.x, -n.y, -n.z);
          i++;
        }
      }
      tp.needsUpdate = true;
      tn.needsUpdate = true;
      bp.needsUpdate = true;
      bn.needsUpdate = true;
      top.computeBoundingSphere();
      back.computeBoundingSphere();
    },
  };
}
