import { useId } from "react";

function niceStep(span) {
  if (!(span > 0)) {
    return 10;
  }

  const raw = span / 6;
  const exp = Math.floor(Math.log10(raw));
  const mag = 10 ** exp;
  const norm = raw / mag;

  if (norm < 1.5) {
    return mag;
  }
  if (norm < 3.5) {
    return 2 * mag;
  }
  if (norm < 7.5) {
    return 5 * mag;
  }
  return 10 * mag;
}

function ticks(min, max, step) {
  const eps = step * 1e-4;
  const start = Math.ceil((min - eps) / step) * step;
  const values = [];
  for (let v = start; v <= max + eps; v += step) {
    const rounded = Number(v.toPrecision(8));
    values.push(Object.is(rounded, -0) ? 0 : rounded);
  }
  return values;
}

function estimateTextWidth(label, fontSize = 11) {
  const text = String(label);
  let width = 0;
  for (const ch of text) {
    if (ch === "." || ch === "," || ch === " ") {
      width += fontSize * 0.32;
    } else if (ch === "-") {
      width += fontSize * 0.42;
    } else {
      width += fontSize * 0.62;
    }
  }
  return width;
}

function boxesOverlap(a, b, pad = 0) {
  return !(
    a.right + pad <= b.left ||
    b.right + pad <= a.left ||
    a.bottom + pad <= b.top ||
    b.bottom + pad <= a.top
  );
}

