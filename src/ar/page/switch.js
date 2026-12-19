// Camera picture or chase view? Pure. The plane behind a wall, or far out of the picture, for a moment: chase view.
const OUT = 0.4, BACK = 0.8, STAY = 1.6, EDGE = 1.25;      // s, s, s in one view at least, half pictures from the middle

/** Where a point of the map is in the picture: {x, y} -1..1, behind. m: projection and view, 16 numbers each. */
export function project(view, projection, p) {
  const mul = (m, [x, y, z, w]) => [0, 1, 2, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] * w);
  const eye = mul(view, [p.x, p.y, p.z, 1]), c = mul(projection, eye), w = Math.abs(c[3]) || 1e-6;
  return { x: c[0] / w, y: c[1] / w, behind: eye[2] >= -0.02, far: -eye[2] };
}
export const onScreen = (q, edge = 1) => !q.behind && Math.abs(q.x) < edge && Math.abs(q.y) < edge;

export function createSwitch() {
  let view = 'camera', wish = 0, since = 9, hand = null;
  return {
    /** seen: {hidden, at: project(...)}. Returns 'camera' or 'chase'. */
    update(dt, { hidden, at }) {
      since += dt;
      const want = hidden || !onScreen(at, view === 'camera' ? EDGE : 0.9) ? 'chase' : 'camera';
      if (hand) { if (want === hand) hand = null; return view; }           // chosen by hand: it stays until the picture agrees
      wish = want === view ? 0 : wish + dt;
      if (wish > (want === 'chase' ? OUT : BACK) && (since > STAY || want === 'chase')) { view = want; wish = since = 0; }
      return view;
    },
    flip() { view = hand = view === 'camera' ? 'chase' : 'camera'; wish = since = 0; return view; },
    reset() { view = 'camera'; hand = null; wish = 0; since = 9; },
    get view() { return view; }, get hand() { return !!hand; },
  };
}
