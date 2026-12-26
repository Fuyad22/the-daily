import { cn } from "@/lib/cn";

export function ShowCover({
  url,
  alt = "",
  className,
}: {
  url: string;
  alt?: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- editor-pasted URL, see article-card.tsx
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={cn("aspect-square bg-black/5 object-cover", className)}
    />
  );
}
