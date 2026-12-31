/**
 * cShape.js
 *
 * Lipped / unlipped C-section split into non-overlapping elements.
 * All entered dimensions (web, flange, lip) are OVERALL OUTSIDE dimensions.
 * Rounded corners are exact quarter annuli (inside radius R, outside R + t).
 *
 * X = 0 at the outer face of the web, Y = 0 at the bottom face.
 */

function rect(name, x, y, width, height) {
  return {
    name,
    width,
    height,
    area: width * height,
    x,
    y,
    IxLocal: (width * height ** 3) / 12,
    IyLocal: (height * width ** 3) / 12,
  };
}

/** Exact properties of a quarter annulus. */
function quarterAnnulus(Ri, Ro) {
  const area = (Math.PI / 4) * (Ro ** 2 - Ri ** 2);
  const offset = (4 * (Ro ** 3 - Ri ** 3)) / (3 * Math.PI * (Ro ** 2 - Ri ** 2));
  const I = (Math.PI / 16) * (Ro ** 4 - Ri ** 4) - area * offset ** 2;
  return { area, offset, I };
}

/** A corner arc; (cx, cy) is its centre, (sx, sy) points towards the corner. */
function corner(name, R, t, cx, cy, sx, sy) {
  const { area, offset, I } = quarterAnnulus(R, R + t);
  return {
    name,
    area,
    x: cx + sx * offset,
    y: cy + sy * offset,
    IxLocal: I,
    IyLocal: I,
  };
}

export function buildCShapeElements(section, xOffset = 0, direction = 1) {
  const h = Number(section.webLength);
  const b = Number(section.flangeWidth);
  const c = Number(section.lipLength);
  const tw = Number(section.webThickness ?? section.thickness);
  const tf = Number(section.flangeThickness ?? section.thickness);
  const tl = Number(section.lipThickness ?? section.flangeThickness ?? section.thickness);
  const R = Number(section.radius || 0);

  if (![h, b, c, tw, tf, tl, R].every(Number.isFinite)) return null;
  if (h <= 0 || b <= 0 || c < 0 || tw <= 0 || tf <= 0 || R < 0) return null;

  const hasLip = c > 0;
  if (hasLip && tl <= 0) return null;

  let elements;

  if (R === 0) {
    const lip = hasLip ? c - tf : 0;
    if (tw >= b || 2 * tf >= h || (hasLip && lip <= 0)) return null;

    const flange = b - tw;
    elements = [
      rect("Web", tw / 2, h / 2, tw, h),
      rect("Top Flange", tw + flange / 2, h - tf / 2, flange, tf),
      rect("Bottom Flange", tw + flange / 2, tf / 2, flange, tf),
    ];

    if (hasLip) {
      elements.push(
        rect("Top Lip", b - tl / 2, h - tf - lip / 2, tl, lip),
        rect("Bottom Lip", b - tl / 2, tf + lip / 2, tl, lip)
      );
    }
  } else {
    const tWeb = (tw + tf) / 2;
    const tLip = hasLip ? (tf + tl) / 2 : 0;
    const RoW = R + tWeb;
    const RoL = hasLip ? R + tLip : 0;

    const hs = h - 2 * RoW;
    const bs = b - RoW - RoL;
    const cs = hasLip ? c - RoL : 0;

    if (hs <= 0 || bs <= 0 || cs < 0) return null;

    elements = [
      rect("Web Flat", tw / 2, h / 2, tw, hs),
      rect("Bottom Flange Flat", RoW + bs / 2, tf / 2, bs, tf),
      rect("Top Flange Flat", RoW + bs / 2, h - tf / 2, bs, tf),
      corner("Bottom Web Arc", R, tWeb, RoW, RoW, -1, -1),
      corner("Top Web Arc", R, tWeb, RoW, h - RoW, -1, 1),
    ];

    if (hasLip) {
      if (cs > 0) {
        elements.push(
          rect("Bottom Lip Flat", b - tl / 2, RoL + cs / 2, tl, cs),
          rect("Top Lip Flat", b - tl / 2, h - RoL - cs / 2, tl, cs)
        );
      }
      elements.push(
        corner("Bottom Lip Arc", R, tLip, b - RoL, RoL, 1, -1),
        corner("Top Lip Arc", R, tLip, b - RoL, h - RoL, 1, 1)
      );
    }
  }

  return elements.map((element) => ({
    ...element,
    name: direction === 1 ? element.name : `Mirrored ${element.name}`,
    x: xOffset + direction * element.x,
  }));
}