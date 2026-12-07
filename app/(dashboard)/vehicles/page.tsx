"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageIntro } from "@/app/components/page-intro";
import { getVehicleTitle } from "@/lib/owned-vehicles";
import { supabase } from "@/lib/supabase";

type Vehicle = {
  vehicle_id: number;
  make: string;
  model: string;
  year: number;
  purchase_date: string;
  nickname: string | null;
  miles_per_gallon: number | null;
  vehicle_odometer_readings: { odometer: number }[];
};

const vehicleColumns = "vehicle_id, make, model, year, purchase_date, nickname, miles_per_gallon";

export default function VehiclesPage() {
  const router = useRouter();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [addSuccess, setAddSuccess] = useState("");
  const [deletingVehicleId, setDeletingVehicleId] = useState<number | null>(null);
  const [deleteMessage, setDeleteMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [editError, setEditError] = useState("");
  const [editMessage, setEditMessage] = useState("");

  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [vin, setVin] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [nickname, setNickname] = useState("");
  const [milesPerGallon, setMilesPerGallon] = useState("");

  async function loadVehicles() {
    const { data, error } = await supabase
      .from("vehicles")
      .select(`${vehicleColumns}, vehicle_odometer_readings(odometer)`)
      .not("vehicle_odometer_readings.reading_date", "is", null)
      .not("vehicle_odometer_readings.odometer", "is", null)
      .order("reading_date", { referencedTable: "vehicle_odometer_readings", ascending: false })
      .order("reading_id", { referencedTable: "vehicle_odometer_readings", ascending: false })
      .limit(1, { referencedTable: "vehicle_odometer_readings" })
      .order("vehicle_id", { ascending: false });

    if (error) setLoadError(error.message);
    else setVehicles(data ?? []);
  }

  useEffect(() => {
    async function initialize() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      await loadVehicles();
      setLoading(false);
    }

    void initialize();
  }, [router]);

  async function addVehicle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const mpg = Number(milesPerGallon);
    if (!milesPerGallon.trim() || !Number.isFinite(mpg) || mpg < 0 || mpg > 100) {
      setMessage("Enter miles per gallon between 0 and 100.");
      return;
    }

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      router.push("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("user_id")
      .eq("auth_user_id", user.id)
      .single();

    if (profileError || !profile) {
      setMessage("Could not find your user profile.");
      return;
    }

    const { data: vehicle, error } = await supabase.from("vehicles").insert({
      user_id: profile.user_id,
      make: make.trim(),
      model: model.trim(),
      year: Number(year),
      vin: vin.trim().toUpperCase(),
      purchase_date: purchaseDate,
      nickname: nickname.trim() || null,
      miles_per_gallon: mpg,
    }).select(vehicleColumns).single();

    if (error) {
      setMessage(error.message);
      return;
    }

    setShowAddForm(false);
    setAddSuccess("Vehicle added successfully!");
    setMake("");
    setModel("");
    setYear("");
    setVin("");
    setPurchaseDate("");
    setNickname("");
    setMilesPerGallon("");

    setVehicles((current) => [{ ...vehicle, vehicle_odometer_readings: [] }, ...current]);
  }

  async function saveVehicleDetails(e: React.FormEvent<HTMLFormElement>, vehicleId: number) {
    e.preventDefault();
    if (savingDetails) return;

    setEditError("");
    const fields = new FormData(e.currentTarget);
    const nickname = String(fields.get("nickname") ?? "").trim() || null;
    const mpgInput = String(fields.get("mpg") ?? "").trim();
    const mpg = mpgInput === "" ? null : Number(mpgInput);
    if (mpg !== null && (!Number.isFinite(mpg) || mpg < 0 || mpg > 100)) {
      setEditError("Enter miles per gallon between 0 and 100.");
      return;
    }

    setSavingDetails(true);
    try {
      const { data: updated, error } = await supabase.rpc("update_owned_vehicle_details", {
        target_vehicle_id: vehicleId,
        new_nickname: nickname,
        new_miles_per_gallon: mpg,
      });

      if (error || !updated) {
        setEditError(error?.message ?? "This vehicle could not be found in your account.");
        return;
      }

      setVehicles((current) => current.map((vehicle) =>
        vehicle.vehicle_id === vehicleId ? { ...vehicle, nickname, miles_per_gallon: mpg } : vehicle,
      ));
      setEditingVehicleId(null);
      setEditMessage("Vehicle details saved.");
    } finally {
      setSavingDetails(false);
    }
  }

  async function deleteVehicle(vehicle: Vehicle) {
    if (deletingVehicleId !== null) return;

    const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
    if (!window.confirm(`Delete your ${name}? This permanently removes the vehicle and its odometer readings.`)) return;

    setDeletingVehicleId(vehicle.vehicle_id);
    setDeleteMessage("");
    setDeleteError("");

    try {
      const { data: deleted, error } = await supabase.rpc("delete_owned_vehicle", {
        target_vehicle_id: vehicle.vehicle_id,
      });

      if (error) throw error;
      setVehicles((current) => current.filter((item) => item.vehicle_id !== vehicle.vehicle_id));
      if (!deleted) {
        setDeleteError("This vehicle could not be found in your account.");
        return;
      }

      setDeleteMessage(`${name} was deleted.`);
    } catch {
      setDeleteError("Unable to delete this vehicle. Please try again.");
    } finally {
      setDeletingVehicleId(null);
    }
  }

  if (loading) {
    return <main className="p-10">Loading...</main>;
  }

  return (
    <main className="bg-gray-50 p-8 text-gray-900">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <PageIntro title="Vehicles" description="Manage your vehicles and record mileage." />
          <button
            type="button"
            aria-expanded={showAddForm}
            aria-controls="add-vehicle-form"
            className="rounded bg-green-700 px-4 py-2 text-sm text-white hover:bg-green-800"
            onClick={() => {
              setMessage("");
              setAddSuccess("");
              setShowAddForm(!showAddForm);
            }}
          >
            {showAddForm ? "Close Add Vehicle Form" : "Add a Vehicle"}
          </button>
        </div>

        <section id="add-vehicle-form" hidden={!showAddForm} className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-semibold">Add a Vehicle</h2>

          <form onSubmit={addVehicle} className="grid gap-4 sm:grid-cols-2">
            <input className="rounded border p-3" aria-label="Make (Toyota)" placeholder="Make (Toyota)" value={make}
              onChange={(e) => setMake(e.target.value)} required />
            <input className="rounded border p-3" aria-label="Model (Camry)" placeholder="Model (Camry)" value={model}
              onChange={(e) => setModel(e.target.value)} required />
            <input className="rounded border p-3" aria-label="Year" placeholder="Year" type="number" min="1886"
              max={new Date().getFullYear() + 1} value={year}
              onChange={(e) => setYear(e.target.value)} required />
            <input className="rounded border p-3" aria-label="VIN" placeholder="VIN" value={vin}
              onChange={(e) => setVin(e.target.value)} required />
            <div>
              <label htmlFor="vehicle-nickname" className="mb-1 block text-sm">Vehicle Nickname (optional)</label>
              <input id="vehicle-nickname" className="w-full rounded border p-3" value={nickname}
                onChange={(e) => setNickname(e.target.value)} />
            </div>
            <div>
              <label htmlFor="miles-per-gallon" className="mb-1 block text-sm">Miles per Gallon (0–100)</label>
              <input id="miles-per-gallon" className="w-full rounded border p-3" type="number"
                min="0" max="100" step="any" value={milesPerGallon}
                onChange={(e) => setMilesPerGallon(e.target.value)} required />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="purchase-date" className="mb-1 block text-sm">Purchase Date</label>
              <input id="purchase-date" className="w-full rounded border p-3" type="date"
                value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required />
            </div>
            <button type="submit" className="rounded bg-green-700 p-3 text-white sm:col-span-2">
              Add Vehicle
            </button>
          </form>

          {message && <p role="alert" className="mt-4 text-sm text-red-700">{message}</p>}
        </section>
        {addSuccess && <p role="status" className="text-sm text-green-700">{addSuccess}</p>}

        <section className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-semibold">My Vehicles</h2>

          {loadError ? (
            <p role="alert" className="text-sm text-red-700">{loadError}</p>
          ) : vehicles.length === 0 ? (
            <p>You haven&apos;t added any vehicles yet.</p>
          ) : (
            <div className="space-y-3">
              {vehicles.map((vehicle) => {
                const title = getVehicleTitle(vehicle);
                const odometer = vehicle.vehicle_odometer_readings[0]?.odometer;
                return (
                  <div key={vehicle.vehicle_id} className="vehicle-row flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                    <div className="min-w-0">
                      <h3 className="mb-1 break-words text-base font-semibold">
                        {title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Odometer: {odometer == null ? "No readings yet" : `${odometer.toLocaleString("en-US")} miles`}
                      </p>
                      <p className="text-sm text-gray-600">
                        MPG: {vehicle.miles_per_gallon ?? "Unknown"}
                      </p>
                      <p className="text-sm text-gray-600">
                        Purchased: {vehicle.purchase_date || "Unknown"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={{ pathname: "/vehicles/odometer", query: { vehicleId: vehicle.vehicle_id } }}
                        aria-label={`Add Odometer Reading for ${title}`}
                        className="inline-block rounded bg-green-700 px-4 py-2 text-sm text-white hover:bg-green-800"
                      >
                        Add Odometer Reading
                      </Link>
                      <button
                        type="button"
                        disabled={savingDetails || deletingVehicleId !== null || editingVehicleId === vehicle.vehicle_id}
                        aria-label={`Edit ${title}`}
                        className="rounded border px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
                        onClick={() => {
                          setEditError("");
                          setEditMessage("");
                          setEditingVehicleId(vehicle.vehicle_id);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteVehicle(vehicle)}
                        disabled={deletingVehicleId !== null || editingVehicleId === vehicle.vehicle_id}
                        aria-label={deletingVehicleId === vehicle.vehicle_id ? undefined : `Delete Vehicle ${title}`}
                        className="rounded border border-red-200 px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingVehicleId === vehicle.vehicle_id ? "Deleting…" : "Delete Vehicle"}
                      </button>
                    </div>
                    {editingVehicleId === vehicle.vehicle_id && (
                      <form className="w-full border-t pt-4" onSubmit={(e) => void saveVehicleDetails(e, vehicle.vehicle_id)}>
                        <fieldset disabled={savingDetails} className="grid gap-3 sm:grid-cols-2">
                          <label className="text-sm">
                            Vehicle Nickname (optional)
                            <input name="nickname" defaultValue={vehicle.nickname ?? ""} className="mt-1 w-full rounded border p-3" />
                          </label>
                          <label className="text-sm">
                            Miles per Gallon (0–100, blank if unknown)
                            <input name="mpg" type="number" min="0" max="100" step="any"
                              defaultValue={vehicle.miles_per_gallon ?? ""} className="mt-1 w-full rounded border p-3" />
                          </label>
                          <div className="flex gap-2 sm:col-span-2">
                            <button type="submit" className="rounded bg-green-700 px-4 py-2 text-sm text-white">
                              {savingDetails ? "Saving…" : "Save Changes"}
                            </button>
                            <button type="button" className="rounded border px-4 py-2 text-sm"
                              onClick={() => setEditingVehicleId(null)}>
                              Cancel
                            </button>
                          </div>
                        </fieldset>
                        {editError && <p role="alert" className="mt-3 text-sm text-red-700">{editError}</p>}
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {deleteError && <p role="alert" className="mt-4 text-sm text-red-700">{deleteError}</p>}
          {deleteMessage && <p role="status" className="mt-4 text-sm text-green-700">{deleteMessage}</p>}
          {editMessage && <p role="status" className="mt-4 text-sm text-green-700">{editMessage}</p>}
        </section>
      </div>
    </main>
  );
}
