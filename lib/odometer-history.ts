import { getOwnedVehicles } from "@/lib/owned-vehicles";
import { supabase } from "@/lib/supabase";

type ReadingRow = {
  vehicle_id: number;
  reading_id: number;
  reading_date: string;
  odometer: number;
};

export type OdometerReading = {
  id: number;
  date: number;
  mileage: number;
};

export async function getOdometerHistory() {
  const vehicles = await getOwnedVehicles();
  if (!vehicles) throw new Error("Sign in to see your odometer history.");
  const series = vehicles.map((vehicle) => ({
    id: vehicle.vehicle_id,
    label: `${vehicle.year} ${vehicle.model}`,
    readings: [] as OdometerReading[],
  }));

  const byVehicle = new Map(series.map((vehicle) => [vehicle.id, vehicle]));
  const batchSize = 500;

  for (let batchStart = 0; batchStart < vehicles.length; batchStart += batchSize) {
    const ids = vehicles.slice(batchStart, batchStart + batchSize).map((vehicle) => vehicle.vehicle_id);
    let lastId: number | undefined;
    while (true) {
      let query = supabase
        .from("vehicle_odometer_readings")
        .select("vehicle_id, reading_id, reading_date, odometer")
        .in("vehicle_id", ids)
        .not("reading_date", "is", null)
        .not("odometer", "is", null)
        .order("reading_id")
        .limit(batchSize);
      if (lastId !== undefined) query = query.gt("reading_id", lastId);
      const { data, error } = await query.returns<ReadingRow[]>();
      if (error) throw error;
      if (!data?.length) break;

      for (const row of data) {
        const date = Date.parse(`${row.reading_date.slice(0, 10)}T00:00:00Z`);
        const mileage = Number(row.odometer);
        if (Number.isFinite(date) && Number.isFinite(mileage) && mileage >= 0) {
          byVehicle.get(row.vehicle_id)?.readings.push({ id: row.reading_id, date, mileage });
        }
      }
      if (data.length < batchSize) break;
      lastId = data[data.length - 1].reading_id;
    }
  }

  for (const vehicle of series) {
    vehicle.readings.sort((first, second) => first.date - second.date || first.id - second.id);
  }
  return series;
}

export type OdometerHistory = Awaited<ReturnType<typeof getOdometerHistory>>;
