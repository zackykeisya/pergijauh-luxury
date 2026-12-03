import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makePlateTexture, makeSeatTexture } from '../utils/proceduralTextures';

/* ============================================================
   UTIL GEOMETRI
   ============================================================ */
const ext = (shape, depth, b = .03, bs = 2, deform = null) => {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: bs,
    curveSegments: 24,
  });
  g.translate(0, 0, -depth / 2);
  if (deform) deform(g);
  return toCreasedNormals(g, Math.PI / 3);
};

const tube = (pts, r = .02, closed = false) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed),
    closed ? 64 : 24,
    r,
    8,
    closed
  );

const topY = (pts, x) => {
  let y = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) {
      y = Math.max(y, a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x));
    }
  }
  return y;
};

const frontGlassX = (pts, y, midX, fallback) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (a.x > midX && b.x > midX && (a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
    }
  }
  return fallback;
};

/* ============================================================
   KARAKTER BODI
   ============================================================ */
const ST = {
  hatch: { hl: .92, rk: .48, ti: .10, rr: .34, fr: .16, gw: .87 },
  van:   { hl: .26, rk: .42, ti: .05, rr: .09, fr: .13, gw: .94 },
  suv:   { hl: .60, rk: .16, ti: .04, rr: .06, fr: .06, gw: .91 },
  coupe: { hl: 1.10, rk: .92, ti: .28, rr: .95, fr: .26, gw: .85 },
};

/* ============================================================
   BUILD SILHOUET BODI
   ============================================================ */
