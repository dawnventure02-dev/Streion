import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

/** A plain GET form: the search is in the address, so it can be reloaded. */
export function SearchBox({ label, value }: { label: string; value: string }) {
  return (
    <form className="mb-6 flex max-w-[560px] items-end gap-3">
      <Field label={label} name="q" type="search" icon="search" defaultValue={value} className="flex-1" />
      <Button type="submit" className="h-[52px]">
        Search
      </Button>
    </form>
  );
}
