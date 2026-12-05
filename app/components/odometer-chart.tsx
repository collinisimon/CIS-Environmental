"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ODOMETER_READING_SAVED } from "@/lib/odometer-events";
import { getOdometerHistory, type OdometerHistory } from "@/lib/odometer-history";

const width = 800;
const height = 310;
const left = 85;
const right = 750;
const top = 20;
const bottom = 247;
const day = 86_400_000;
const colors = ["#17624e", "#244f9b", "#a54a14", "#7545a1", "#a92e56", "#147486", "#6b6516", "#4e617d"];
const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 20 });
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export function OdometerChart() {
  const [history, setHistory] = useState<OdometerHistory>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let request = 0;

    async function load() {
      const current = ++request;
      try {
        const data = await getOdometerHistory();
        if (active && current === request) {
          setHistory(data);
          setError(false);
        }
      } catch {
        if (active && current === request) setError(true);
      } finally {
        if (active && current === request) setLoading(false);
      }
    }

    void load();
    window.addEventListener(ODOMETER_READING_SAVED, load);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener(ODOMETER_READING_SAVED, load);
      window.removeEventListener("focus", load);
    };
  }, [retry]);

  return (
    <section aria-labelledby="odometer-chart-title" aria-busy={loading} className="mt-5 space-y-4 rounded-lg bg-white p-4 sm:p-6">
      <header>
        <h2 id="odometer-chart-title" className="text-lg font-semibold">Odometer readings over time</h2>
        <p className="mt-1 text-sm text-gray-600">Each point shows the total mileage recorded on that date.</p>
      </header>
      {loading ? (
        <p role="status" className="text-gray-600">Loading odometer readings…</p>
      ) : error ? (
        <div className="space-y-2">
          <p role="alert" className="text-red-600">Unable to load odometer readings.</p>
          <button className="text-green-700 underline" onClick={() => setRetry((count) => count + 1)}>Try again</button>
        </div>
      ) : history.some((vehicle) => vehicle.readings.length > 0) ? (
        <HistoryPlot history={history} />
      ) : (
        <p className="text-gray-600">
          No odometer readings yet. <Link href="/vehicles/odometer" className="text-green-700 underline">Log a reading</Link> to start the chart.
        </p>
      )}
    </section>
  );
}

