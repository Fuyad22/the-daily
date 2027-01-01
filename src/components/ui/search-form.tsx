import { Button } from "./button";
import { Input } from "./input";

/** Reloads the page with ?q=. `keep` holds the other values of the address. */
export function SearchForm({
  action,
  label,
  query,
  keep = {},
}: {
  action: string;
  label: string;
  query: string;
  keep?: Record<string, string>;
}) {
  return (
    <form action={action} role="search" className="flex w-full gap-2 sm:w-auto">
      {Object.entries(keep).map(
        ([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />
      )}
      <Input
        type="search"
        name="q"
        defaultValue={query}
        placeholder={label}
        aria-label={label}
        className="sm:w-64!"
      />
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  );
}
