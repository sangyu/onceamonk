// The grip on the fan, shared by both paintings. The handle runs straight out from the fan's centre;
// the hand is built around it: palm behind, four fingers wrapped across the front, thumb laid over.
const A = 17 * Math.PI / 180, R0 = 1.43;                                    // tilt of the handle, and how far down it is held
const at = (r, v = 0) => [Math.sin(A) * r + Math.cos(A) * v, -Math.cos(A) * r + Math.sin(A) * v]; // r: distance from the fan's centre, v: to the right of the handle
const pts = a => a.map(([u, v]) => at(R0 + u, v));
const palm = pts([[-.27, .06], [-.30, .19], [-.20, .33], [.04, .385], [.25, .34], [.325, .19], [.27, .07], [.0, .03]]);
const fingers = [[-.200, .185, .150, .069], [-.064, .202, .178, .071], [.072, .194, .168, .068], [.198, .168, .134, .060]].map(([u, l, r, h]) => ({
  shape: pts([[u, -l], [u - h * .85, -l + .045], [u - h, -.01], [u - h * .80, r - .045], [u + .004, r], [u + h * .80, r - .045], [u + h, -.01], [u + h * .85, -l + .045]]),
  nail: pts([[u - h * .42, r - .022], [u - h * .36, r - .072], [u + .004, r - .088], [u + h * .36, r - .072], [u + h * .42, r - .022]]) }));
const thumb = pts([[-.07, .315], [-.23, .285], [-.335, .135], [-.392, -.035], [-.372, -.112], [-.305, -.118], [-.262, -.020], [-.205, .100], [-.09, .170]]);
const thumbNail = pts([[-.372, -.045], [-.352, -.092], [-.312, -.088], [-.298, -.050]]);
const handle = (a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n));
module.exports = { at, palm, fingers, thumb, thumbNail, handle, END: 1.98 };
