import type { Slot, WeaponClass } from "@/lib/codm";

/**
 * Line drawings of each weapon class, split by Gunsmith slot. A part lights up
 * when the build has something in that slot. The rest of the gun stays unlit.
 */
type Drawing = { body: string } & Record<Slot, string>;

const DRAWINGS: Record<WeaponClass, Drawing> = {
  AR: {
    body: "M58 34H128V50H112L109 54H92L89 50H58ZM74 50C74 59 88 59 88 50M128 36H176V48H128ZM136 42H168",
    Stock: "M58 36 40 38 16 34V62H26L42 50 58 48Z",
    "Rear Grip": "M66 50 58 76H69L78 50Z",
    Ammunition: "M93 54 100 84 115 80 109 54Z",
    Barrel: "M176 39H214V45H176Z",
    Muzzle: "M214 36H236V48H214ZM221 36V48M228 36V48",
    Optic: "M84 34V28H112V34M88 28V16H108V28M92 22H104",
    Laser: "M142 36V30H160V36ZM164 33H256",
    Underbarrel: "M148 48 146 70H155L159 48Z",
    Perk: "M100 42 104 38 108 42 104 46Z",
  },
  SMG: {
    body: "M66 34H140V50H66ZM82 50C82 59 96 59 96 50M140 37H164V48H140Z",
    Stock: "M66 38H34V32H28V60H34V44H66",
    "Rear Grip": "M74 50 67 74H78L86 50Z",
    Ammunition: "M104 50 107 84H119L117 50Z",
    Barrel: "M164 40H186V45H164Z",
    Muzzle: "M186 36H214V49H186ZM195 36V49M204 36V49",
    Optic: "M94 34V28H120V34M98 28V17H116V28",
    Laser: "M146 37V31H160V37ZM164 34H256",
    Underbarrel: "M148 48 147 68H155L158 48Z",
    Perk: "M106 42 110 38 114 42 110 46Z",
  },
  SNIPER: {
    body: "M66 38H132V50H66ZM112 44 122 55M84 50C84 58 96 58 96 50M132 40H176V50H132Z",
    Stock: "M66 40 44 42 14 36V64H26L44 52 66 50ZM26 38V30H48V41",
    "Rear Grip": "M74 50 68 70H78L85 50Z",
    Ammunition: "M100 50V64H116V50Z",
    Barrel: "M176 42H232V47H176Z",
    Muzzle: "M232 38H252V51H232ZM239 38V51M245 38V51",
    Optic: "M82 30V38M116 30V38M68 22 80 18H118L130 14V34L118 30H80L68 27Z",
    Laser: "M150 40V34H166V40ZM170 37H258",
    Underbarrel: "M160 50 149 78M164 50 175 78",
    Perk: "M96 44 100 40 104 44 100 48Z",
  },
  LMG: {
    body: "M56 32H134V52H56ZM66 32 70 27H118L122 32M74 52C74 61 88 61 88 52M134 36H180V50H134ZM142 43H172",
    Stock: "M56 36 18 34V60H30L56 50Z",
    "Rear Grip": "M64 52 57 76H68L76 52Z",
    Ammunition: "M92 52H124V83H92ZM100 61H116",
    Barrel: "M180 40H220V46H180Z",
    Muzzle: "M220 36H240V50H220ZM227 36V50M233 36V50",
    Optic: "M84 27V14H106V27M88 20H102",
    Laser: "M146 36V30H162V36ZM166 33H256",
    Underbarrel: "M170 50 160 82M175 50 185 82",
    Perk: "M104 42 108 38 112 42 108 46Z",
  },
  SHOTGUN: {
    body: "M64 36H126V50H64ZM82 50C82 59 94 59 94 50",
    Stock: "M64 38 46 42 16 44V66H28L50 56 64 50Z",
    "Rear Grip": "M70 50 62 71H73L82 50Z",
    Ammunition: "M126 46H206V52H126Z",
    Barrel: "M126 37H214V43H126Z",
    Muzzle: "M214 33H232V47H214ZM220 33V47M226 33V47",
    Optic: "M84 36V30H106V36M88 30V20H102V30",
    Laser: "M182 52V58H196V52ZM200 55H256",
    Underbarrel: "M142 43H172V58H142ZM149 43V58M157 43V58M165 43V58",
    Perk: "M106 43 110 39 114 43 110 47Z",
  },
  MARKSMAN: {
    body: "M60 34H130V49H60ZM78 49C78 58 92 58 92 49M130 36H184V47H130ZM138 41.5H176",
    Stock: "M60 36 42 38 14 33V60H26L44 50 60 48Z",
    "Rear Grip": "M68 49 61 73H72L80 49Z",
    Ammunition: "M98 49 100 72H116L115 49Z",
    Barrel: "M184 39H224V44H184Z",
    Muzzle: "M224 35H246V48H224ZM231 35V48M238 35V48",
    Optic: "M78 27V34M108 27V34M66 20 76 16H110L122 12V31L110 27H76L66 25Z",
    Laser: "M150 36V30H166V36ZM170 33H258",
    Underbarrel: "M160 47 158 68H167L171 47Z",
    Perk: "M100 41 104 37 108 41 104 45Z",
  },
  PISTOL: {
    body: "M84 30H170V44H84ZM90 44H160V50H92ZM118 50C118 63 137 63 137 50",
    Stock: "M84 35H56V30H50V58H56V41H84",
    "Rear Grip": "M92 50 82 78H100L111 50Z",
    Ammunition: "M81 80 79 89H98L100 80Z",
    Barrel: "M170 34H184V40H170Z",
    Muzzle: "M184 30H208V44H184ZM192 30V44M200 30V44",
    Optic: "M98 30V19H118V30",
    Laser: "M142 50V57H158V50ZM162 53.5H256",
    Underbarrel: "M160 44V50H168V44Z",
    Perk: "M126 37 130 33 134 37 130 41Z",
  },
};

export function Gun({
  weaponClass,
  lit,
  className,
}: {
  weaponClass: WeaponClass;
  lit: readonly Slot[];
  className?: string;
}) {
  const { body, ...parts } = DRAWINGS[weaponClass];
  return (
    <svg
      viewBox="8 6 254 90"
      className={className}
      fill="none"
      strokeLinejoin="miter"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <path d={body} stroke="#8c8c8c" strokeWidth="1.5" />
      {(Object.keys(parts) as Slot[]).map((slot) => {
        const on = lit.includes(slot);
        // A laser with nothing in the slot would just be a stray line.
        if (!on && slot === "Laser") return null;
        return (
          <path
            key={slot}
            d={parts[slot]}
            stroke={on ? "#fff" : "#4d4d4d"}
            strokeWidth={on ? 2.1 : 1.3}
            style={{
              transition: "stroke .35s, stroke-width .35s, filter .35s",
              filter: on
                ? "drop-shadow(0 0 2px rgb(255 255 255 / .9)) drop-shadow(0 0 7px rgb(255 255 255 / .55))"
                : undefined,
            }}
          />
        );
      })}
    </svg>
  );
}
