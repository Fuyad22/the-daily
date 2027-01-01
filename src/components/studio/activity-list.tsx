import Link from "next/link";
import type { ActivityEntry } from "@/lib/activity";
import { ACTIVITY, type ActivityAction } from "@/lib/activity/labels";
import { formatArticleDate, formatTime } from "@/lib/format";

// The targets of other entries are articles, categories and so on.
const IS_ABOUT_A_PERSON = /^(user|comment)\./;

/** The activity log in words, under a heading for each day. */
export function ActivityList({ entries }: { entries: ActivityEntry[] }) {
  const days = new Map<string, ActivityEntry[]>();
  for (const entry of entries) {
    const day = formatArticleDate(entry.createdAt);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }

  return (
    <div className="flex flex-col gap-7">
      {[...days].map(([day, dayEntries]) => (
        <section key={day}>
          <h3 className="border-b border-line pb-2 text-[13.5px] font-semibold text-muted">{day}</h3>
          <ul>
            {dayEntries.map((entry) => (
              <li
                key={entry.id}
                className="flex gap-4 border-b border-line py-3 text-[15px] leading-relaxed text-ink"
              >
                <time
                  dateTime={entry.createdAt.toISOString()}
                  className="w-[4.75rem] shrink-0 tabular-nums text-muted"
                >
                  {formatTime(entry.createdAt)}
                </time>
                <p className="min-w-0 break-words">
                  <Sentence entry={entry} />
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Sentence({ entry }: { entry: ActivityEntry }) {
  const text = ACTIVITY[entry.action as ActivityAction]?.text ?? entry.action;

  return (
    <>
      {entry.actorName && (
        <>
          <PersonName id={entry.actorId} name={entry.actorName} isLink />{" "}
        </>
      )}
      {text.split(/(\{\w+\})/).map((part, index) => {
        if (part === "{target}") {
          return (
            <PersonName
              key={index}
              id={entry.targetId}
              name={entry.targetName ?? "someone"}
              isLink={IS_ABOUT_A_PERSON.test(entry.action)}
            />
          );
        }
        return part.startsWith("{") ? (entry.detail?.[part.slice(1, -1)] ?? "?") : part;
      })}
    </>
  );
}

function PersonName({ id, name, isLink }: { id: string | null; name: string; isLink: boolean }) {
  return isLink && id ? (
    <Link href={`/studio/users/${id}`} className="font-semibold hover:text-accent">
      {name}
    </Link>
  ) : (
    <strong className="font-semibold">{name}</strong>
  );
}
