import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { makePlateTexture, makeFabricTexture } from '../utils/proceduralTextures';

/* ============================================================
   UTIL GEOMETRI
   ============================================================ */
const ext = (shape, depth, b = .03, bs = 4) => {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b,
    bevelSegments: bs, curveSegments: 32
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
};

const tube = (pts, r = .02, closed = false) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed),
    closed ? 180 : 32, r, 8, closed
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

/* ============================================================
   KARAKTER BODI PER TIPE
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
function build(m) {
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

  /* ---------- profil bawah bodi ---------- */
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

  /* moncong depan per gaya */
  if (m.style === 'van') {
    if (stepNose > 0) {
      // Caravelle T4: berundak
      b.quadraticCurveTo(F, nose + .04, F - .05, nose + .06);
      b.lineTo(F - .12, nose + stepNose);
      b.lineTo(cf + .12, hood - .02);
      b.quadraticCurveTo(cf, hood, cf, hood);
    } else {
      // HiAce: moncong miring panjang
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
    // Golf MK1: hidung pendek, kap datar
    b.quadraticCurveTo(F, nose + .02, F - s.fr, nose + .03);
    const hl = F - s.fr - cf;
    b.bezierCurveTo(
      F - s.fr - hl * .35, hood + .012,
      cf + hl * .35, hood - .02,
      cf, hood
    );
  }

  /* garis belt ke buritan */
  b.lineTo(cr, belt);
  b.lineTo(-F + .05, tail);
  b.quadraticCurveTo(-F, tail, -F, tail - .1 - tailCut);
  b.lineTo(-F, gc);

  /* ---------- profil kabin ---------- */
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

  /* ---------- panel atap ---------- */
  const rs = new THREE.Shape();
  rs.moveTo(rf + .04, H - .05);
  rs.lineTo(rf, H);
  rs.quadraticCurveTo((rf + rr) / 2, H + roofArc, rr, H);
  rs.lineTo(rr, H - .05);
  rs.quadraticCurveTo((rf + rr) / 2, H - .02, rf + .04, H - .05);

  /* ---------- pintu ---------- */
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
    return {
      dF, w,
      pan: ext(ps, .045, .01, 2),
      win: ext(ws, .008, 0),
      frm: tube(poly.map(([x, y]) => [x, y, 0]), .016, true),
      slide,
      div: slide ? { x: -w / 2, y: ty((dF + dR) / 2) } : null,
      y0
    };
  });

  const pillars = [];
  if (list.length > 1) pillars.push(list[1][0] + .01);
  if (m.style === 'van') {
    for (let x = dEnd - .80; x > cr + .4; x -= .80) pillars.push(x);
  }

  return {
    F, cf, rf, rr, cr, gw, ar,
    body: ext(b, m.W - .10),
    cabin: ext(c, gw - greenhouseInset, .02),
    roof: ext(rs, gw + .04, .015),
    frame: tube(pts.map((p) => [p.x, p.y, 0]), .018, true),
    doors, pillars, pts,
    hoodSlope, roofArc, greenhouseInset, tailCut, archStyle
  };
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
          <mesh>
            <cylinderGeometry args={[rr, rr, w * .9, 44, 1, true]} />
            <primitive object={rimMat} attach="material" />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[0, k * w * .45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[rr, wheel.lip + .006, 12, 44]} />
              <primitive object={rimMat} attach="material" />
            </mesh>
          ))}
          {wheel.n === 0 ? (
            <>
              <mesh position={[0, w * .12, 0]}>
                <cylinderGeometry args={[rr * .92, rr * .92, .025, 44]} />
                <primitive object={rimMat} attach="material" />
              </mesh>
              <mesh position={[0, w * .18, 0]}>
                <cylinderGeometry args={[.10, .10, .035, 24]} />
                <primitive object={rimMat} attach="material" />
              </mesh>
            </>
          ) : (
            Array.from({ length: wheel.n }, (_, i) => (
              <group key={i} rotation={[0, (i * Math.PI * 2) / wheel.n, 0]}>
                <mesh position={[rr * .45, w * .12, 0]}>
                  <boxGeometry args={[rr * .85, .03, wheel.sw]} />
                  <primitive object={rimMat} attach="material" />
                </mesh>
              </group>
            ))
          )}
          <mesh position={[0, w * .16, 0]}>
            <cylinderGeometry args={[.065, .065, .05, 24]} />
            <primitive object={rimMat} attach="material" />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.2566) * .035, w * .20, Math.sin(i * 1.2566) * .035]}>
              <cylinderGeometry args={[.008, .008, .02, 8]} />
              <meshStandardMaterial color="#222" metalness={1} roughness={.3} />
            </mesh>
          ))}
          <mesh position={[0, -.04, 0]}>
            <cylinderGeometry args={[rr * .78, rr * .78, .02, 40]} />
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
   HELPER
   ============================================================ */
