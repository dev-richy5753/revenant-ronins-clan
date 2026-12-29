import { getAnnouncements } from "@/lib/queries";
import { timeAgo } from "@/lib/format";

/** Clan notices, shared by the clan page and every member's HQ. */
export async function AnnouncementList({
  limit = 6,
  empty,
}: {
  limit?: number;
  empty?: string;
}) {
  const notices = await getAnnouncements(limit);
  if (notices.length === 0) {
    return <p className="text-ash">{empty ?? "Nothing announced yet."}</p>;
  }
  return (
    <ul className="border-t border-seam">
      {notices.map((notice) => (
        <li
          key={notice.id}
          className={`border-b border-seam py-5 ${notice.pinned ? "bg-coal px-4" : ""}`}
        >
          <p className="font-display text-lg text-white md:text-xl">
            {notice.pinned ? <span aria-hidden="true" className="mr-2 text-sm">◆</span> : null}
            {notice.title}
          </p>
          <p className="mt-1.5 max-w-[62ch] whitespace-pre-line">{notice.body}</p>
          <p className="mt-2 text-xs text-ash">
            {notice.createdBy ?? "The clan"} · {timeAgo(notice.publishedAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}
