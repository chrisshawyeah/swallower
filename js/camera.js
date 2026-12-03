// How the camera looks at the board and how far back it stands. Apart from js/render.js (which
// needs three.js) so the speed tool (tools/speed.mjs) and the checks can work it out in node.
import { shareOf, EDGE } from './logic.js';

export const PITCH = (56 * Math.PI) / 180; // the camera looks down this steeply
export const FOV = 38; // its field of view, top to bottom, in degrees
export const ZOOM_MIN = 0.7, ZOOM_MAX = 1.6; // the pinch: nearer, further

// The camera's distance for a hole of radius R on a w x h screen. The hole's width takes
// shareOf(R) of the screen's short side: its width on a phone held upright, its height on a wide
// screen, so a desktop sees about as much board around the hole as a phone does. As shareOf grows
// slower than the hole, the camera pulls back as R**0.65, in step with the hole's top speed
// (js/logic.js speedFor): the hole crosses the same share of the screen a second at every size.
// `zoom` is the player's pinch, a plain multiple of the distance.
export function camDist(R, w, h, zoom = 1) {
  const short = 2 * Math.tan((FOV * Math.PI) / 360) * Math.min(1, w / h); // the short side seen 1 m away, in metres
  return ((2 * R) / (shareOf(R) * short)) * zoom;
}

// The hole's speed as the camera should follow it: none along a side of the board that holds it
// (js/logic.js keeps its middle EDGE radii in), though its speed still says it is pushing that way.
export function moving(h, w, d) {
  const held = (p, v, half) => Math.abs(p) >= half - h.R * EDGE - 1e-6 && p * v > 0;
  return [held(h.x, h.vx, w / 2) ? 0 : h.vx, held(h.z, h.vz, d / 2) ? 0 : h.vz];
}