function HistoryPlot({ history }: { history: OdometerHistory }) {
  const [activePoint, setActivePoint] = useState<string | null>(null);
  const readings = history.flatMap((vehicle) => vehicle.readings);
  const bounds = readings.reduce(
    (range, reading) => ({
      first: Math.min(range.first, reading.date),
      last: Math.max(range.last, reading.date),
      low: Math.min(range.low, reading.mileage),
      high: Math.max(range.high, reading.mileage),
    }),
    { first: Infinity, last: -Infinity, low: Infinity, high: -Infinity },
  );

  const dateSpan = Math.max(bounds.last - bounds.first, 4 * day);
  const dateStart = bounds.first - (dateSpan - (bounds.last - bounds.first)) / 2;
  const x = (date: number) => left + (date - dateStart) / dateSpan * (right - left);

  const targetStep = Math.max((bounds.high - bounds.low) / 4, 1);
  const magnitude = 10 ** Math.floor(Math.log10(targetStep));
  const step = ([1, 2, 5, 10].find((factor) => factor * magnitude >= targetStep) ?? 10) * magnitude;
  const low = Math.floor(bounds.low / step) * step;
  const high = Math.max(Math.ceil(bounds.high / step) * step, low + step);
  const y = (mileage: number) => bottom - (mileage - low) / (high - low) * (bottom - top);
  const mileageTicks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, index) => low + step * index);
  const dateTicks = Array.from({ length: 5 }, (_, index) => dateStart + dateSpan * index / 4);

  const lines = history.map((vehicle, index) => ({
    ...vehicle,
    color: colors[index % colors.length],
    dash: index < colors.length ? undefined : `${4 + 2 * Math.floor(index / colors.length)} 4`,
  }));

  const points = new Map<string, { x: number; y: number; date: number; mileage: number; labels: string[]; color: string }>();
  for (const vehicle of lines) {
    for (const reading of vehicle.readings) {
      const key = `${reading.date}/${reading.mileage}`;
      const existing = points.get(key);
      if (existing) {
        if (!existing.labels.includes(vehicle.label)) existing.labels.push(vehicle.label);
      } else {
        points.set(key, {
          x: x(reading.date),
          y: y(reading.mileage),
          date: reading.date,
          mileage: reading.mileage,
          labels: [vehicle.label],
          color: vehicle.color,
        });
      }
    }
  }
  const selected = activePoint ? points.get(activePoint) : undefined;

  return (
    <>
      <ul aria-label="Vehicles" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {lines.map((vehicle) => (
          <li key={vehicle.id} className="flex items-center gap-2">
            <svg width="24" height="12" aria-hidden="true">
              <line x1="0" x2="24" y1="6" y2="6" stroke={vehicle.color} strokeWidth="3" strokeDasharray={vehicle.dash} />
              <circle cx="12" cy="6" r="3" fill={vehicle.color} />
            </svg>
            <span>{vehicle.label}{vehicle.readings.length === 0 && <span className="text-gray-600"> (no readings)</span>}</span>
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto">
        <div className="relative min-w-[560px]">
          <svg
            aria-label="Line chart of odometer mileage by date"
            role="group"
            viewBox={`0 0 ${width} ${height}`}
            className="block w-full text-gray-600"
          >
            {mileageTicks.map((tick) => (
              <g key={tick} aria-hidden="true">
                <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" />
                <text x={left - 10} y={y(tick)} textAnchor="end" dominantBaseline="middle" fill="currentColor">{numberFormat.format(tick)}</text>
              </g>
            ))}
            {dateTicks.map((tick) => (
              <text key={tick} x={x(tick)} y={bottom + 22} textAnchor="middle" fill="currentColor" aria-hidden="true">
                {shortDate.format(tick)}
              </text>
            ))}
            <text x={(left + right) / 2} y={height - 12} textAnchor="middle" fill="currentColor" aria-hidden="true">Date</text>
            <text transform={`translate(18 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle" fill="currentColor" aria-hidden="true">Miles driven</text>
            {lines.filter((vehicle) => vehicle.readings.length > 1).map((vehicle) => (
              <polyline
                key={vehicle.id}
                points={vehicle.readings.map((reading) => `${x(reading.date)},${y(reading.mileage)}`).join(" ")}
                fill="none"
                stroke={vehicle.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeDasharray={vehicle.dash}
                aria-hidden="true"
              />
            ))}
            {Array.from(points, ([key, point]) => (
              <g
                key={key}
                role="button"
                tabIndex={0}
                aria-label={`${point.labels.join(", ")}, ${fullDate.format(point.date)}, ${numberFormat.format(point.mileage)} miles`}
                aria-pressed={key === activePoint}
                className="cursor-pointer outline-none"
                onFocus={() => setActivePoint(key)}
                onBlur={() => setActivePoint(null)}
                onPointerEnter={() => setActivePoint(key)}
                onPointerLeave={() => setActivePoint(null)}
                onClick={() => setActivePoint(key)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setActivePoint(null);
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActivePoint(key);
                  }
                }}
              >
                <circle cx={point.x} cy={point.y} r={11} fill="transparent" />
                <circle cx={point.x} cy={point.y} r={key === activePoint ? 6 : 4} fill={point.color} stroke="white" strokeWidth="1.5" />
              </g>
            ))}
          </svg>
          {selected && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-10 w-max max-w-48 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs shadow-md"
              style={{
                left: `${selected.x / width * 100}%`,
                top: `${selected.y / height * 100}%`,
                transform: `translate(${selected.x > width / 2 ? "calc(-100% - 10px)" : "10px"}, ${selected.y > height / 2 ? "calc(-100% - 8px)" : "8px"})`,
              }}
            >
              <p className="font-semibold">{selected.labels.join(", ")}</p>
              <p className="text-gray-600">{fullDate.format(selected.date)}</p>
              <p>{numberFormat.format(selected.mileage)} miles</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
