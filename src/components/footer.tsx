import { CutLink } from "./cut";
import { Emblem } from "./emblem";

const COLUMNS = [
  {
    title: "Compete",
    links: [
      ["/leaderboard", "Leaderboard"],
      ["/matches", "Matches"],
      ["/duels", "Duels"],
      ["/scrims", "Scrims"],
    ],
  },
  {
    title: "Clan",
    links: [
      ["/roster", "Roster"],
      ["/clan", "About us"],
      ["/clan#rating", "How RR works"],
    ],
  },
  {
    title: "Prepare",
    links: [
      ["/loadouts", "Loadouts"],
      ["/intel", "CODM field manual"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-seam pb-28 nav:pb-12">
      <div className="gutter mx-auto grid max-w-[100rem] grid-cols-2 gap-10 pt-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Emblem size={64} className="text-white" />
          <p className="mt-4 max-w-[34ch] text-sm text-ash">
            A fan-made clan site. Not affiliated with or endorsed by Activision. Call of Duty is a
            trademark of Activision Publishing, Inc.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="font-bold text-white">{column.title}</h2>
            <ul className="mt-3 space-y-2">
              {column.links.map(([href, label]) => (
                <li key={href}>
                  <CutLink href={href} className="text-ash transition-colors hover:text-white">
                    {label}
                  </CutLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
