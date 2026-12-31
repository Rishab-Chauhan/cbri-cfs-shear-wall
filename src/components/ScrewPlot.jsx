const LOCATION_COLORS = {
  "Top edge": "#1d4ed8",
  "Bottom edge": "#1d4ed8",
  "Left edge": "#1d4ed8",
  "Right edge": "#1d4ed8",
  "Intermediate stud": "#dc2626",
  "Horizontal bracing": "#059669",
};

/* Minimum on-screen gap (SVG units) so the edge distance can be seen. */
const MIN_GAP = 9;

function colorFor(location) {
  return LOCATION_COLORS[location] || "#111827";
}

export default function ScrewPlot({
  screws = [],
  panelLength,
  panelHeight,
}) {
  const L = Number(panelLength);
  const H = Number(panelHeight);

  if (!Number.isFinite(L) || !Number.isFinite(H) || L <= 0 || H <= 0) {
    return (
      <p className="text-[12px] text-slate-500">
        Panel dimensions are required to plot the screws.
      </p>
    );
  }

  const svgWidth = 420;
  const svgHeight = 280;
  const margin = { top: 22, right: 28, bottom: 28, left: 36 };
  const plotWidth = svgWidth - margin.left - margin.right;
  const plotHeight = svgHeight - margin.top - margin.bottom;
  const scale = Math.min(plotWidth / L, plotHeight / H);

  const cx = margin.left + plotWidth / 2;
  const cy = margin.top + plotHeight / 2;
  const halfW = (L / 2) * scale;
  const halfH = (H / 2) * scale;

  const left = cx - halfW;
  const right = cx + halfW;
  const top = cy - halfH;
  const bottom = cy + halfH;

  /* Edge distance, read from the outermost screws. */
  const xMax = Math.max(0, ...screws.map((s) => Math.abs(s.x)));
  const yMax = Math.max(0, ...screws.map((s) => Math.abs(s.y)));
  const edgeX = xMax > 0 ? Math.max(0, L / 2 - xMax) : 0;
  const edgeY = yMax > 0 ? Math.max(0, H / 2 - yMax) : 0;
  const hasGap = edgeX > 0.01 && edgeY > 0.01;

  const gapX = hasGap ? Math.max(edgeX * scale, MIN_GAP) : 0;
  const gapY = hasGap ? Math.max(edgeY * scale, MIN_GAP) : 0;

  /* The panel outline stays true size; screws are drawn inside the enlarged gap. */
  const scaleX = hasGap ? (halfW - gapX) / xMax : scale;
  const scaleY = hasGap ? (halfH - gapY) / yMax : scale;

  const xToSvg = (x) => cx + x * scaleX;
  const yToSvg = (y) => cy - y * scaleY;

  const label = (value) => Number(value.toFixed(1));

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      <rect width={svgWidth} height={svgHeight} fill="#fbfcfe" />
      <rect
        x={left}
        y={top}
        width={right - left}
        height={bottom - top}
        fill="#ffffff"
        stroke="#1e3a8a"
        strokeWidth="1.5"
      />
      <line x1={left} y1={cy} x2={right} y2={cy} stroke="#e2e8f0" strokeWidth="1" />
      <line x1={cx} y1={top} x2={cx} y2={bottom} stroke="#e2e8f0" strokeWidth="1" />

      {hasGap ? (
        <>
          {/* Screw line, inset from the panel edge */}
          <rect
            x={left + gapX}
            y={top + gapY}
            width={right - left - 2 * gapX}
            height={bottom - top - 2 * gapY}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="0.8"
            strokeDasharray="3 2"
          />

          {/* Vertical edge distance, top right */}
          <g stroke="#b45309" strokeWidth="0.8">
            <line x1={right + 2} y1={top} x2={right + 22} y2={top} />
            <line x1={right + 2} y1={top + gapY} x2={right + 22} y2={top + gapY} />
            <line x1={right + 16} y1={top} x2={right + 16} y2={top + gapY} />
          </g>
          <text x={right + 26} y={top + gapY / 2 + 3} fill="#b45309" fontSize="10">
            {label(edgeY)} mm
          </text>

          {/* Horizontal edge distance, top left */}
          <g stroke="#b45309" strokeWidth="0.8">
            <line x1={left} y1={top - 2} x2={left} y2={top - 12} />
            <line x1={left + gapX} y1={top - 2} x2={left + gapX} y2={top - 12} />
            <line x1={left} y1={top - 8} x2={left + gapX} y2={top - 8} />
          </g>
          <text x={left - 4} y={top - 5} textAnchor="end" fill="#b45309" fontSize="10">
            {label(edgeX)} mm
          </text>

          <text x={svgWidth - 6} y={svgHeight - 6} textAnchor="end" fill="#64748b" fontSize="9">
            Edge gap enlarged for clarity
          </text>
        </>
      ) : null}

      {screws.map((screw) => (
        <g key={screw.number}>
          <circle
            cx={xToSvg(screw.x)}
            cy={yToSvg(screw.y)}
            r="3"
            fill={colorFor(screw.location)}
            stroke="#ffffff"
            strokeWidth="0.8"
          />
          <text
            x={xToSvg(screw.x) + 4}
            y={yToSvg(screw.y) - 4}
            fill="#0f172a"
            fontSize="8"
          >
            {screw.number}
          </text>
        </g>
      ))}

      <text x={cx} y={bottom + 16} textAnchor="middle" fill="#334155" fontSize="10">
        L = {L} mm
      </text>
      <text
        x={left - 14}
        y={cy}
        textAnchor="middle"
        fill="#334155"
        fontSize="10"
        transform={`rotate(-90 ${left - 14} ${cy})`}
      >
        H = {H} mm
      </text>
    </svg>
  );
}