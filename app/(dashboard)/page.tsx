"use client";

import Link from "next/link";
import { useState } from "react";
import { MileageRangeSelect } from "@/app/components/mileage-range-select";
import { OdometerChart } from "@/app/components/odometer-chart";
import { PageIntro } from "@/app/components/page-intro";
import { calculateMonthlyMileage, filterOdometerHistory, type MileageRange } from "@/lib/odometer-history";
import { useOdometerHistory } from "@/lib/use-odometer-history";

export default function DashboardPage() {
  const { history, loading, error, retry } = useOdometerHistory();
  const [range, setRange] = useState<MileageRange>("all");
  const visibleHistory = filterOdometerHistory(history, range);
  const statistic = calculateMonthlyMileage(visibleHistory);

  return (
    <main aria-label="Dashboard" className="p-8">
      <div className="mx-auto max-w-4xl">
        <PageIntro title="Dashboard" description="Review your driving activity and manage your sustainability goal." />
        <section aria-labelledby="monthly-mileage-title" aria-busy={loading} className="mileage-card space-y-3 rounded-lg bg-white p-6 shadow">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <h2 id="monthly-mileage-title" className="text-lg font-semibold">Average Monthly Miles Driven</h2>
            <MileageRangeSelect range={range} onChange={setRange} section="average monthly miles driven" />
          </header>
          <div aria-live="polite">
            {loading ? (
              <p className="text-gray-600">Loading monthly mileage...</p>
            ) : error ? (
              <div className="space-y-2">
                <p role="alert" className="text-red-600">Unable to load monthly mileage. Please try again.</p>
                <button onClick={retry} className="text-green-700 underline">Try again</button>
              </div>
            ) : statistic ? (
              <>
                <p className="mileage-value text-green-700">
                  {Math.round(statistic.total).toLocaleString("en-US")} <span className="text-lg font-normal">miles/month</span>
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  As of {new Date(statistic.asOf).toLocaleDateString("en-US", {
                    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
                  })}
                </p>
              </>
            ) : (
              <p className="text-gray-600">Not enough odometer data in this time range.</p>
            )}
          </div>
          <Link href="/vehicles/odometer" className="self-start rounded bg-green-700 px-4 py-2.5 text-white">Log an odometer reading</Link>
        </section>
        <OdometerChart
          history={visibleHistory}
          hasReadings={history.some((vehicle) => vehicle.readings.length > 0)}
          loading={loading}
          error={error}
          retry={retry}
          range={range}
          onRangeChange={setRange}
        />
      </div>
    </main>
  );
}
