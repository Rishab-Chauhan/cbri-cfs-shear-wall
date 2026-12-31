/**
 * screwLayout.js
 *
 * Generates screw coordinates for the shear-wall panel.
 *
 * Coordinate system (thesis / test03.py):
 *   (0, 0) = centre of wall / fastener group
 *   x = horizontal direction
 *   y = vertical direction
 *
 * Edge screws are set in from the sheathing edges by EDGE_DISTANCE.
 *
 * Units: mm
 */

export const EDGE_DISTANCE = 12.7; // 0.5 in. Use 0 for screws on the panel edges.

function nearestInteger(value) {
  return Math.floor(value + 0.5);
}

/** Round to the nearest integer (minimum 2), then up to even, so a mid point exists. */
function evenDivisions(length, spacing) {
  const n = Math.max(2, nearestInteger(length / spacing));
  return n % 2 === 0 ? n : n + 1;
}

/**
 * Positions from start to end at the given spacing.
 * The final segment may be shorter than the specified spacing.
 */
function createLinePositions(start, end, spacing) {
  const positions = [start];
  let position = start + spacing;

  while (position < end - 1e-9) {
    positions.push(position);
    position += spacing;
  }

  positions.push(end);
  return positions;
}

function addScrew(locations, x, y, type, location) {
  const exists = locations.some(
    (point) =>
      Math.abs(point.x - x) < 1e-9 &&
      Math.abs(point.y - y) < 1e-9
  );

  if (!exists) {
    locations.push({ x, y, type, location });
  }
}

/**
 * Control specimen.
 *
 * Corner screws at (e, e) from the panel corners.
 * Top and bottom middle screws on the intermediate stud (x = 0), e from the edge.
 * Remaining perimeter and field screws equalized between these.
 */
function generateThesisControlLayout({
  panelHeight: H,
  panelLength: L,
  perimeterSpacing,
  fieldSpacing,
  edgeDistance: e,
}) {
  const width = L - 2 * e;
  const height = H - 2 * e;

  const nx = evenDivisions(width, perimeterSpacing);
  const ny = evenDivisions(height, perimeterSpacing);
  const nField = evenDivisions(height, fieldSpacing);

  const actualXSpacing = width / nx;
  const actualYSpacing = height / ny;
  const actualFieldSpacing = height / nField;

  const xMax = width / 2;
  const yMax = height / 2;
  const screws = [];
  const add = (x, y, type, location) => screws.push({ x, y, type, location });

  for (let i = 0; i <= nx; i += 1) {
    add(-xMax + i * actualXSpacing, yMax, "perimeter", "Top edge");
  }

  for (let j = 1; j < ny; j += 1) {
    add(xMax, yMax - j * actualYSpacing, "perimeter", "Right edge");
  }

  for (let i = nx; i >= 0; i -= 1) {
    add(-xMax + i * actualXSpacing, -yMax, "perimeter", "Bottom edge");
  }

  for (let j = ny - 1; j > 0; j -= 1) {
    add(-xMax, -yMax + j * actualYSpacing, "perimeter", "Left edge");
  }

  for (let k = 1; k < nField; k += 1) {
    add(0, -yMax + k * actualFieldSpacing, "field", "Intermediate stud");
  }

  return {
    screws,
    nx,
    ny,
    nField,
    actualXSpacing,
    actualYSpacing,
    actualFieldSpacing,
  };
}

/**
 * Intermediate bracing specimen.
 *
 * Generated in bottom-left origin, then converted to centre origin.
 * Horizontal bracing rows stay at their member positions.
 */
function generateIntermediateBracingLayout({
  panelHeight: H,
  panelLength: L,
  perimeterSpacing,
  fieldSpacing,
  horizontalSpacing,
  edgeDistance: e,
}) {
  const locations = [];
  const left = e;
  const right = L - e;
  const bottom = e;
  const top = H - e;

  createLinePositions(left, right, perimeterSpacing).forEach((x) => {
    addScrew(locations, x, bottom, "perimeter", "Bottom edge");
    addScrew(locations, x, top, "perimeter", "Top edge");
  });

  createLinePositions(bottom, top, perimeterSpacing).forEach((y) => {
    addScrew(locations, left, y, "perimeter", "Left edge");
    addScrew(locations, right, y, "perimeter", "Right edge");
  });

  createLinePositions(bottom, top, fieldSpacing).forEach((y) => {
    addScrew(locations, L / 2, y, "field", "Intermediate stud");
  });

  createLinePositions(0, H, horizontalSpacing)
    .filter((y) => y > bottom && y < top)
    .forEach((y) => {
      createLinePositions(left, right, fieldSpacing).forEach((x) => {
        addScrew(locations, x, y, "horizontal-field", "Horizontal bracing");
      });
    });

  return locations.map((point) => ({
    ...point,
    x: point.x - L / 2,
    y: point.y - H / 2,
  }));
}

const fail = (error) => ({ success: false, error });
const isPositive = (value) => Number.isFinite(value) && value > 0;

export function calculateScrewLayout(inputs) {
  const {
    specimenType = "control",
    edgeDistance = EDGE_DISTANCE,
  } = inputs;

  const h = Number(inputs.panelHeight);
  const l = Number(inputs.panelLength);
  const perimeter = Number(inputs.perimeterSpacing);
  const field = Number(inputs.fieldSpacing);
  const horizontal = Number(inputs.horizontalSpacing);
  const e = Number(edgeDistance);

  if (!isPositive(h)) return fail("Panel height must be greater than zero.");
  if (!isPositive(l)) return fail("Panel length must be greater than zero.");
  if (!isPositive(perimeter)) {
    return fail("Perimeter screw spacing must be greater than zero.");
  }
  if (!isPositive(field)) {
    return fail("Field/intermediate screw spacing must be greater than zero.");
  }
  if (!Number.isFinite(e) || e < 0 || 2 * e >= Math.min(h, l)) {
    return fail("Panel is too small for the screw edge distance.");
  }

  const common = {
    panelHeight: h,
    panelLength: l,
    perimeterSpacing: perimeter,
    fieldSpacing: field,
    edgeDistance: e,
  };

  let screws;
  let details = {
    nx: null,
    ny: null,
    nField: null,
    actualXSpacing: null,
    actualYSpacing: null,
    actualFieldSpacing: null,
  };

  if (specimenType === "control") {
    const { screws: controlScrews, ...rest } = generateThesisControlLayout(common);
    screws = controlScrews;
    details = rest;
  } else if (specimenType === "intermediateBracing") {
    if (!isPositive(horizontal)) {
      return fail("Horizontal intermediate spacing must be greater than zero.");
    }
    screws = generateIntermediateBracingLayout({
      ...common,
      horizontalSpacing: horizontal,
    });
  } else {
    return fail("Invalid specimen type.");
  }

  const numbered = screws.map((screw, index) => ({ ...screw, number: index + 1 }));

  return {
    success: true,
    origin: "center",
    specimenType,
    edgeDistance: e,
    totalScrews: numbered.length,
    screwLocations: numbered,
    ...details,
  };
}