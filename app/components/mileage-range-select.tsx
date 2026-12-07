import type { MileageRange } from "@/lib/odometer-history";

export function MileageRangeSelect({ range, onChange, section }: {
  range: MileageRange;
  onChange: (range: MileageRange) => void;
  section: string;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      Time range<span className="sr-only"> for {section}</span>
      <select value={range} onChange={(event) => onChange(event.target.value as MileageRange)} className="rounded border bg-white px-3 py-2">
        <option value="1">Past year</option>
        <option value="5">Past five years</option>
        <option value="all">All time</option>
      </select>
    </label>
  );
}
