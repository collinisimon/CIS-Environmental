"use client";

import Link from "next/link";
import { Botanical, PageIntro, Leaf } from "@/app/components/nature";
import { useMonthlyMileage } from "@/lib/use-monthly-mileage";

export default function DashboardPage() {
  const { statistic, loading, error, retry } = useMonthlyMileage();

  const hasData = statistic?.average_monthly_miles != null && statistic.as_of != null;

  return (
    <main aria-label="Dashboard" className="p-8">
      <div className="mx-auto max-w-4xl">
        <PageIntro eyebrow="YOUR EVERYDAY, A LITTLE GREENER" title="Good habits grow here." description="A little awareness. A little intention. A lighter footprint, one day at a time." />
        <section className="welcome-banner"><div><span className="eyebrow">ROOTED IN EVERYDAY ACTION</span><h2>A better tomorrow<br />starts with your today.</h2><p>Get to know your driving habits and make space for more sustainable journeys.</p><Link href="/goals" className="primary-link">Explore your goal <span aria-hidden="true">↗</span></Link></div><Botanical /></section>
        <div className="section-heading"><h2>Your journey at a glance</h2><span>Awareness is the first step</span></div>
        <div className="dashboard-grid">
        <section aria-labelledby="monthly-mileage-title" aria-busy={loading} className="mileage-card space-y-3 rounded-lg bg-white p-6 shadow">
          <span className="card-icon" aria-hidden="true">↗</span>
          <p className="eyebrow">MINDFUL MOBILITY</p>
          <h2 id="monthly-mileage-title" className="text-lg font-semibold">Average Monthly Miles Driven</h2>
          <div aria-live="polite">
            {loading ? (
              <p className="text-gray-600">Loading monthly mileage...</p>
            ) : error ? (
              <div className="space-y-2">
                <p role="alert" className="text-red-600">{error}</p>
                <button onClick={retry} className="text-green-700 underline">Try again</button>
              </div>
            ) : hasData ? (
              <>
                <p className="text-3xl font-bold text-green-700">
                  {Math.round(statistic.average_monthly_miles!).toLocaleString("en-US")} <span className="text-lg font-normal">miles/month</span>
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  As of {new Date(`${statistic.as_of}T00:00:00Z`).toLocaleDateString("en-US", {
                    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
                  })}
                </p>
              </>
            ) : (
              <p className="text-gray-600">Not enough odometer data</p>
            )}
          </div>
          <Link href="/vehicles/odometer" className="text-link">Log an odometer reading <span aria-hidden="true">↗</span></Link>
        </section>
        <section className="goal-prompt"><Leaf /><p className="eyebrow">MAKE IT PERSONAL</p><h2>One goal.<br />A world of possibility.</h2><p>Give your good intentions a direction. Choose a monthly driving target that fits your life.</p><Link href="/goals" className="text-link">Visit your goals <span aria-hidden="true">↗</span></Link></section>
        </div>
        <section className="everyday-tip"><span className="tip-symbol" aria-hidden="true">✳</span><div><p className="eyebrow">A THOUGHT FOR THE ROAD</p><h2>The best journey might be a walk.</h2><p>For your next short trip, try taking the scenic route on foot. A moment for yourself, a little kindness for the planet.</p></div></section>
      </div>
    </main>
  );
}
