import { BufferGeometry, Path, Shape, ShapeGeometry } from "three";

/** Traces a rounded rectangle centred on (cx, cy) into a Shape or a Path (for holes), counter-clockwise. */
function trace<T extends Path>(p: T, w: number, h: number, r: number, cx: number, cy: number, clockwise: boolean): T {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const x1 = cx + w / 2;
  const y1 = cy + h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  if (!clockwise) {
    p.moveTo(x0 + rr, y0);
    p.lineTo(x1 - rr, y0);
    p.absarc(x1 - rr, y0 + rr, rr, -Math.PI / 2, 0, false);
    p.lineTo(x1, y1 - rr);
    p.absarc(x1 - rr, y1 - rr, rr, 0, Math.PI / 2, false);
    p.lineTo(x0 + rr, y1);
    p.absarc(x0 + rr, y1 - rr, rr, Math.PI / 2, Math.PI, false);
    p.lineTo(x0, y0 + rr);
    p.absarc(x0 + rr, y0 + rr, rr, Math.PI, Math.PI * 1.5, false);
  } else {
    p.moveTo(x0 + rr, y0);
    p.absarc(x0 + rr, y0 + rr, rr, Math.PI * 1.5, Math.PI, true);
    p.lineTo(x0, y1 - rr);
    p.absarc(x0 + rr, y1 - rr, rr, Math.PI, Math.PI / 2, true);
    p.lineTo(x1 - rr, y1);
    p.absarc(x1 - rr, y1 - rr, rr, Math.PI / 2, 0, true);
    p.lineTo(x1, y0 + rr);
    p.absarc(x1 - rr, y0 + rr, rr, 0, -Math.PI / 2, true);
  }
  p.closePath();
  return p;
}

export function roundedRectShape(w: number, h: number, r: number, cx = 0, cy = 0): Shape {
  return trace(new Shape(), w, h, r, cx, cy, false);
}

/** The same outline wound the other way, for use as a hole. */
export function roundedRectHole(w: number, h: number, r: number, cx = 0, cy = 0): Path {
  return trace(new Path(), w, h, r, cx, cy, true);
}

/** Remaps a flat geometry's UVs (shape coordinates) to 0–1 over its bounding box, so a texture fills it once. */
export function fitUVs(geo: BufferGeometry): BufferGeometry {
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  const uv = geo.getAttribute("uv");
  const pos = geo.getAttribute("position");
  const w = b.max.x - b.min.x || 1;
  const h = b.max.y - b.min.y || 1;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - b.min.x) / w, (pos.getY(i) - b.min.y) / h);
  uv.needsUpdate = true;
  return geo;
}

/** A flat rounded rectangle with 0–1 UVs (a display, a decal). */
export function roundedRectGeometry(w: number, h: number, r: number, segments = 12): ShapeGeometry {
  return fitUVs(new ShapeGeometry(roundedRectShape(w, h, r), segments)) as ShapeGeometry;
}
