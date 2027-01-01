import Link from "next/link";

/** Links to the pages before and after this one. Shows nothing when there is only one. */
export function Pager({
  page,
  hasMore,
  hrefFor,
}: {
  page: number;
  hasMore: boolean;
  hrefFor: (page: number) => string;
}) {
  if (page === 1 && !hasMore) return null;

  const linkClass = "font-semibold text-accent hover:underline";
  return (
    <nav aria-label="Pages" className="flex items-center gap-6 text-sm">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className={linkClass}>
          Newer
        </Link>
      )}
      <span className="text-muted">Page {page}</span>
      {hasMore && (
        <Link href={hrefFor(page + 1)} className={linkClass}>
          Older
        </Link>
      )}
    </nav>
  );
}
