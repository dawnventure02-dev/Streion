import { Icon } from "@/components/ui/Icon";

export function PillSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: readonly { value: string; label: string }[] }) {
  return (
    <span className="relative inline-flex">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-[38px] cursor-pointer appearance-none rounded-full border border-line bg-white pr-10 pl-4 text-[14px] font-medium">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chev-down" size={16} strokeWidth={2} className="pointer-events-none absolute top-[11px] right-4" />
    </span>
  );
}
