// The player page's backdrop: a small slice of the Home arena behind the player. A dim crowd and the gold rail,
// then the navy floor with the centre circle under the player's feet, all fading into the page at the edges.
// The half-court line fades out just below the circle so it doesn't run through the player's name.
// Drawn in the stage's units: the stage is 0-260 across and the player's feet are at (130, 226).
import { crowd } from './homeBg.js';

const X0 = -700, X1 = 1300, W = X1 - X0, FX = 130, FY = 226, TOP = 160;

export const COURT_VIEW = `${X0} 0 ${W} 320`;

// hype: the crowd bounces (when the player's heating up). electric: most of them are jumping, a few camera flashes go off
// in the stands and a current runs along the rail (after a breakout game).
export function playerCourt({ hype = false, electric = false } = {}) {
  const rx = 92, ry = 24, ring = (k, o) => `<ellipse cx="${FX}" cy="${FY}" rx="${rx * k}" ry="${ry * k}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="1.6"/>`;
  const defs = `<linearGradient id="pc-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#151a2a" stop-opacity="0"/><stop offset=".25" stop-color="#151a2a"/><stop offset="1" stop-color="#0c0e15"/></linearGradient>
    <linearGradient id="pc-haze" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b0c12" stop-opacity="0"/><stop offset=".35" stop-color="#0b0c12"/><stop offset="1" stop-color="#0b0c12" stop-opacity=".1"/></linearGradient>
    <linearGradient id="pc-line" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${TOP}" y2="${FY + ry + 30}"><stop offset=".6" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pc-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b0c12" stop-opacity="0"/><stop offset=".4" stop-color="#0b0c12"/></linearGradient>
    <radialGradient id="pc-pool" cx="${FX}" cy="${FY}" r="190" gradientUnits="userSpaceOnUse" gradientTransform="translate(${FX} ${FY}) scale(1 .32) translate(-${FX} -${FY})"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".7" stop-color="#cfdcff" stop-opacity=".07"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></radialGradient>
    <radialGradient id="pc-fade" cx="${FX}" cy="150" r="620" gradientUnits="userSpaceOnUse" gradientTransform="translate(${FX} 150) scale(1 .5) translate(-${FX} -150)"><stop offset=".15" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="pc-wash" x1="0" x2="0" y1="0" y2="1"><stop offset=".2" stop-color="#ffd040" stop-opacity="0"/><stop offset="1" stop-color="#ffd040" stop-opacity=".16"/></linearGradient>
    <mask id="pc-mask" maskUnits="userSpaceOnUse" x="${X0}" y="0" width="${W}" height="320"><rect x="${X0}" y="0" width="${W}" height="320" fill="url(#pc-fade)"/></mask>`;
  const stands = `<rect x="${X0}" y="40" width="${W}" height="${TOP - 40}" fill="url(#pc-wall)"/>`
    + crowd({ x0: X0, x1: X1, yb: TOP - 12, rows: 5, gap: 11, size: 6, seed: 9, hype: electric ? 66 : hype && 48, light: electric ? 1.4 : 1 })
    + `<rect x="${X0}" y="${TOP - 10}" width="${W}" height="10" fill="#14224f"/><rect x="${X0}" y="${TOP - 10}" width="${W}" height="1.5" fill="#e9b949" opacity=".5"/>`
    + `<rect x="${X0}" y="40" width="${W}" height="${TOP - 40}" fill="url(#pc-haze)"/>` + (electric ? sparkle() : '');
  const floor = `<rect x="${X0}" y="${TOP}" width="${W}" height="${320 - TOP}" fill="url(#pc-floor)"/>`
    + `<ellipse cx="${FX}" cy="${FY}" rx="${rx}" ry="${ry}" fill="#2f55d4" fill-opacity=".22"/>${ring(1, .22)}${ring(.3, .18)}`
    + `<path d="M${FX} ${TOP}V${FY + ry + 30}" stroke="url(#pc-line)" stroke-width="1.6"/>`
    + `<ellipse cx="${FX}" cy="${FY}" rx="200" ry="64" fill="url(#pc-pool)"/>`;
  return `<defs>${defs}</defs><g mask="url(#pc-mask)">${stands}${floor}</g>`;
}

// The electric crowd's extras: little camera flashes in gold and white, and pulses running out along the rail.
function sparkle() {
  let out = '';
  for (let i = 0; i < 26; i++) {
    const x = Math.round(FX - 440 + (i * 197) % 880), y = 92 + (i * 31) % 52, c = i % 3 ? '#ffd93b' : '#fff8d8';
    out += `<path class="ec-flash" style="animation-delay:${(-(i * .37) % 2.6).toFixed(2)}s" fill="${c}" d="M${x} ${y - 3}h3v3h3v3h-3v3h-3v-3h-3v-3h3z"/>`;
  }
  // The stands light up gold with each lightning strike behind the player.
  out += `<rect class="ec-wash" x="${X0}" y="40" width="${W}" height="${TOP - 40}" fill="url(#pc-wash)"/>`;
  let d = `M${FX} ${TOP - 9}`, e = d;
  for (let i = 1; i <= 80; i++) { const y = TOP - 9 + (i % 2 ? -4 : 2); d += `L${FX + i * 7} ${y}`; e += `L${FX - i * 7} ${y}`; }
  return out + [d, e].map(p => `<path class="ec-rail" d="${p}" fill="none" stroke="#ffe27a" stroke-width="2"/>`).join('');
}
