import { useEffect, useRef, useState } from 'react';

// Complaints raised and resolved per day (grouped columns), with a hover and
// keyboard readout and a data table. Colors are categorical slots 1 and 2 of
// the reference palette, validated for color-vision deficiency (worst ΔE 26.6).
// Orange is under 3:1 on white, so the legend and the table carry identity and
// values too. The portal has no dark theme, so the chart is light-only.
const SERIES = [
  { key: 'raised', label: 'Raised', color: '#257de0' },
  { key: 'resolved', label: 'Resolved', color: '#f47230' },
];
const INK = {
  primary: '#191919',
  secondary: '#666666',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  hover: '#f2f2f2',
};
const PLOT_HEIGHT = 160;
const MARGIN = { top: 8, right: 8, bottom: 26, left: 30 };
const BAR_MAX = 12; // px; columns never fill their slot
const GAP = 2; // px surface gap between the two columns of a day
const LABEL_EVERY = 7; // days between date labels, counted back from today

const parseDay = (date) => new Date(`${date}T00:00:00`);
const shortDate = (date) => parseDay(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const longDate = (date) => parseDay(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

// Clean integer ticks: 0..4 for small counts, otherwise four equal steps.
const axisTicks = (max) => {
  const step = max <= 4 ? 1 : Math.ceil(max / 4);
  const top = max <= 4 ? 4 : step * 4;
  return Array.from({ length: top / step + 1 }, (_, index) => index * step);
};

// Column with a 4px rounded data end and a square foot on the baseline.
const columnPath = (x, y, width, height) => {
  const r = Math.min(4, width / 2, height);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
};

const useWidth = (ref) => {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
};

const TrendChart = ({ trend = [] }) => {
  const containerRef = useRef(null);
  const width = useWidth(containerRef);
  const [active, setActive] = useState(null);

  const days = trend.length;
  const totals = SERIES.map((series) => trend.reduce((sum, day) => sum + (day[series.key] || 0), 0));
  const max = Math.max(0, ...trend.flatMap((day) => SERIES.map((series) => day[series.key] || 0)));
  const ticks = axisTicks(max);
  const top = ticks.at(-1);

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const band = days ? plotWidth / days : 0;
  const barWidth = Math.max(2, Math.min(BAR_MAX, (band * 0.72 - GAP) / 2));
  const y = (value) => MARGIN.top + PLOT_HEIGHT - (value / top) * PLOT_HEIGHT;
  const bandX = (index) => MARGIN.left + index * band;
  const height = MARGIN.top + PLOT_HEIGHT + MARGIN.bottom;

  const handleKeyDown = (event) => {
    if (!days) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? 1 : -1;
      setActive((current) => Math.min(days - 1, Math.max(0, (current ?? days - 1) + (current === null ? 0 : step))));
    } else if (event.key === 'Home') {
      setActive(0);
    } else if (event.key === 'End') {
      setActive(days - 1);
    } else if (event.key === 'Escape') {
      setActive(null);
    }
  };

  const activeDay = active !== null ? trend[active] : null;
  const tooltipLeft = active !== null ? bandX(active) + band / 2 : 0;
  const flipTooltip = tooltipLeft > width - 150;

  return (
    <div>
      <p className="text-sm text-gray-600">
        <span className="font-semibold text-gray-900">{totals[0]}</span> raised ·{' '}
        <span className="font-semibold text-gray-900">{totals[1]}</span> resolved in the last {days} days
      </p>

      {/* Legend (two series) */}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs" style={{ color: INK.secondary }}>
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: series.color }} />
            {series.label}
          </li>
        ))}
      </ul>

      <div
        ref={containerRef}
        className="relative mt-2 outline-none focus-visible:ring-2 focus-visible:ring-kle-red rounded"
        style={{ height }}
        tabIndex={0}
        role="group"
        aria-label={`Complaints raised and resolved per day for the last ${days} days. Use the left and right arrow keys to read each day.`}
        onKeyDown={handleKeyDown}
        onFocus={() => setActive((current) => current ?? days - 1)}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        {width > 0 && days > 0 && (
          <svg width={width} height={height} aria-hidden="true" style={{ display: 'block' }}>
            {/* Gridlines and y ticks */}
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(tick) + 0.5}
                  y2={y(tick) + 0.5}
                  stroke={tick === 0 ? INK.axis : INK.grid}
                  strokeWidth="1"
                />
                <text
                  x={MARGIN.left - 6}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  fontSize="11"
                  fill={INK.secondary}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {tick}
                </text>
              </g>
            ))}

            {/* Hover wash behind the active day */}
            {active !== null && (
              <rect x={bandX(active)} y={MARGIN.top} width={band} height={PLOT_HEIGHT} fill={INK.hover} />
            )}

            {/* Columns: raised then resolved, 2px apart, centred in each day */}
            {trend.map((day, index) => {
              const groupWidth = barWidth * 2 + GAP;
              const start = bandX(index) + (band - groupWidth) / 2;
              return SERIES.map((series, seriesIndex) => {
                const value = day[series.key] || 0;
                if (value === 0) return null;
                const barHeight = (value / top) * PLOT_HEIGHT;
                return (
                  <path
                    key={`${day.date}-${series.key}`}
                    d={columnPath(start + seriesIndex * (barWidth + GAP), y(value), barWidth, barHeight)}
                    fill={series.color}
                  />
                );
              });
            })}

            {/* Date labels: every week back from today */}
            {trend.map((day, index) => {
              if ((days - 1 - index) % LABEL_EVERY !== 0) return null;
              const isToday = index === days - 1;
              return (
                <text
                  key={`label-${day.date}`}
                  x={isToday ? width - MARGIN.right : bandX(index) + band / 2}
                  y={MARGIN.top + PLOT_HEIGHT + 17}
                  textAnchor={isToday ? 'end' : 'middle'}
                  fontSize="11"
                  fill={INK.secondary}
                >
                  {isToday ? 'Today' : shortDate(day.date)}
                </text>
              );
            })}

            {/* Hit targets: the whole day column, larger than the marks */}
            {trend.map((day, index) => (
              <rect
                key={`hit-${day.date}`}
                x={bandX(index)}
                y={MARGIN.top}
                width={band}
                height={PLOT_HEIGHT}
                fill="transparent"
                onPointerEnter={() => setActive(index)}
                onPointerMove={() => setActive(index)}
              />
            ))}
          </svg>
        )}

        {activeDay && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 rounded-md border bg-white px-3 py-2 text-xs shadow-md"
            style={{
              left: tooltipLeft,
              top: MARGIN.top,
              transform: flipTooltip ? 'translateX(calc(-100% - 10px))' : 'translateX(10px)',
              borderColor: 'rgba(11,11,11,0.10)',
              color: INK.secondary,
              minWidth: 120,
            }}
          >
            <div className="mb-1">{longDate(activeDay.date)}</div>
            {SERIES.map((series) => (
              <div key={series.key} className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded" style={{ background: series.color }} />
                <span className="font-semibold" style={{ color: INK.primary, fontVariantNumeric: 'tabular-nums' }}>
                  {activeDay[series.key] || 0}
                </span>
                <span>{series.label.toLowerCase()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Table view: every value without hovering */}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-gray-600 hover:text-gray-900">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded border border-gray-100">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-gray-50 text-gray-500">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Date</th>
                {SERIES.map((series) => (
                  <th key={series.key} scope="col" className="px-3 py-2 text-right font-medium">{series.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {[...trend].reverse().map((day) => (
                <tr key={day.date}>
                  <th scope="row" className="px-3 py-1.5 font-normal">{longDate(day.date)}</th>
                  {SERIES.map((series) => (
                    <td key={series.key} className="px-3 py-1.5 text-right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {day[series.key] || 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

export default TrendChart;
