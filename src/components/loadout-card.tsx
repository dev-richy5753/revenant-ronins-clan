import { weaponClassLabel } from "@/lib/codm";
import type { LoadoutEntry } from "@/lib/queries";
import { Crest } from "./crest";
import { CutLink } from "./cut";
import { Gun } from "./gun";
import { SaluteButton } from "./salute-button";

export function LoadoutCard({
  loadout,
  signedIn,
}: {
  loadout: LoadoutEntry;
  signedIn: boolean;
}) {
  return (
    <li className="group relative flex flex-col border border-seam bg-black transition-[border-color,box-shadow] duration-300 hover:border-white hover:shadow-[0_0_34px_rgb(255_255_255/.2)]">
      <div className="flex items-start justify-between gap-4 p-5 pb-0">
        <div className="min-w-0">
          <h3 className="font-display text-xl leading-tight text-white">
            <CutLink href={`/loadouts/${loadout.id}`} className="before:absolute before:inset-0">
              {loadout.name}
            </CutLink>
          </h3>
          <p className="mt-1 text-ash">
            {loadout.weapon}, {weaponClassLabel(loadout.weaponClass).toLowerCase()} for{" "}
            {loadout.mode}
          </p>
        </div>
        <SaluteButton
          loadoutId={loadout.id}
          salutes={loadout.salutes}
          saluted={loadout.saluted}
          signedIn={signedIn}
        />
      </div>
      <Gun
        weaponClass={loadout.weaponClass}
        lit={loadout.attachments.map((a) => a.slot)}
        className="my-5 w-full px-4 transition-transform duration-700 ease-strike group-hover:scale-[1.04]"
      />
      <ul className="mt-auto border-t border-seam px-5 py-4 text-sm">
        {loadout.attachments.map((a) => (
          <li key={a.slot} className="flex justify-between gap-4 py-0.5">
            <span className="text-ash">{a.slot}</span>
            <span className="truncate text-right font-semibold text-white">{a.name}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2.5 border-t border-seam px-5 py-3 text-sm">
        <Crest crest={loadout.owner.crest} size={24} className="text-white" />
        <span className="font-semibold text-white">{loadout.owner.name}</span>
      </div>
    </li>
  );
}