function buildImpl(m) {
  const s = ST[m.style];
  const F = m.L / 2;
  const { wb, gc, wr, nose, hood, belt, H, tail } = m;
  const xf = wb / 2, xr = -xf;
  const ar = wr + .065;
  const hh = H - belt;
  const cf = F - (m.id === 'hiace' ? .62 : s.hl);
  const rf = cf - s.rk;
  const cr = -F + s.ti;
  const rr = cr + s.rr;
  const gw = m.W * s.gw;

  const hoodSlope = m.hoodSlope ?? .02;
  const roofArc = m.roofArc ?? .03;
  const greenhouseInset = m.greenhouseInset ?? .06;
  const tailCut = m.tailCut ?? .06;
  const archStyle = m.wheelArchStyle ?? 'round';
  const stepNose = m.stepNose ?? 0;

  const b = new THREE.Shape();
  const arch = (x) => {
    b.lineTo(x - ar, gc);
    if (archStyle === 'boxy') {
      const t = wr + ar - .02;
      b.lineTo(x - ar, t - .10);
      b.quadraticCurveTo(x - ar, t, x - ar + .10, t);
      b.lineTo(x + ar - .10, t);
      b.quadraticCurveTo(x + ar, t, x + ar, t - .10);
    } else {
      b.absarc(x, wr, ar, Math.PI, 0, true);
    }
    b.lineTo(x + ar, gc);
  };
  b.moveTo(-F, gc);
  arch(xr);
  arch(xf);
  b.lineTo(F, gc);
  b.lineTo(F, nose);

  if (m.style === 'van') {
    if (stepNose > 0) {
      b.quadraticCurveTo(F, nose + .04, F - .05, nose + .06);
      b.lineTo(F - .12, nose + stepNose);
      b.lineTo(cf + .12, hood - .02);
      b.quadraticCurveTo(cf, hood, cf, hood);
    } else {
      b.quadraticCurveTo(F, nose + .02, F - .12, nose + .06);
      b.bezierCurveTo(F - .40, nose + .10, cf + .30, hood - hoodSlope * .35, cf, hood);
    }
  } else if (m.style === 'suv') {
    b.quadraticCurveTo(F, nose + .02, F - .04, nose + .03);
    b.lineTo(cf + .08, hood - hoodSlope * .5);
    b.quadraticCurveTo(cf + .02, hood, cf, hood);
  } else if (m.style === 'coupe') {
    b.quadraticCurveTo(F, nose + .02, F - .08, nose + .04);
    b.bezierCurveTo(F - .30, nose + .10, cf + .35, hood - hoodSlope * .35, cf, hood);
  } else {
    b.quadraticCurveTo(F, nose + .02, F - s.fr, nose + .03);
    const hl = F - s.fr - cf;
    b.bezierCurveTo(
      F - s.fr - hl * .35, hood + .012,
      cf + hl * .35, hood - .02,
      cf, hood
    );
  }

  b.lineTo(cr, belt);
  b.lineTo(-F + .05, tail);
  b.quadraticCurveTo(-F, tail, -F, tail - .1 - tailCut);
  b.lineTo(-F, gc);

  const c = new THREE.Shape();
  c.moveTo(cf, belt - .03);
  if (m.style === 'coupe') {
    c.bezierCurveTo(cf - s.rk * .55, belt + hh * .35, rf + s.rk * .25, H - hh * .10, rf, H);
  } else if (m.style === 'van') {
    c.bezierCurveTo(cf - s.rk * .25, belt + hh * .45, rf + s.rk * .10, H - hh * .10, rf, H);
  } else if (m.style === 'suv') {
    c.bezierCurveTo(cf - s.rk * .20, belt + hh * .40, rf + s.rk * .08, H - hh * .10, rf, H);
  } else {
    c.bezierCurveTo(cf - s.rk * .40, belt + hh * .40, rf + s.rk * .15, H - hh * .15, rf, H);
  }
  c.quadraticCurveTo((rf + rr) / 2, H + roofArc, rr, H);
  if (m.style === 'coupe') {
    c.bezierCurveTo(rr - s.rr * .55, H - hh * .15, cr + s.rr * .35, belt + hh * .40, cr, belt - .03);
  } else if (m.style === 'van') {
    c.bezierCurveTo(rr - s.rr * .40, H - hh * .08, cr + s.rr * .25, belt + hh * .45, cr, belt - .03);
  } else {
    c.bezierCurveTo(rr - s.rr * .50, H - hh * .10, cr + s.rr * .30, belt + hh * .45, cr, belt - .03);
  }
  c.closePath();
  const pts = c.getPoints(48);

  const rs = new THREE.Shape();
  rs.moveTo(rf + .04, H - .05);
  rs.lineTo(rf, H);
  rs.quadraticCurveTo((rf + rr) / 2, H + roofArc, rr, H);
  rs.lineTo(rr, H - .05);
  rs.quadraticCurveTo((rf + rr) / 2, H - .02, rf + .04, H - .05);

  const dF0 = m.style === 'van' ? cf - .28 : xf - ar - .03;
  const dEnd = xr + ar + .03;
  const list = [];
  if (m.doors.length === 1) {
    list.push([dF0, dF0 - (m.style === 'coupe' ? 1.20 : 1.10)]);
  } else {
    const l1 = m.style === 'van' ? .95 : (dF0 - dEnd) / 2 - .01;
    list.push([dF0, dF0 - l1], [dF0 - l1 - .02, dEnd]);
  }

  const doors = list.map(([dF, dR], i) => {
    const w = dF - dR;
    const ov = (dF > xf - ar && dR < xf + ar) || (dF > xr - ar && dR < xr + ar);
    const y0 = ov ? wr + ar + .03 : gc + .22;
    const y1 = belt + .01;
    const r = .05;
    const ps = new THREE.Shape();
    ps.moveTo(-w + r, y0);
    ps.lineTo(-r, y0);
    ps.quadraticCurveTo(0, y0, 0, y0 + r);
    ps.lineTo(0, y1 - r);
    ps.quadraticCurveTo(0, y1, -r, y1);
    ps.lineTo(-w + r, y1);
    ps.quadraticCurveTo(-w, y1, -w, y1 - r);
    ps.lineTo(-w, y0 + r);
    ps.quadraticCurveTo(-w, y0, -w + r, y0);

    const a = Math.min(dF, cf - .06);
    const z = Math.max(dR, cr + .06);
    const ty = (x) => Math.max(topY(pts, x) - .035, belt + .12);
    const poly = [
      [a, belt + .025],
      [a, ty(a)],
      ...pts.filter((p) => p.y > belt + .06 && p.x < a && p.x > z).sort((p, q) => q.x - p.x).map((p) => [p.x, p.y - .035]),
      [z, ty(z)],
      [z, belt + .025]
    ].map(([x, y]) => [x - dF, y]);
    const ws = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
    const slide = m.style === 'van' && i === 1;
    const divPos = slide ? { x: -w / 2, y: ty((dF + dR) / 2) } : null;
    return {
      dF, w, y0,
      pan: ext(ps, .04, .01, 3),
      win: ext(ws, .008, 0),
      frm: tube(poly.map(([x, y]) => [x, y, 0]), .016, true),
      slide,
      div: divPos,
      divGeo: divPos ? tube([[divPos.x, belt + .02, 0], [divPos.x, divPos.y, 0]], .02) : null,
    };
  });

  const pillarX = [];
  if (list.length > 1) pillarX.push(list[1][0] + .01);
  if (m.style === 'van') {
    for (let x = dEnd - .80; x > cr + .4; x -= .80) pillarX.push(x);
  }
  const pz = gw / 2 + .03;
  const pillarGeos = pillarX.map((x) => ({
    x,
    geo: tube([[x, belt, 0], [x, topY(pts, x) - .02, 0]], .026),
  }));

  let quarter = null;
  if (m.style !== 'van' && list.length) {
    const zq = Math.max(list[list.length - 1][1], cr + .06);
    if (zq - cr > .3) {
      const top = pts.filter((p) => p.x < zq - .001 && p.y > belt + .01).map((p) => [p.x, p.y]);
      const ty0 = topY(pts, zq);
      if (top.length > 2 && Number.isFinite(ty0)) {
        const poly = [[zq, belt - .03], [zq, ty0], ...top, [cr, belt - .03]];
        const cx = poly.reduce((acc, p) => acc + p[0], 0) / poly.length;
        const cy = poly.reduce((acc, p) => acc + p[1], 0) / poly.length;
        const sc = m.quarterScale ?? (m.style === 'coupe' ? .74 : .56);
        const qs = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
        qs.holes.push(
          new THREE.Path(poly.map(([x, y]) => new THREE.Vector2(cx + (x - cx) * sc, cy + (y - cy) * sc)))
        );
        quarter = ext(qs, .03, .006, 1);
      }
    }
  }

  const tf = m.taperF ?? .10;
  const tr = m.taperR ?? .08;
  const frontStart = Math.max(F - .38, dF0 + .02);
  const rearStart = Math.min(-F + .38, dEnd - .02);
  const deformBody = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      let k = 0;
      if (x > frontStart) {
        const t = Math.min(1.15, (x - frontStart) / (F - frontStart));
        k = tf * t * t;
      } else if (x < rearStart) {
        const t = Math.min(1.15, (rearStart - x) / (rearStart + F));
        k = tr * t * t;
      }
      if (k) p.setZ(i, p.getZ(i) * (1 - k));
    }
    p.needsUpdate = true;
  };

  const midX = (rf + rr) / 2;
  const wiperY = belt + hh * .10;
  const wiperX = frontGlassX(pts, wiperY, midX, cf - .04);

  return {
    F, cf, rf, rr, cr, gw, ar, pz,
    body: ext(b, m.W - .10, .03, 3, deformBody),
    cabin: ext(c, gw - greenhouseInset, .02),
    roof: ext(rs, gw + .04, .015),
    frame: tube(pts.map((p) => [p.x, p.y, 0]), .024, true),
    doors, pillarGeos, quarter, pts,
    wiper: { x: wiperX, y: wiperY },
    hoodSlope, roofArc, greenhouseInset, tailCut, archStyle
  };
}