export default function SectionGraph({ nodes = [], edges = [] }) {
  const clipId = useId();
  const validNodes = nodes.filter(
    (node) => Number.isFinite(Number(node.x)) && Number.isFinite(Number(node.y))
  );

  const nodeMap = new Map(
    validNodes.map((node) => [Number(node.id), { ...node, x: Number(node.x), y: Number(node.y) }])
  );

  const xs = validNodes.map((n) => Number(n.x));
  const ys = validNodes.map((n) => Number(n.y));

  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 100;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 100;

  const pad = Math.max((maxX - minX) * 0.12, (maxY - minY) * 0.12, 8);
  const x0 = minX - pad;
  const x1 = maxX + pad;
  const y0 = minY - pad;
  const y1 = maxY + pad;
  const spanX = Math.max(x1 - x0, 1);
  const spanY = Math.max(y1 - y0, 1);
  const span = Math.max(spanX, spanY);
  const midX = (x0 + x1) / 2;
  const midY = (y0 + y1) / 2;
  const viewMinX = midX - span / 2;
  const viewMaxX = midX + span / 2;
  const viewMinY = midY - span / 2;
  const viewMaxY = midY + span / 2;

  const step = niceStep(span);
  const xTicks = ticks(viewMinX, viewMaxX, step);
  const yTicks = ticks(viewMinY, viewMaxY, step);

  const width = 420;
  const height = 320;
  const tickFontSize = 11;
  const maxYLabelWidth = yTicks.reduce(
    (maxW, tick) => Math.max(maxW, estimateTextWidth(tick, tickFontSize)),
    estimateTextWidth("0", tickFontSize)
  );
  const lastXLabelWidth = xTicks.length
    ? estimateTextWidth(xTicks[xTicks.length - 1], tickFontSize)
    : estimateTextWidth("0", tickFontSize);

  const margin = {
    top: 28,
    right: Math.max(24, Math.ceil(lastXLabelWidth / 2 + 10)),
    bottom: 44,
    left: Math.max(44, Math.ceil(maxYLabelWidth + 16)),
  };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const plotRight = margin.left + innerW;
  const plotBottom = margin.top + innerH;

  const toX = (x) =>
    margin.left + ((x - viewMinX) / (viewMaxX - viewMinX)) * innerW;
  const toY = (y) =>
    plotBottom - ((y - viewMinY) / (viewMaxY - viewMinY)) * innerH;

  const yTickLabelX = margin.left - 8;
  const visibleYLabels = [];
  for (const tick of yTicks) {
    const y = toY(tick) + 3.5;
    const w = estimateTextWidth(tick, tickFontSize);
    const box = {
      left: yTickLabelX - w,
      right: yTickLabelX,
      top: y - 9.5,
      bottom: y + 2,
    };
    if (!visibleYLabels.some((prev) => boxesOverlap(box, prev.box, 3))) {
      visibleYLabels.push({ tick, y, box });
    }
  }

  const xTickLabelY = plotBottom + 15;
  const visibleXLabels = [];
  for (const tick of xTicks) {
    const x = toX(tick);
    const w = estimateTextWidth(tick, tickFontSize);
    const box = {
      left: x - w / 2,
      right: x + w / 2,
      top: xTickLabelY - 9.5,
      bottom: xTickLabelY + 2,
    };
    const overlapsX = visibleXLabels.some((prev) => boxesOverlap(box, prev.box, 5));
    const overlapsY = visibleYLabels.some((prev) => boxesOverlap(box, prev.box, 3));
    if (!overlapsX && !overlapsY) {
      visibleXLabels.push({ tick, x, box });
    }
  }

  const showXAxisZero = viewMinY <= 0 && 0 <= viewMaxY;
  const showYAxisZero = viewMinX <= 0 && 0 <= viewMaxX;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <h3 className="mb-1 text-[14px] font-semibold text-blue-900">
        Section Plot
      </h3>
      <div className="min-h-0 flex-1 border border-slate-300 bg-white">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={margin.left} y={margin.top} width={innerW} height={innerH} />
            </clipPath>
          </defs>

          <rect width={width} height={height} fill="#fbfcfe" />
          <rect
            x={margin.left}
            y={margin.top}
            width={innerW}
            height={innerH}
            fill="#ffffff"
            stroke="#e2e8f0"
            strokeWidth="1"
          />

          <g clipPath={`url(#${clipId})`}>
            {xTicks.map((tick) => (
              <line
                key={`x-grid-${tick}`}
                x1={toX(tick)}
                y1={margin.top}
                x2={toX(tick)}
                y2={plotBottom}
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            ))}

            {yTicks.map((tick) => (
              <line
                key={`y-grid-${tick}`}
                x1={margin.left}
                y1={toY(tick)}
                x2={plotRight}
                y2={toY(tick)}
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            ))}

            {showXAxisZero && (
              <line
                x1={margin.left}
                y1={toY(0)}
                x2={plotRight}
                y2={toY(0)}
                stroke="#94a3b8"
                strokeWidth="1"
              />
            )}
            {showYAxisZero && (
              <line
                x1={toX(0)}
                y1={margin.top}
                x2={toX(0)}
                y2={plotBottom}
                stroke="#94a3b8"
                strokeWidth="1"
              />
            )}

            {/* Render edges as exact physical polygons (± t/2 in true mm coordinates) */}
            {edges.map((edge) => {
              const start = nodeMap.get(Number(edge.startNode));
              const end = nodeMap.get(Number(edge.endNode));
              if (!start || !end) {
                return null;
              }
              const t = Number(edge.thickness) || 1;
              const dx = end.x - start.x;
              const dy = end.y - start.y;
              const len = Math.hypot(dx, dy);
              if (len <= 0) return null;

              // Unit normal vector in millimeter coordinates
              const nx = -dy / len;
              const ny = dx / len;
              const halfT = t / 2;

              // 4 exact corners in millimeter coordinates:
              // exactly (x ± halfT * nx, y ± halfT * ny)
              const p1 = { x: start.x + halfT * nx, y: start.y + halfT * ny };
              const p2 = { x: end.x + halfT * nx, y: end.y + halfT * ny };
              const p3 = { x: end.x - halfT * nx, y: end.y - halfT * ny };
              const p4 = { x: start.x - halfT * nx, y: start.y - halfT * ny };

              const pointsStr = `${toX(p1.x)},${toY(p1.y)} ${toX(p2.x)},${toY(p2.y)} ${toX(p3.x)},${toY(p3.y)} ${toX(p4.x)},${toY(p4.y)}`;

              const pxPerMm = innerH / (viewMaxY - viewMinY);
              const showCenterline = t * pxPerMm >= 5;

              return (
                <g key={edge.id}>
                  {/* Solid physical plate */}
                  <polygon
                    points={pointsStr}
                    fill="#2563eb"
                    stroke="#1d4ed8"
                    strokeWidth="0.5"
                  />
                  {/* Dashed centerline along the input nodes */}
                  {showCenterline && (
                    <line
                      x1={toX(start.x)}
                      y1={toY(start.y)}
                      x2={toX(end.x)}
                      y2={toY(end.y)}
                      stroke="#ffffff"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      strokeOpacity="0.75"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {visibleXLabels.map(({ tick, x }) => (
            <text
              key={`x-label-${tick}`}
              x={x}
              y={xTickLabelY}
              textAnchor="middle"
              fill="#64748b"
              fontSize={tickFontSize}
            >
              {tick}
            </text>
          ))}

          {visibleYLabels.map(({ tick, y }) => (
            <text
              key={`y-label-${tick}`}
              x={yTickLabelX}
              y={y}
              textAnchor="end"
              fill="#64748b"
              fontSize={tickFontSize}
            >
              {tick}
            </text>
          ))}

          {validNodes.map((node) => {
            const x = Number(node.x);
            const y = Number(node.y);
            return (
              <g key={node.id}>
                <circle
                  cx={toX(x)}
                  cy={toY(y)}
                  r="3.5"
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth="1"
                />
                <text
                  x={toX(x) + 6}
                  y={toY(y) - 6}
                  fill="#0f172a"
                  fontSize="12"
                  fontWeight="600"
                >
                  {node.id}
                </text>
              </g>
            );
          })}

          <text
            x={margin.left + innerW / 2}
            y={height - 7}
            textAnchor="middle"
            fill="#64748b"
            fontSize={tickFontSize}
          >
            X (mm)
          </text>
          <text
            x={10}
            y={15}
            textAnchor="start"
            fill="#64748b"
            fontSize={tickFontSize}
          >
            Y (mm)
          </text>
        </svg>
      </div>
    </div>
  );
}
