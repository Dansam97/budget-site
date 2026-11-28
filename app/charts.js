// Hearth & Ledger — charts drawn as inline SVG.
//
// Every chart is a pure function from numbers to an SVG string: no
// library, no canvas, no network. The donut shows where the money went,
// the comparison bars put income next to spending and saving, and the
// category bars rank the categories biggest first.

const TAU = Math.PI * 2;

function arcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const large = endAngle - startAngle > Math.PI ? 1 : 0;
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x1, y1] = p(rOuter, startAngle);
  const [x2, y2] = p(rOuter, endAngle);
  const [x3, y3] = p(rInner, endAngle);
  const [x4, y4] = p(rInner, startAngle);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOuter} ${rOuter} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rInner} ${rInner} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

// slices: [{ label, value, color }] — zero-value slices are skipped, and
// a single slice filling the whole ring is drawn as a full annulus.
export function donutSVG(slices, { size = 230, centerTop = '', centerBottom = '' } = {}) {
  const total = slices.reduce((sum, s) => sum + Math.max(s.value, 0), 0);
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 4;
  const rInner = rOuter * 0.68;
  let body = '';

  if (total <= 0) {
    body = `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="#efe7d6" stroke-width="${rOuter - rInner}"/>`;
  } else {
    const live = slices.filter((s) => s.value > 0);
    if (live.length === 1) {
      body = `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="${live[0].color}" stroke-width="${rOuter - rInner}"><title>${live[0].label}</title></circle>`;
    } else {
      let angle = -Math.PI / 2;
      for (const slice of live) {
        const sweep = (slice.value / total) * TAU;
        const end = angle + Math.max(sweep - 0.015, 0.005);
        body += `<path d="${arcPath(cx, cy, rOuter, rInner, angle, end)}" fill="${slice.color}"><title>${slice.label}</title></path>`;
        angle += sweep;
      }
    }
  }

  const texts = `
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="Georgia, serif" font-size="21" font-weight="700" fill="#22302b">${centerTop}</text>
    <text x="${cx}" y="${cy + 17}" text-anchor="middle" font-size="11.5" fill="#54645c">${centerBottom}</text>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category donut chart">${body}${texts}</svg>`;
}

// Three fat horizontal bars — income, spending, saving — on one scale.
export function compareBarsSVG({ income, spent, saved }, moneyFn) {
  const rows = [
    { label: 'Income', value: income, color: '#14665a' },
    { label: 'Spending', value: spent, color: '#bc4b38' },
    { label: 'Into savings', value: saved, color: '#2e7d4f' },
  ];
  const max = Math.max(...rows.map((r) => r.value), 1);
  const width = 520;
  const rowH = 44;
  const height = rows.length * rowH + 6;
  let body = '';
  rows.forEach((row, i) => {
    const y = i * rowH + 6;
    const w = Math.max((row.value / max) * (width - 170), row.value > 0 ? 6 : 0);
    body += `
      <text x="0" y="${y + 19}" font-size="13.5" font-weight="600" fill="#22302b">${row.label}</text>
      <rect x="118" y="${y + 4}" width="${width - 170}" height="17" rx="8.5" fill="#efe7d6"/>
      <rect x="118" y="${y + 4}" width="${w.toFixed(1)}" height="17" rx="8.5" fill="${row.color}"/>
      <text x="${width}" y="${y + 19}" text-anchor="end" font-size="13.5" font-weight="700" fill="#22302b">${moneyFn(row.value)}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Income compared with spending and savings" style="max-width:${width}px">${body}</svg>`;
}

// Ranked horizontal bars for any labelled amounts, biggest first.
// Labels are shortened to fit their column (an ellipsis keeps the chart
// honest) and bars stop short of the amount column, so neither the
// label nor the figure ever runs under a bar.
export function categoryBarsSVG(rows, moneyFn, { width = 520 } = {}) {
  const sorted = [...rows].filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const max = Math.max(...sorted.map((r) => r.value), 1);
  const rowH = 34;
  const height = sorted.length * rowH + 4;
  const barX = 158;
  const barMax = width - barX - 52;
  const fitLabel = (label) => (label.length > 21 ? `${label.slice(0, 20)}…` : label);
  let body = '';
  sorted.forEach((row, i) => {
    const y = i * rowH + 4;
    const w = Math.max((row.value / max) * barMax, 6);
    body += `
      <text x="0" y="${y + 15}" font-size="12.5" fill="#22302b">${fitLabel(row.label)}</text>
      <rect x="${barX}" y="${y + 3}" width="${barMax}" height="14" rx="7" fill="#efe7d6"/>
      <rect x="${barX}" y="${y + 3}" width="${w.toFixed(1)}" height="14" rx="7" fill="${row.color}"/>
      <text x="${width}" y="${y + 15}" text-anchor="end" font-size="13" font-weight="600" fill="#22302b">${moneyFn(row.value)}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Amounts by category, biggest first" style="max-width:${width}px">${body}</svg>`;
}