function disposeBuild(g) {
  const kill = (geo) => { if (geo && geo.dispose) geo.dispose(); };
  [g.body, g.cabin, g.roof, g.frame, g.quarter].forEach(kill);
  g.doors.forEach((d) => { kill(d.pan); kill(d.win); kill(d.frm); kill(d.divGeo); });
  g.pillarGeos.forEach((p) => kill(p.geo));
}

/* ============================================================
   RODA
   ============================================================ */
function Wheel({ m, wheel, wc, side, cam, spare }) {
  const r = m.wr;
  const w = m.tw;
  const th = r * (m.tough ? .52 : .38);
  const rr = r - th;

  const tire = useMemo(() => new THREE.LatheGeometry(
    [
      [rr, -w * .45], [rr + th * .45, -w * .50], [r - .015, -w * .42],
      [r, -w * .24], [r, w * .24], [r - .015, w * .42],
      [rr + th * .45, w * .50], [rr, w * .45]
    ].map((p) => new THREE.Vector2(...p)), 56
  ), [r, w, th]);

  const tread = useMemo(() => {
    if (!m.tough) return null;
    const blocks = [];
    const n = 28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      blocks.push([Math.cos(a) * (r - .010), Math.sin(a) * (r - .010), a]);
    }
    return blocks;
  }, [m.tough, r]);

  const rimMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: wc.hex, metalness: wc.metal, roughness: wc.rough }),
    [wc.hex, wc.metal, wc.rough]
  );

  useEffect(() => () => { tire.dispose(); }, [tire]);
  useEffect(() => () => { rimMat.dispose(); }, [rimMat]);

  return (
    <group rotation={[spare ? 0 : -side * cam, 0, 0]}>
      <group rotation={[0, spare ? -Math.PI / 2 : side < 0 ? Math.PI : 0, 0]}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={tire}>
            <meshStandardMaterial color="#0d0d0e" roughness={.95} side={THREE.DoubleSide} />
          </mesh>
          {tread && tread.map(([cx, cz, a], i) => (
            <mesh key={i} position={[cx, 0, cz]} rotation={[0, -a, 0]}>
              <boxGeometry args={[.035, w * .60, .05]} />
              <meshStandardMaterial color="#141414" roughness={1} />
            </mesh>
          ))}
          <mesh material={rimMat}>
            <cylinderGeometry args={[rr, rr, w * .9, 40, 1, true]} />
          </mesh>
          <mesh position={[0, -w * .02, 0]}>
            <cylinderGeometry args={[rr * .96, rr * .96, .015, 36]} />
            <meshStandardMaterial color="#0c0c0d" roughness={.8} metalness={.4} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} material={rimMat} position={[0, k * w * .45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[rr, wheel.lip + .006, 10, 40]} />
            </mesh>
          ))}
          {wheel.n === 0 ? (
            <>
              <mesh material={rimMat} position={[0, w * .12, 0]}>
                <cylinderGeometry args={[rr * .92, rr * .92, .025, 40]} />
              </mesh>
              <mesh material={rimMat} position={[0, w * .18, 0]}>
                <cylinderGeometry args={[.10, .10, .035, 20]} />
              </mesh>
            </>
          ) : (
            Array.from({ length: wheel.n }, (_, i) => (
              <group key={i} rotation={[0, (i * Math.PI * 2) / wheel.n, 0]}>
                <mesh material={rimMat} position={[rr * .45, w * .12, 0]}>
                  <boxGeometry args={[rr * .85, .03, wheel.sw]} />
                </mesh>
              </group>
            ))
          )}
          <mesh material={rimMat} position={[0, w * .16, 0]}>
            <cylinderGeometry args={[.065, .065, .05, 20]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.2566) * .035, w * .20, Math.sin(i * 1.2566) * .035]}>
              <cylinderGeometry args={[.008, .008, .02, 6]} />
              <meshStandardMaterial color="#222" metalness={1} roughness={.3} />
            </mesh>
          ))}
          <mesh position={[0, -.04, 0]}>
            <cylinderGeometry args={[rr * .78, rr * .78, .02, 32]} />
            <meshStandardMaterial color="#8a8a8e" metalness={.9} roughness={.4} />
          </mesh>
          <mesh position={[0, -.04, 0]} rotation={[Math.PI / 2, 0, .3]}>
            <torusGeometry args={[rr * .78, .03, 8, 16, 1.2]} />
            <meshStandardMaterial color="#b3261e" roughness={.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ============================================================
   HELPER ROUNDED BOX
   ============================================================ */
const B = ({ a, p, r = .02, rot, material, children }) => {
  const minDim = Math.min(...a);
  if (minDim < .06 || r < .012) {
    return (
      <mesh position={p} rotation={rot} material={material}>
        <boxGeometry args={a} />
        {children}
      </mesh>
    );
  }
  return (
    <RoundedBox
      args={a}
      radius={Math.min(r, minDim / 2 - .002)}
      smoothness={4}
      position={p}
      rotation={rot}
      material={material}
    >
      {children}
    </RoundedBox>
  );
};

/* ============================================================
   INTERIOR: JOK & DASBOR (Disesuaikan ke floorY)
   ============================================================ */
function Seat({ x, z, ih, texMat }) {
  const seatW = .48;
  const seatL = .50;
  const backH = ih * 1.1;

  return (
    <group position={[x, 0, z]}>
      {/* Kaki Kursi (Rel) */}
      <B a={[.35, .06, .35]} r={.02} p={[0, .03, 0]} material={texMat} />
      
      {/* Alas Duduk */}
      <B a={[seatL - .1, .08, seatW - .1]} r={.02} p={[0, .08, 0]} material={texMat} />
      <B a={[seatL, .12, seatW]} r={.06} p={[0, .14, 0]} material={texMat} />
      <B a={[seatL - .06, .16, .08]} r={.04} p={[0, .16, seatW/2 - .04]} material={texMat} rot={[0, 0, -.1]} />
      <B a={[seatL - .06, .16, .08]} r={.04} p={[0, .16, -seatW/2 + .04]} material={texMat} rot={[0, 0, .1]} />

      {/* Sandaran Punggung */}
      <group position={[-.22, .20, 0]} rotation={[0, 0, .18]}>
        <B a={[.12, backH, seatW - .08]} r={.05} p={[0, backH / 2, 0]} material={texMat} />
        <B a={[.16, backH - .1, .10]} r={.04} p={[.02, backH / 2, seatW/2 - .05]} material={texMat} rot={[0, -.1, 0]} />
        <B a={[.16, backH - .1, .10]} r={.04} p={[.02, backH / 2, -seatW/2 + .05]} material={texMat} rot={[0, .1, 0]} />
        
        {/* Headrest */}
        <group position={[.02, backH + .05, 0]}>
          <mesh material={texMat} position={[0, -.06, .12]}><cylinderGeometry args={[.015, .015, .1, 8]} /></mesh>
          <mesh material={texMat} position={[0, -.06, -.12]}><cylinderGeometry args={[.015, .015, .1, 8]} /></mesh>
          <B a={[.12, .22, .32]} r={.06} p={[0, .08, 0]} material={texMat} />
        </group>
      </group>
    </group>
  );
}

function SteeringWheel({ m, gw, texMat, floorY }) {
  const r = .16;
  return (
    <group position={[m.cf - .42, floorY + .45, gw * .22]} rotation={[0, 0, -.6]}>
      <mesh material={texMat} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[r, .018, 12, 32]} />
      </mesh>
      <mesh material={texMat} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[.05, .05, .04, 16]} />
      </mesh>
      <mesh material={texMat} position={[0, -.08, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[.04, .02, r * 1.6]} />
      </mesh>
      <mesh material={texMat} position={[.06, .04, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[.04, .02, r * 1.6]} />
      </mesh>
      <mesh material={texMat} position={[-.06, .04, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[.04, .02, r * 1.6]} />
      </mesh>
    </group>
  );
}

/* ============================================================
   MODEL UTAMA
   ============================================================ */
export default function CarProceduralModel({
  model: m, paint, wheel, wheelColor, stance, interior, plate, open
}) {
  const g = useMemo(() => buildImpl(m), [m.id]);
  useEffect(() => () => disposeBuild(g), [g]);

  const pm = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paint.hex),
    metalness: Math.min(paint.metal, .85) * .7,
    roughness: paint.rough,
    clearcoat: 1,
    clearcoatRoughness: .05,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  }), [paint.hex, paint.metal, paint.rough]);

  useEffect(() => () => { pm.dispose(); }, [pm]);

  const { F, cf, rf, rr, cr, gw, ar, pz, doors } = g;
  const refs = useRef({});
  const awn = useRef();
  const cur = useRef(0);

  const seatTex = useMemo(() => makeSeatTexture(interior.hex), [interior.hex]);
  const matSeat = useMemo(() => new THREE.MeshStandardMaterial({
    map: seatTex,
    bumpMap: seatTex,
    bumpScale: .015,
    roughness: .65,
    metalness: .1,
  }), [seatTex]);

  useEffect(() => () => { seatTex.dispose(); matSeat.dispose(); }, [seatTex, matSeat]);

  const plateTex = useMemo(() => makePlateTexture(plate), [plate?.front, plate?.back]);

  const mt = useMemo(() => ({
    glass: new THREE.MeshPhysicalMaterial({
      color: '#101b24', transparent: true, opacity: .48,
      roughness: .04, metalness: .30, clearcoat: 1,
      depthWrite: false, side: THREE.DoubleSide
    }),
    dark: new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: .55, metalness: .25 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#d4d4da', metalness: 1, roughness: .12 }),
    head: new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffe9a8', emissiveIntensity: .7, roughness: .1 }),
    tail: new THREE.MeshStandardMaterial({ color: '#b3121a', emissive: '#ff1a24', emissiveIntensity: .55, roughness: .2 }),
    mat: new THREE.MeshStandardMaterial({ color: '#141312', roughness: 1 }),
    fender: new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: .85 }),
    amber: new THREE.MeshStandardMaterial({ color: '#ff8c00', emissive: '#ff8c00', emissiveIntensity: .4, roughness: .3 }),
    exhaust: new THREE.MeshStandardMaterial({ color: '#b8b8bc', metalness: .9, roughness: .3 }),
    mirror: new THREE.MeshPhysicalMaterial({ color: '#aac4d8', metalness: .9, roughness: .1 }),
    liner: new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 1, side: THREE.DoubleSide }),
    awning: new THREE.MeshStandardMaterial({ color: '#b8442e', roughness: .9, side: THREE.DoubleSide }),
    awningRoll: new THREE.MeshStandardMaterial({ color: '#2e3a2a', roughness: .8 }),
    dashPad: new THREE.MeshStandardMaterial({ color: '#1c1a19', roughness: .8, bumpMap: seatTex, bumpScale: .01 }),
  }), [seatTex]);

  useEffect(() => () => {
    Object.values(mt).forEach((mat) => mat.dispose());
  }, [mt]);

  const st = m.style;
  const Wd = m.W;
  const hh = m.H - m.belt;
  const ih = Math.min(.50, hh * .45);

  /* === PERBAIKAN 1: Titik Referensi Lantai Kabin (floorY) === */
  // Lantai kabin diasumsikan berada sedikit di atas ground clearance (gc)
  const floorY = m.gc + .05;
  // Tinggi kabin dari lantai ke garis pinggang (belt)
  const cabinHeight = m.belt - floorY;

  // Posisi X (maju-mundur) Jok
  const sx1 = cf - .70; 
  const sx2 = sx1 - 1.0; 
  const seatZ = Math.min(Wd * .28, gw / 2 - .26); // Jarak ke samping (Z)

  const rackL = (rf - rr) * .85;
  const rackX = (rf + rr) / 2;

  const fy = (m.nose + m.hood) / 2;
  const zIn = Wd / 2 - .22 - m.tw / 2 - .04;
  const zOut = Wd / 2 - .02;
  const zDoor = Wd / 2 - .035;

  const acc = useMemo(() => ({
    bar: tube([
      [F + .10, m.gc + .22, -Wd * .36],
      [F + .17, m.gc + .60, -Wd * .30],
      [F + .17, m.gc + .60, Wd * .30],
      [F + .10, m.gc + .22, Wd * .36]
    ], .03),
    bull: [1, -1].map((s) => tube([
      [0, .05, s * Wd * .38],
      [.05, .40, s * Wd * .34],
      [.05, .40, s * Wd * .10],
      [.05, .05, s * Wd * .10]
    ], .028)),
    bullTop: tube([[.05, .40, -Wd * .34], [.05, .40, Wd * .34]], .028),
  }), [m.id]);

  useEffect(() => () => {
    acc.bar.dispose(); acc.bullTop.dispose(); acc.bull.forEach((t) => t.dispose());
  }, [acc]);

  useFrame((_, dt) => {
    cur.current += ((open ? 1 : 0) - cur.current) * Math.min(1, dt * 4);
    const o = cur.current;
    const r = refs.current;
    for (const key in r) {
      const d = r[key];
      if (!d) continue;
      const u = d.userData;
      if (u.slide) {
        d.position.x = u.x0 - o * u.slide;
        d.position.z = u.z0 + u.s * o * .12;
      } else {
        d.rotation.y = u.s * o * 1.05;
      }
    }
    if (awn.current) awn.current.scale.z = Math.max(.03, o);
  });

  return (
    <group>
      {[m.wb / 2, -m.wb / 2].flatMap((x) => [1, -1].map((s) => (
        <group key={`${x}${s}`} position={[x, m.wr, s * (Wd / 2 - .22 + stance.track)]}>
          <Wheel m={m} wheel={wheel} wc={wheelColor} side={s} cam={stance.cam} />
        </group>
      )))}

      <group position={[0, stance.dy, 0]}>
        {/* BODI LUAR */}
        <mesh geometry={g.body} material={pm} />

        {[m.wb / 2, -m.wb / 2].flatMap((x) => [1, -1].map((s) => (
          <group key={`w${x}${s}`} position={[x, m.wr, 0]}>
            <mesh material={mt.mat} position={[0, 0, s * zIn]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[ar, ar, .02, 32]} />
            </mesh>
            <mesh material={mt.liner} position={[0, 0, s * (zIn + zOut) / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[ar - .012, ar - .012, zOut - zIn, 32, 1, true]} />
            </mesh>
            <mesh material={pm} position={[0, 0, s * (Wd / 2 - .01)]}>
              <torusGeometry args={[ar + .015, .025, 8, 32, Math.PI]} />
            </mesh>
          </group>
        )))}

        {/* Kaca & Atap */}
        <mesh geometry={g.cabin} material={mt.glass} />
        <mesh geometry={g.roof} material={pm} />

        {/* ================= INTERIOR (Diperbaiki ke floorY) ================= */}
        
        {/* 1. Karpet Lantai Kabin */}
        <mesh material={mt.mat} position={[(cf + cr) / 2, floorY + .01, 0]}>
          <boxGeometry args={[cf - cr - .15, .02, gw - .2]} />
        </mesh>

        {/* Panel Dinding Belakang (Kargo) */}
        {['van', 'suv'].includes(st) && (
          <mesh material={mt.mat} position={[cr + .1, floorY + cabinHeight * .5, 0]}>
            <boxGeometry args={[.02, cabinHeight, gw - .2]} />
          </mesh>
        )}

        {/* 2. Jok Depan & Belakang (Base diletakkan di lantai kabin) */}
        <group position={[0, floorY, 0]}>
          <Seat x={sx1} z={seatZ} ih={ih} texMat={matSeat} />
          <Seat x={sx1} z={-seatZ} ih={ih} texMat={matSeat} />
          
          {st !== 'coupe' && (
            <>
              <Seat x={sx2} z={seatZ} ih={ih} texMat={matSeat} />
              <Seat x={sx2} z={-seatZ} ih={ih} texMat={matSeat} />
              {['van', 'suv'].includes(st) && (
                 <Seat x={sx2} z={0} ih={ih} texMat={matSeat} />
              )}
            </>
          )}
        </group>

        {/* 3. Dashboard & Konsol Tengah */}
        <group position={[cf - .15, floorY, 0]}>
          {/* Dash Pad Atas (Melandai, tidak menembus kaca) */}
          <B a={[.40, .15, gw - .25]} r={.04} p={[-.05, cabinHeight - .1, 0]} material={mt.dashPad} rot={[0, 0, -.15]} />
          
          {/* Instrument Cluster (Di depan pengemudi) */}
          <group position={[-.1, cabinHeight - .15, seatZ]}>
             <B a={[.08, .15, .30]} r={.02} p={[0, 0, 0]} material={mt.dark} />
             <mesh material={mt.glass} position={[-.045, 0, 0]} rotation={[0, Math.PI/2, 0]}>
               <planeGeometry args={[.24, .10]} />
             </mesh>
          </group>

          {/* Center Console (Antara pengemudi & penumpang) */}
          <group position={[.15, 0, 0]}>
            <B a={[.6, .20, .24]} r={.04} p={[0, .1, 0]} material={mt.mat} />
            {/* Gear Stick */}
            <mesh material={mt.dark} position={[.1, .22, 0]}>
              <cylinderGeometry args={[.015, .02, .15, 8]} />
            </mesh>
            <mesh material={mt.dark} position={[.1, .30, 0]}>
              <sphereGeometry args={[.035, 16, 16]} />
            </mesh>
            {/* Handbrake */}
            <mesh material={mt.dark} position={[-.05, .22, 0]} rotation={[0, 0, .3]}>
              <cylinderGeometry args={[.012, .015, .20, 8]} />
            </mesh>
          </group>
        </group>

        {/* 4. Setir */}
        <SteeringWheel m={m} gw={gw} texMat={mt.dark} floorY={floorY} />

        {/* ================= PINTU ================= */}
        {doors.flatMap((d, i) => [1, -1].map((s) => (
          <group
            key={`${i}${s}`}
            ref={(el) => { refs.current[`${i}${s}`] = el; }}
            position={[d.dF, 0, s * zDoor]}
            userData={{ s, x0: d.dF, z0: s * zDoor, slide: d.slide ? d.w * .55 : 0 }}
          >
            <mesh geometry={d.pan} material={pm} />
            
            {/* Inner Door Trim */}
            <group position={[0, 0, -s * .022]}>
              <mesh material={mt.mat} position={[-d.w / 2, floorY + (m.belt - floorY) / 2, 0]}>
                <boxGeometry args={[d.w - .08, m.belt - floorY - .04, .02]} />
              </mesh>
              <B a={[.35, .06, .08]} r={.02} p={[-d.w + .4, floorY + .25, s * .04]} material={mt.dashPad} />
              <B a={[.12, .03, .02]} r={.01} p={[-d.w + .2, floorY + .35, s * .035]} material={mt.chrome} />
            </group>

            {/* Kaca & Bingkai */}
            <group position={[0, 0, s * (gw / 2 + .03 - zDoor)]}>
              <mesh geometry={d.win} material={mt.glass} />
              <mesh geometry={d.frm} material={mt.dark} />
              {d.divGeo && <mesh material={mt.dark} geometry={d.divGeo} />}
            </group>

            {/* Handle Pintu */}
            <B a={[.20, .05, .012]} r={.005} p={[-d.w + .18, m.belt - .10, s * .026]} material={mt.dark} />
            <B a={[.16, .03, .025]} r={.01} p={[-d.w + .18, m.belt - .10, s * .040]} material={mt.chrome} />
          </group>
        )))}

        {/* ================= EKSTERIOR ================= */}
        {[1, -1].map((s) => (
          <group key={s}>
            {st === 'hatch' && (
              <>
                <mesh material={mt.head} position={[F - .03, fy, s * Wd * .30]} scale={[.45, 1, 1]}>
                  <sphereGeometry args={[.11, 24, 16]} />
                </mesh>
                <mesh material={mt.chrome} position={[F - .015, fy, s * Wd * .30]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[.115, .012, 8, 28]} />
                </mesh>
              </>
            )}
            {st === 'van' && m.id !== 'hiace' && (
              <B a={[.05, .16, .34]} r={.03} p={[F - .02, fy, s * Wd * .33]} material={mt.head} />
            )}
            {st === 'van' && m.id === 'hiace' && (
              <>
                <mesh material={mt.head} position={[F - .03, fy - .02, s * Wd * .33]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[.085, .085, .05, 20]} />
                </mesh>
                <mesh material={mt.chrome} position={[F - .01, fy - .02, s * Wd * .33]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[.09, .012, 8, 24]} />
                </mesh>
                <B a={[.04, .10, .08]} r={.01} p={[F - .02, fy - .12, s * Wd * .42]} material={mt.amber} />
              </>
            )}
            {st === 'suv' && (
              <>
                <mesh material={mt.head} position={[F - .03, fy - .04, s * Wd * .33]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[.10, .10, .06, 24]} />
                </mesh>
                <mesh material={mt.dark} position={[F - .01, fy - .04, s * Wd * .33]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[.105, .016, 8, 28]} />
                </mesh>
              </>
            )}
            {st === 'coupe' && (
              <B a={[.05, .07, .36]} r={.03} p={[F - .06, fy + .03, s * Wd * .31]} rot={[0, 0, -.12]} material={mt.head} />
            )}
            {st === 'hatch' && (
              <B a={[.05, .12, .26]} r={.02} p={[-F + .01, m.tail - .14, s * Wd * .36]} material={mt.tail} />
            )}
            {st === 'van' && (
              <B a={[.05, .34, .12]} r={.02} p={[-F + .01, m.tail - .28, s * (Wd / 2 - .10)]} material={mt.tail} />
            )}
            {st === 'suv' && (
              <B a={[.05, .20, .12]} r={.02} p={[-F + .01, m.tail - .18, s * (Wd / 2 - .10)]} material={mt.tail} />
            )}
            {st === 'coupe' && (
              <B a={[.05, .10, .34]} r={.02} p={[-F + .02, m.tail - .10, s * Wd * .30]} material={mt.tail} />
            )}
            {m.id !== 'hiace' && (
              <B a={[.03, .04, .08]} r={.01} p={[F - .01, fy - .10, s * Wd * .42]} material={mt.amber} />
            )}
          </group>
        ))}
        
        <mesh material={mt.exhaust} position={[-F - .03, m.gc + .08, Wd * .30]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[.035, .035, .12, 16]} />
        </mesh>
        {st === 'hatch' && (
          <>
            <B a={[.04, .12, Wd * .40]} r={.02} p={[F - .02, fy - .02, 0]} material={mt.dark} />
            <B a={[.035, .145, Wd * .43]} r={.02} p={[F - .035, fy - .02, 0]} material={mt.chrome} />
            <B a={[.03, .025, Wd * .80]} r={.01} p={[F + .01, m.gc + .20, 0]} material={mt.chrome} />
          </>
        )}
        {st === 'van' && m.id !== 'hiace' && (
          <>
            <B a={[.04, .10, Wd * .40]} r={.02} p={[F - .01, fy - .02, 0]} material={mt.dark} />
            <mesh material={mt.chrome} position={[F + .012, fy + .13, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[.05, .05, .012, 20]} />
            </mesh>
          </>
        )}
        {st === 'van' && m.id === 'hiace' && (
          <>
            <B a={[.04, .14, Wd * .50]} r={.02} p={[F - .02, fy - .02, 0]} material={mt.dark} />
            {[-2, -1, 0, 1, 2].map((k) => (
              <B key={k} a={[.02, .10, .03]} r={.005} p={[F + .01, fy - .02, k * Wd * .08]} material={mt.chrome} />
            ))}
          </>
        )}
        {st === 'suv' && (
          <>
            <B a={[.05, .30, Wd * .36]} r={.02} p={[F - .01, fy - .06, 0]} material={mt.dark} />
            {[-2, -1, 0, 1, 2].map((k) => (
              <B key={k} a={[.03, .26, .04]} r={.012} p={[F + .02, fy - .06, k * Wd * .075]} material={mt.chrome} />
            ))}
          </>
        )}
        {st === 'coupe' && (
          <B a={[.05, .09, Wd * .60]} r={.02} p={[F - .03, m.gc + .26, 0]} material={mt.dark} />
        )}

        <B a={[.14, .15, Wd - .12]} r={.06} p={[F - .03, m.gc + .10, 0]} material={st === 'coupe' ? pm : mt.dark} />
        <B a={[.14, .15, Wd - .12]} r={.06} p={[-F + .03, m.gc + .10, 0]} material={mt.dark} />

        <mesh position={[F + .045, m.gc + .27, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[.50, .11]} />
          <meshStandardMaterial map={plateTex} roughness={.4} />
        </mesh>
        <mesh position={[-F - .045, m.gc + .27, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[.50, .11]} />
          <meshStandardMaterial map={plateTex} roughness={.4} />
        </mesh>

        {m.extras.includes('rack') && (
          <group position={[rackX, m.H + .07, 0]}>
            {[1, -1].map((s) => (
              <B key={s} a={[rackL, .04, .04]} r={.015} p={[0, 0, s * gw * .45]} material={mt.dark} />
            ))}
            {[-.4, -.13, .13, .4].map((k) => (
              <B key={k} a={[.05, .04, gw * .92]} r={.015} p={[k * rackL, 0, 0]} material={mt.dark} />
            ))}
            {[-.45, .45].flatMap((k) => [1, -1].map((s) => (
              <mesh key={`${k}${s}`} material={mt.dark} position={[k * rackL, -.04, s * gw * .45]}>
                <cylinderGeometry args={[.014, .014, .07, 6]} />
              </mesh>
            )))}
          </group>
        )}

        {m.extras.includes('awning') && (
          <group position={[rackX, m.H - .05, gw / 2 + .04]}>
            <mesh material={mt.awningRoll} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[.06, .06, rackL, 12]} />
            </mesh>
            <group ref={awn} scale={[1, 1, .03]}>
              <B a={[rackL, .015, 1.60]} r={.005} p={[0, -.10, .80]} rot={[.14, 0, 0]} material={mt.awning} />
            </group>
          </group>
        )}

        {m.extras.includes('bar') && (
          <group position={[F + .15, m.gc + .05, 0]}>
             {acc.bull.map((geo, i) => (
              <mesh key={i} material={mt.dark} geometry={geo} />
            ))}
            <mesh material={mt.dark} geometry={acc.bullTop} />
          </group>
        )}

        {m.extras.includes('spare') && (
          <group position={[-F - .14, m.wr + .55, 0]}>
            <Wheel m={m} wheel={wheel} wc={wheelColor} side={1} cam={0} spare />
          </group>
        )}

        {m.extras.includes('spoiler') && (
          <group position={[-F + .25, m.tail + .10, 0]}>
            <B a={[.26, .035, Wd * .72]} r={.015} rot={[0, 0, .12]} material={pm} />
            {[1, -1].map((s) => (
              <mesh key={s} material={mt.dark} position={[0, -.06, s * Wd * .28]}>
                <boxGeometry args={[.04, .12, .04]} />
              </mesh>
            ))}
          </group>
        )}

        {m.overfender && [m.wb / 2, -m.wb / 2].flatMap((x) => [1, -1].map((s) => (
          <group key={`of${x}${s}`} position={[x, m.wr, s * (Wd / 2 + .005)]}>
            <mesh material={pm}>
              <torusGeometry args={[ar + .02, .05, 8, 32, Math.PI]} />
            </mesh>
          </group>
        )))}

        {m.snorkel && (
          <group position={[cf - .05, m.belt + .05, Wd / 2 + .05]}>
            <mesh material={mt.dark} position={[0, .1, 0]}>
              <cylinderGeometry args={[.035, .035, hh + .20, 10]} />
            </mesh>
            <mesh material={mt.dark} position={[.05, hh * .5 + .15, 0]} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[.12, .08, .08]} />
            </mesh>
          </group>
        )}

        {m.sideSkirt && [1, -1].map((s) => (
          <B key={s} a={[rf - rr, .10, .04]} r={.01} p={[(rf + rr) / 2, m.gc + .05, s * (Wd / 2 - .01)]} material={mt.dark} />
        ))}

        {m.sideTrim && [1, -1].map((s) => (
          <B key={`trim${s}`} a={[rf - rr - .1, .035, .015]} r={.005} p={[(rf + rr) / 2, m.belt - .22, s * (Wd / 2 + .005)]} material={mt.dark} />
        ))}

        {m.sideStep && [1, -1].map((s) => (
          <B 
            key={`step${s}`} 
            a={[rf - rr - .3, .05, .12]} 
            r={.015} 
            p={[(rf + rr) / 2, m.gc - .02, s * (Wd / 2 - .02)]} 
            material={mt.dark} 
          />
        ))}

        {m.hoodCrease && [1, -1].map((s) => (
          <mesh key={`hc${s}`} material={mt.dark} position={[(F + cf) / 2 + .05, m.hood + .006, s * Wd * .22]}>
            <boxGeometry args={[F - cf - .1, .004, .015]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}