const B = ({ a, p, r = .02, rot, children }) => (
  <RoundedBox args={a} radius={Math.min(r, Math.min(...a) / 2 - .002)} position={p} rotation={rot}>
    {children}
  </RoundedBox>
);

function Seat({ x, z, ih, tex, hex }) {
  return (
    <group position={[x, 0, z]}>
      <B a={[.50, .14, .45]} r={.05} p={[0, .07, 0]}>
        <meshStandardMaterial map={tex} roughness={.7} />
      </B>
      <B a={[.10, ih, .42]} r={.04} p={[-.22, ih / 2 + .10, 0]} rot={[0, 0, .12]}>
        <meshStandardMaterial map={tex} roughness={.7} />
      </B>
      <B a={[.08, .13, .22]} r={.03} p={[-.20 - ih * .12, ih + .18, 0]}>
        <meshStandardMaterial color={hex} roughness={.6} />
      </B>
    </group>
  );
}

/* ============================================================
   MODEL UTAMA
   ============================================================ */
export default function CarProceduralModel({ model: m, paint, wheel, wheelColor, stance, interior, plate, open }) {
  /* ---------- FIX BUG #1: SATU material paint untuk SEMUA mesh bodi ----------
     - g HANYA di-memo dari [m.id] supaya rebuild geometri cuma saat ganti model.
     - pm di-memo dari [paint] (objek paint dari parent, atau fallback ke primitif).
       Setiap ganti warna → pm baru → semua <primitive object={pm}> otomatis update.
     - Tidak ada inline <meshPhysicalMaterial> untuk paint. Tidak ada shared stale material.
  */
  const modelKey = m.id;
  const g = useMemo(() => build(m), [modelKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const pm = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: paint.hex,
    metalness: paint.metal,
    roughness: paint.rough,
    clearcoat: 1,
    clearcoatRoughness: .05,
    side: THREE.DoubleSide,
  }), [paint.hex, paint.metal, paint.rough]);

  const { F, cf, rf, rr, cr, gw, ar, doors } = g;
  const refs = useRef({});
  const awn = useRef();
  const cur = useRef(0);

  const fab = useMemo(() => makeFabricTexture(interior.hex), [interior.hex]);
  const plateTex = useMemo(() => makePlateTexture(plate), [plate]);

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
  }), []);

  /* helper — SEMUA paint pakai <primitive object={pm}> */
  const Paint = () => <primitive object={pm} attach="material" />;
  const Dark = () => <primitive object={mt.dark} attach="material" />;
  const Chrome = () => <primitive object={mt.chrome} attach="material" />;
  const Glass = () => <primitive object={mt.glass} attach="material" />;
  const Mat = () => <primitive object={mt.mat} attach="material" />;
  const Fender = () => <primitive object={mt.fender} attach="material" />;
  const Head = () => <primitive object={mt.head} attach="material" />;
  const Tail = () => <primitive object={mt.tail} attach="material" />;
  const Amber = () => <primitive object={mt.amber} attach="material" />;
  const Exhaust = () => <primitive object={mt.exhaust} attach="material" />;

  const st = m.style;
  const Wd = m.W;
  const hh = m.H - m.belt;
  const ih = Math.min(.50, hh * .45);
  const sx1 = cf - .70;
  const sx2 = sx1 - .85;
  const rackL = (rf - rr) * .85;
  const rackX = (rf + rr) / 2;
  const seatZ = Wd * .22;
  const fy = (m.nose + m.hood) / 2;
  const zIn = Wd / 2 - .22 - m.tw / 2 - .04;
  const zOut = Wd / 2 - .02;

  useFrame((_, dt) => {
    cur.current += ((open ? 1 : 0) - cur.current) * Math.min(1, dt * 4);
    const o = cur.current;
    Object.values(refs.current).forEach((d) => {
      if (!d) return;
      const u = d.userData;
      if (u.slide) {
        d.position.x = u.x0 - o * u.slide;
        d.position.z = u.z0 + u.s * o * .12;
      } else {
        d.rotation.y = u.s * o * 1.05;
      }
    });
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
        {/* bodi utama */}
        <mesh geometry={g.body}><Paint /></mesh>

        {/* wheel liner + lip spakbor */}
        {[m.wb / 2, -m.wb / 2].flatMap((x) => [1, -1].map((s) => (
          <group key={`w${x}${s}`} position={[x, m.wr, 0]}>
            <mesh position={[0, 0, s * zIn]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[ar, ar, .02, 36]} />
              <Mat />
            </mesh>
            <mesh position={[0, 0, s * (zIn + zOut) / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[ar - .012, ar - .012, zOut - zIn, 36, 1, true]} />
              <meshStandardMaterial color="#0a0a0a" roughness={1} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0, s * (Wd / 2 - .01)]}>
              <torusGeometry args={[ar + .015, .02, 8, 36, Math.PI]} />
              {st === 'suv' || st === 'van' ? <Fender /> : <Paint />}
            </mesh>
          </group>
        )))}

        {/* kabin + atap + pilar */}
        <mesh geometry={g.cabin}><Glass /></mesh>
        <mesh geometry={g.roof}><Paint /></mesh>
        <mesh position={[(cf + cr) / 2, m.belt + .006, 0]}>
          <boxGeometry args={[cf - cr - .10, .01, gw - .15]} />
          <Mat />
        </mesh>
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh geometry={g.frame} position={[0, 0, s * (gw / 2 + .03)]}>
              <Dark />
            </mesh>
            {g.pillars.map((x) => (
              <mesh key={x} geometry={tube([[x, m.belt, s * (gw / 2 + .03)], [x, topY(g.pts, x) - .02, s * (gw / 2 + .03)]], .026)}>
                <Dark />
              </mesh>
            ))}
            {/* spion */}
            <B a={[.10, .07, .15]} r={.03} p={[cf - .10, m.belt + .13, s * (Wd / 2 + .07)]}>
              <Paint />
            </B>
            <mesh position={[cf - .10, m.belt + .13, s * (Wd / 2 + .145)]} rotation={[0, s * .2, 0]}>
              <planeGeometry args={[.09, .055]} />
              <meshPhysicalMaterial color="#aac4d8" metalness={.9} roughness={.1} transparent opacity={.85} />
            </mesh>
          </group>
        ))}

        {/* wiper */}
        <mesh position={[cf - .08, m.belt + .02, Wd * .12]} rotation={[0, 0, -.5]}>
          <boxGeometry args={[.02, .008, .38]} />
          <Dark />
        </mesh>
        <mesh position={[cf - .08, m.belt + .02, -Wd * .12]} rotation={[0, 0, -.5]}>
          <boxGeometry args={[.02, .008, .38]} />
          <Dark />
        </mesh>

        {/* interior */}
        {[1, -1].map((s) => (
          <group key={s} position={[0, m.belt, 0]}>
            <Seat x={sx1} z={s * seatZ} ih={ih} tex={fab} hex={interior.hex} />
            {st !== 'coupe' && <Seat x={sx2} z={s * seatZ} ih={ih} tex={fab} hex={interior.hex} />}
          </group>
        ))}
        <B a={[.30, .20, gw - .10]} r={.05} p={[cf - .14, m.belt + .10, 0]}>
          <meshStandardMaterial map={fab} roughness={.6} />
        </B>
        <mesh position={[cf - .38, m.belt + .30, seatZ]} rotation={[0, 0, -.9]}>
          <torusGeometry args={[.15, .014, 10, 28]} />
          <Dark />
        </mesh>

        {/* pintu */}
        {doors.flatMap((d, i) => [1, -1].map((s) => (
          <group
            key={`${i}${s}`}
            ref={(el) => { refs.current[`${i}${s}`] = el; }}
            position={[d.dF, 0, s * (Wd / 2 - .005)]}
            userData={{ s, x0: d.dF, z0: s * (Wd / 2 - .005), slide: d.slide ? d.w * .55 : 0 }}
          >
            <mesh geometry={d.pan}><Paint /></mesh>
            <group position={[0, 0, -s * (Wd / 2 - gw / 2 - .035)]}>
              <mesh geometry={d.win}><Glass /></mesh>
              <mesh geometry={d.frm}><Dark /></mesh>
              {d.div && (
                <mesh geometry={tube([[d.div.x, m.belt + .02, 0], [d.div.x, d.div.y, 0]], .02)}>
                  <Dark />
                </mesh>
              )}
            </group>
            <B a={[.16, .03, .025]} r={.01} p={[-d.w + .16, m.belt - .10, s * .035]}>
              <Chrome />
            </B>
          </group>
        )))}

        {/* ============ WAJAH DEPAN ============ */}
        {[1, -1].map((s) => (
          <group key={s}>
            {/* Golf MK1: lampu bulat chrome */}
            {st === 'hatch' && (
              <>
                <mesh position={[F - .03, fy, s * Wd * .30]} scale={[.45, 1, 1]}>
                  <sphereGeometry args={[.11, 28, 18]} />
                  <Head />
                </mesh>
                <mesh position={[F - .015, fy, s * Wd * .30]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[.115, .012, 8, 32]} />
                  <Chrome />
                </mesh>
              </>
            )}
            {/* Caravelle: kotak lebar */}
            {st === 'van' && m.id !== 'hiace' && (
              <B a={[.05, .16, .34]} r={.03} p={[F - .02, fy, s * Wd * .33]}>
                <Head />
              </B>
            )}
            {/* HiAce: round-twin + sein oranye (khas HiAce) */}
            {st === 'van' && m.id === 'hiace' && (
              <>
                <mesh position={[F - .03, fy - .02, s * Wd * .33]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[.085, .085, .05, 24]} />
                  <Head />
                </mesh>
                <mesh position={[F - .01, fy - .02, s * Wd * .33]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[.09, .012, 8, 28]} />
                  <Chrome />
                </mesh>
                <B a={[.04, .10, .08]} r={.01} p={[F - .02, fy - .12, s * Wd * .42]}>
                  <Amber />
                </B>
              </>
            )}
            {/* Jimny: bulat bingkai gelap */}
            {st === 'suv' && (
              <>
                <mesh position={[F - .03, fy - .04, s * Wd * .33]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[.10, .10, .06, 28]} />
                  <Head />
                </mesh>
                <mesh position={[F - .01, fy - .04, s * Wd * .33]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[.105, .016, 8, 32]} />
                  <Dark />
                </mesh>
              </>
            )}
            {/* CRX: popup rendah */}
            {st === 'coupe' && (
              <B a={[.05, .07, .36]} r={.03} p={[F - .06, fy + .03, s * Wd * .31]} rot={[0, 0, -.12]}>
                <Head />
              </B>
            )}

            {/* lampu belakang */}
            {st === 'hatch' && (
              <B a={[.05, .12, .26]} r={.02} p={[-F + .01, m.tail - .14, s * Wd * .36]}>
                <Tail />
              </B>
            )}
            {st === 'van' && (
              <B a={[.05, .34, .12]} r={.02} p={[-F + .01, m.tail - .28, s * (Wd / 2 - .10)]}>
                <Tail />
              </B>
            )}
            {st === 'suv' && (
              <B a={[.05, .20, .12]} r={.02} p={[-F + .01, m.tail - .18, s * (Wd / 2 - .10)]}>
                <Tail />
              </B>
            )}
            {st === 'coupe' && (
              <B a={[.05, .10, .34]} r={.02} p={[-F + .02, m.tail - .10, s * Wd * .30]}>
                <Tail />
              </B>
            )}

            {/* sein depan (selain HiAce sudah punya sendiri) */}
            {m.id !== 'hiace' && (
              <B a={[.03, .04, .08]} r={.01} p={[F - .01, fy - .10, s * Wd * .42]}>
                <Amber />
              </B>
            )}

            {/* knalpot */}
            <mesh position={[-F + .01, m.gc + .08, s * Wd * .30]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[.035, .035, .12, 16]} />
              <Exhaust />
            </mesh>
          </group>
        ))}

        {/* grille */}
        {st === 'hatch' && (
          <>
            <B a={[.04, .12, Wd * .40]} r={.02} p={[F - .02, fy - .02, 0]}><Dark /></B>
            <B a={[.035, .145, Wd * .43]} r={.02} p={[F - .035, fy - .02, 0]}><Chrome /></B>
            <B a={[.03, .025, Wd * .80]} r={.01} p={[F + .01, m.gc + .20, 0]}><Chrome /></B>
          </>
        )}
        {st === 'van' && m.id !== 'hiace' && (
          <>
            <B a={[.04, .10, Wd * .40]} r={.02} p={[F - .01, fy - .02, 0]}><Dark /></B>
            <mesh position={[F + .012, fy + .13, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[.05, .05, .012, 24]} />
              <Chrome />
            </mesh>
          </>
        )}
        {st === 'van' && m.id === 'hiace' && (
          <>
            <B a={[.04, .14, Wd * .50]} r={.02} p={[F - .02, fy - .02, 0]}><Dark /></B>
            {[-2, -1, 0, 1, 2].map((k) => (
              <B key={k} a={[.02, .10, .03]} r={.005} p={[F + .01, fy - .02, k * Wd * .08]}><Chrome /></B>
            ))}
          </>
        )}
        {st === 'suv' && (
          <>
            <B a={[.05, .30, Wd * .36]} r={.02} p={[F - .01, fy - .06, 0]}><Dark /></B>
            {[-2, -1, 0, 1, 2].map((k) => (
              <B key={k} a={[.03, .26, .04]} r={.012} p={[F + .02, fy - .06, k * Wd * .075]}><Chrome /></B>
            ))}
          </>
        )}
        {st === 'coupe' && (
          <B a={[.05, .09, Wd * .60]} r={.02} p={[F - .03, m.gc + .26, 0]}><Dark /></B>
        )}

        {/* bumper — paint inline, bukan shared */}
        <B a={[.14, .15, Wd - .06]} r={.06} p={[F - .03, m.gc + .10, 0]}>
          {st === 'coupe' ? <Paint /> : <Dark />}
        </B>
        <B a={[.14, .15, Wd - .06]} r={.06} p={[-F + .03, m.gc + .10, 0]}>
          <Dark />
        </B>

        {/* plat */}
        <mesh position={[F + .045, m.gc + .27, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[.50, .11]} />
          <meshStandardMaterial map={plateTex} roughness={.4} />
        </mesh>
        <mesh position={[-F - .045, m.gc + .27, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[.50, .11]} />
          <meshStandardMaterial map={plateTex} roughness={.4} />
        </mesh>

        {/* ============ AKSESORI ============ */}
        {m.extras.includes('rack') && (
          <group position={[rackX, m.H + .07, 0]}>
            {[1, -1].map((s) => (
              <B key={s} a={[rackL, .04, .04]} r={.015} p={[0, 0, s * gw * .45]}>
                <Dark />
              </B>
            ))}
            {[-.4, -.13, .13, .4].map((k) => (
              <B key={k} a={[.05, .04, gw * .92]} r={.015} p={[k * rackL, 0, 0]}>
                <Dark />
              </B>
            ))}
            {[-.45, .45].flatMap((k) => [1, -1].map((s) => (
              <mesh key={`${k}${s}`} position={[k * rackL, -.04, s * gw * .45]}>
                <cylinderGeometry args={[.014, .014, .07, 8]} />
                <Dark />
              </mesh>
            )))}
          </group>
        )}

        {m.extras.includes('awning') && (
          <group position={[rackX, m.H - .05, gw / 2 + .04]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[.06, .06, rackL, 16]} />
              <meshStandardMaterial color="#2e3a2a" roughness={.8} />
            </mesh>
            <group ref={awn} scale={[1, 1, .03]}>
              <B a={[rackL, .015, 1.60]} r={.005} p={[0, -.10, .80]} rot={[.14, 0, 0]}>
                <meshStandardMaterial color="#b8442e" roughness={.9} side={THREE.DoubleSide} />
              </B>
            </group>
          </group>
        )}

        {m.extras.includes('bar') && (
          <mesh geometry={tube([
            [F + .10, m.gc + .22, -Wd * .36],
            [F + .17, m.gc + .60, -Wd * .30],
            [F + .17, m.gc + .60, Wd * .30],
            [F + .10, m.gc + .22, Wd * .36]
          ], .03)}>
            <Dark />
          </mesh>
        )}

        {m.extras.includes('spare') && (
          <group position={[-F - .14, m.wr + .55, 0]}>
            <Wheel m={m} wheel={wheel} wc={wheelColor} side={1} cam={0} spare />
          </group>
        )}

        {m.extras.includes('spoiler') && (
          <group position={[-F + .25, m.tail + .10, 0]}>
            <B a={[.26, .035, Wd * .72]} r={.015} rot={[0, 0, .12]}><Paint /></B>
            {[1, -1].map((s) => (
              <mesh key={s} position={[0, -.06, s * Wd * .28]}>
                <boxGeometry args={[.04, .12, .04]} />
                <Dark />
              </mesh>
            ))}
          </group>
        )}

        {/* overfender Jimny */}
        {m.overfender && [m.wb / 2, -m.wb / 2].flatMap((x) => [1, -1].map((s) => (
          <group key={`of${x}${s}`} position={[x, m.wr, s * (Wd / 2 + .005)]}>
            <mesh>
              <torusGeometry args={[ar + .02, .05, 8, 32, Math.PI]} />
              <Fender />
            </mesh>
          </group>
        )))}

        {/* snorkel Jimny */}
        {m.snorkel && (
          <group position={[cf - .10, m.belt + .05, Wd / 2 + .06]}>
            <mesh>
              <cylinderGeometry args={[.035, .035, hh + .30, 12]} />
              <Dark />
            </mesh>
            <mesh position={[0, (hh + .30) / 2 + .05, 0]}>
              <boxGeometry args={[.10, .10, .10]} />
              <Dark />
            </mesh>
          </group>
        )}

        {/* side skirt CRX */}
        {m.sideSkirt && [1, -1].map((s) => (
          <B key={s} a={[rf - rr, .10, .04]} r={.01} p={[(rf + rr) / 2, m.gc + .05, s * (Wd / 2 - .01)]}>
            <Dark />
          </B>
        ))}

        {/* side trim (Golf / Caravelle / HiAce) */}
        {m.sideTrim && [1, -1].map((s) => (
          <B key={`trim${s}`} a={[rf - rr - .1, .035, .015]} r={.005} p={[(rf + rr) / 2, m.belt - .22, s * (Wd / 2 + .005)]}>
            <Dark />
          </B>
        ))}

        {/* side step (Jimny) */}
        {m.sideStep && [1, -1].map((s) => (
          <B key={`step${s}`} a={[rf - rr - .2, .05, .10]} r={.015} p={[(rf + rr) / 2, m.gc + .02, s * (Wd / 2 + .08)]}>
            <Dark />
          </B>
        ))}

        {/* bullbar HiAce */}
        {m.bullbar && (
          <group position={[F + .06, m.gc + .10, 0]}>
            {[1, -1].map((s) => (
              <mesh key={s} geometry={tube([
                [0, .05, s * Wd * .38],
                [.05, .40, s * Wd * .34],
                [.05, .40, s * Wd * .10],
                [.05, .05, s * Wd * .10]
              ], .028)}>
                <Dark />
              </mesh>
            ))}
            <mesh geometry={tube([
              [.05, .40, -Wd * .34],
              [.05, .40, Wd * .34]
            ], .028)}>
              <Dark />
            </mesh>
          </group>
        )}

        {/* hood crease (Golf) */}
        {m.hoodCrease && [1, -1].map((s) => (
          <mesh key={`hc${s}`} position={[(F + cf) / 2 + .05, m.hood + .008, s * Wd * .22]}>
            <boxGeometry args={[F - cf - .1, .008, .02]} />
            <Dark />
          </mesh>
        ))}
      </group>
    </group>
  );
}