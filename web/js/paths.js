/* Orb Temple - track (path) generation, sampling and validation */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const { W, H, CX, CY, BALL_D: D } = OT;

  /** A path resampled at 1 world-unit spacing, for O(1) lookup by arc length. */
  class Path {
    constructor(points) {
      // cumulative length of the raw polyline
      const n = points.length;
      const cum = new Float64Array(n);
      for (let i = 1; i < n; i++) {
        const dx = points[i][0] - points[i - 1][0], dy = points[i][1] - points[i - 1][1];
        cum[i] = cum[i - 1] + Math.hypot(dx, dy);
      }
      const total = cum[n - 1];
      const m = Math.max(2, Math.floor(total) + 1);
      this.xs = new Float32Array(m);
      this.ys = new Float32Array(m);
      let j = 0;
      for (let k = 0; k < m; k++) {
        const s = Math.min(k, total);
        while (j < n - 2 && cum[j + 1] < s) j++;
        const seg = cum[j + 1] - cum[j] || 1;
        const t = (s - cum[j]) / seg;
        this.xs[k] = points[j][0] + (points[j + 1][0] - points[j][0]) * t;
        this.ys[k] = points[j][1] + (points[j + 1][1] - points[j][1]) * t;
      }
      this.len = m - 1;
      // tangent angles (smoothed over a few units)
      this.ang = new Float32Array(m);
      for (let k = 0; k < m; k++) {
        const a = Math.max(0, k - 4), b = Math.min(m - 1, k + 4);
        this.ang[k] = Math.atan2(this.ys[b] - this.ys[a], this.xs[b] - this.xs[a]);
      }
    }
    /** Writes x, y, a (tangent angle) for arc length s into out. */
    at(s, out) {
      if (s <= 0) { out.x = this.xs[0] + Math.cos(this.ang[0]) * s; out.y = this.ys[0] + Math.sin(this.ang[0]) * s; out.a = this.ang[0]; return out; }
      if (s >= this.len) { const L = this.len; const e = s - L; out.x = this.xs[L] + Math.cos(this.ang[L]) * e; out.y = this.ys[L] + Math.sin(this.ang[L]) * e; out.a = this.ang[L]; return out; }
      const i = Math.floor(s), f = s - i;
      out.x = this.xs[i] + (this.xs[i + 1] - this.xs[i]) * f;
      out.y = this.ys[i] + (this.ys[i + 1] - this.ys[i]) * f;
      out.a = this.ang[i];
      return out;
    }
  }
  OT.Path = Path;

  // ---------------------------------------------------------------- generators
  function spiral(o) {
    const pts = [];
    const N = 2400;
    const cx = o.cx != null ? o.cx : CX, cy = o.cy != null ? o.cy : CY;
    const p = o.p || 2;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const th = o.a0 + o.dir * t * o.turns * Math.PI * 2;
      let r = o.r0 + (o.r1 - o.r0) * t;
      if (o.wav) r *= 1 + o.wav * Math.sin(o.wk * th);
      const c = Math.cos(th), s = Math.sin(th);
      const x = cx + o.kx * r * Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
      const y = cy + (o.ky || 1) * r * Math.sign(s) * Math.pow(Math.abs(s), 2 / p);
      pts.push([x, y]);
    }
    return pts;
  }

  function line(pts, x0, y0, x1, y1) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
    for (let i = pts.length ? 1 : 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  }
  function arc(pts, cx, cy, r, a0, a1, ry) {
    ry = ry == null ? r : ry;
    const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * Math.max(r, ry) / 4));
    for (let i = 1; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]);
    }
  }

  // horizontal serpentine (rows)
  function serpH(o) {
    const pts = [];
    const g = (o.b - o.t) / (o.rows - 1);
    let dirRight = true;
    for (let i = 0; i < o.rows; i++) {
      const y = o.t + g * i;
      const xa = dirRight ? o.l : o.r, xb = dirRight ? o.r : o.l;
      if (i === 0) line(pts, xa, y, xb, y); else line(pts, pts[pts.length - 1][0], y, xb, y);
      if (i < o.rows - 1) {
        // U-turn
        if (dirRight) arc(pts, xb, y + g / 2, g / 2, -Math.PI / 2, Math.PI / 2);
        else arc(pts, xb, y + g / 2, g / 2, -Math.PI / 2, -Math.PI * 1.5);
      }
      dirRight = !dirRight;
    }
    return pts;
  }
  // vertical serpentine (columns)
  function serpV(o) {
    const pts = [];
    const g = (o.r - o.l) / (o.cols - 1);
    let down = true;
    for (let i = 0; i < o.cols; i++) {
      const x = o.l + g * i;
      const ya = down ? o.t : o.b, yb = down ? o.b : o.t;
      if (i === 0) line(pts, x, ya, x, yb); else line(pts, x, pts[pts.length - 1][1], x, yb);
      if (i < o.cols - 1) {
        const ry = Math.min(g / 2, 46);
        if (down) arc(pts, x + g / 2, yb, g / 2, Math.PI, 0, ry);
        else arc(pts, x + g / 2, yb, g / 2, Math.PI, Math.PI * 2, ry);
      }
      down = !down;
    }
    return pts;
  }

  // keep the track away from the shooter, then smooth
  function pushAway(pts, rad, cx, cy) {
    for (const p of pts) {
      const dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy);
      if (d < rad) {
        if (d < 1e-3) { p[1] = cy - rad; continue; }
        p[0] = cx + dx / d * rad; p[1] = cy + dy / d * rad;
      }
    }
  }
  function smooth(pts, iters, win) {
    for (let k = 0; k < iters; k++) {
      const c = pts.map((p) => p.slice());
      for (let i = win; i < pts.length - win; i++) {
        let sx = 0, sy = 0;
        for (let j = -win; j <= win; j++) { sx += c[i + j][0]; sy += c[i + j][1]; }
        pts[i][0] = sx / (2 * win + 1); pts[i][1] = sy / (2 * win + 1);
      }
    }
  }
  function transform(pts, o) {
    for (const p of pts) {
      if (o.mx) p[0] = W - p[0];
      if (o.my) p[1] = H - p[1];
    }
    if (o.rev) pts.reverse();
    return pts;
  }

  /** Builds raw point list for a single-path spec */
  function buildPoints(spec) {
    let pts;
    switch (spec.f) {
      case 'spiral': pts = spiral(spec); break;
      case 'serpH': pts = serpH(spec); pushAway(pts, 140, CX, CY); smooth(pts, 3, 6); break;
      case 'serpV': pts = serpV(spec); pushAway(pts, 140, CX, CY); smooth(pts, 3, 6); break;
      default: throw new Error('unknown path family ' + spec.f);
    }
    return transform(pts, spec);
  }

  // ---------------------------------------------------------------- validation
  function sample(path, step) {
    const out = [];
    for (let s = 0; s <= path.len; s += step) out.push([path.xs[Math.floor(s)], path.ys[Math.floor(s)], s]);
    return out;
  }
  function validate(paths) {
    const step = 6;
    const samples = paths.map((p) => sample(p, step));
    for (let pi = 0; pi < paths.length; pi++) {
      const P = paths[pi], S = samples[pi];
      if (P.len < 1500 || P.len > 6000) return 'length ' + Math.round(P.len);
      for (const [x, y] of S) {
        if (x < 24 || x > W - 24 || y < 24 || y > H - 22) return 'bounds';
        if (Math.hypot(x - CX, y - CY) < 104) return 'frog';
      }
      for (let i = 0; i < S.length; i++) {
        for (let j = i + 1; j < S.length; j++) {
          if (S[j][2] - S[i][2] < D * 3) continue;
          const dx = S[i][0] - S[j][0], dy = S[i][1] - S[j][1];
          if (dx * dx + dy * dy < (D + 6) * (D + 6)) return 'self';
        }
      }
      for (let qi = pi + 1; qi < paths.length; qi++) {
        for (const a of S) for (const b of samples[qi]) {
          const dx = a[0] - b[0], dy = a[1] - b[1];
          if (dx * dx + dy * dy < (D + 10) * (D + 10)) return 'cross';
        }
      }
    }
    return null;
  }
  OT.validatePaths = validate;

  /** spec: single spec object or {dual:[specA, specB]} */
  OT.buildPaths = function (spec) {
    const specs = spec.dual ? spec.dual : [spec];
    return specs.map((s) => new Path(buildPoints(s)));
  };

  // ---------------------------------------------------------------- level track catalogue
  // Each family produces a spec from a random generator; buildTrack retries until valid.
  const families = {
    spiral(r) {
      return { f: 'spiral', turns: 1.35 + r() * 0.9, dir: r() < 0.5 ? 1 : -1, a0: r() * Math.PI * 2,
        kx: 1.62 + r() * 0.35, r0: 296 - r() * 12, r1: 118 + r() * 20, p: 2 };
    },
    square(r) {
      return { f: 'spiral', turns: 1.3 + r() * 0.7, dir: r() < 0.5 ? 1 : -1, a0: (Math.floor(r() * 4) + 0.5) * Math.PI / 2 + (r() - 0.5) * 0.6,
        kx: 1.55 + r() * 0.35, r0: 292 - r() * 10, r1: 128 + r() * 18, p: 4 + r() * 4 };
    },
    flower(r) {
      return { f: 'spiral', turns: 1.25 + r() * 0.6, dir: r() < 0.5 ? 1 : -1, a0: r() * Math.PI * 2,
        kx: 1.6 + r() * 0.3, r0: 262 - r() * 8, r1: 140 + r() * 15, p: 2, wav: 0.08 + r() * 0.06, wk: 4 + Math.floor(r() * 4) };
    },
    rows(r) {
      const rows = r() < 0.55 ? 3 : 4;
      const m = 60 + r() * 120;
      return { f: 'serpH', rows, l: m, r: W - 60 - r() * 120, t: 70 + r() * 20, b: H - 60 - r() * 20, mx: r() < 0.5, my: r() < 0.5 };
    },
    cols(r) {
      const cols = 4 + Math.floor(r() * 3);
      return { f: 'serpV', cols, l: 70 + r() * 60, r: W - 70 - r() * 60, t: 96 + r() * 30, b: H - 84 - r() * 30, mx: r() < 0.5, my: r() < 0.5 };
    },
    twinSpiral(r) {
      const turns = 1.6 + r() * 0.4, dir = r() < 0.5 ? 1 : -1, a0 = r() * Math.PI * 2;
      const a = { f: 'spiral', cx: 290 + r() * 20, cy: 365, turns, dir, a0, kx: 0.62 + r() * 0.06, ky: 1, r0: 300, r1: 120 + r() * 20, p: 2 + r() * 2, rev: true };
      const b = Object.assign({}, a, { mx: true });
      return { dual: [a, b] };
    },
    twinCols(r) {
      const cols = 3;
      const a = { f: 'serpV', cols, l: 60 + r() * 20, r: 430 + r() * 30, t: 96 + r() * 20, b: H - 84 - r() * 20, my: r() < 0.5 };
      const b = Object.assign({}, a, { mx: true });
      return { dual: [a, b] };
    },
  };
  OT.TRACK_FAMILIES = Object.keys(families);

  OT.buildTrack = function (family, seed) {
    const r = OT.rng(seed);
    for (let attempt = 0; attempt < 60; attempt++) {
      const spec = families[family](r);
      const paths = OT.buildPaths(spec);
      const err = validate(paths);
      if (!err) return { spec, paths };
    }
    // Safe fallback: plain ellipse spiral, always valid
    const spec = { f: 'spiral', turns: 1.5, dir: 1, a0: Math.PI / 2, kx: 1.7, r0: 290, r1: 130, p: 2 };
    return { spec, paths: OT.buildPaths(spec), fallback: true };
  };
})();
