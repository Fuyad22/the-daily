/** What stands out about someone's account. Nothing for most people. */
export function PersonMarks({
  person,
}: {
  person: { emailVerified: boolean; banned: boolean | null };
}) {
  const marks = [
    person.banned === true && { label: "Suspended", className: "bg-danger/10 text-danger" },
    !person.emailVerified && {
      label: "Email not confirmed",
      className: "bg-premium-bg text-premium",
    },
  ].filter((mark) => mark !== false);

  return marks.length === 0 ? null : (
    <span className="mt-1.5 flex flex-wrap gap-2">
      {marks.map(({ label, className }) => (
        <span
          key={label}
          className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${className}`}
        >
          {label}
        </span>
      ))}
    </span>
  );
}
