import type { DuelStatus, Role } from "./codm";

type Side = { id: number; isSample: boolean };
type DuelLike = {
  status: DuelStatus;
  reportedById: number | null;
  challenger: Side;
  opponent: Side;
};
type Actor = { id: number; role: Role } | null;

/**
 * Who can do what to a duel. Used by the API to enforce it and by the page to
 * decide which buttons to show, so the two can't drift apart.
 *
 * Officers who aren't in the duel can referee it. Sample fighters can't sign
 * in, so an officer can answer for them.
 */
export function duelPowers(duel: DuelLike, user: Actor) {
  const none = {
    accept: false,
    report: false,
    confirm: false,
    edit: false,
    remove: false,
    referee: false,
  };
  if (!user) return none;

  const staff = user.role === "leader" || user.role === "officer";
  const inDuel = user.id === duel.challenger.id || user.id === duel.opponent.id;
  const referee = staff && !inDuel;
  const actsFor = (side: Side) =>
    user.id === side.id || referee || (staff && side.isSample);

  // The score has to be confirmed by the side that didn't report it.
  const confirmer =
    duel.reportedById === duel.challenger.id ? duel.opponent : duel.challenger;

  return {
    accept: duel.status === "PENDING" && actsFor(duel.opponent),
    report: duel.status === "ACCEPTED" && (inDuel || referee),
    confirm: duel.status === "REPORTED" && actsFor(confirmer),
    edit: duel.status === "PENDING" && user.id === duel.challenger.id,
    remove:
      referee ||
      (user.id === duel.challenger.id &&
        (duel.status === "PENDING" || duel.status === "DECLINED")),
    referee,
  };
}
