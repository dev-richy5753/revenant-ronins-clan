"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { messageOf, send } from "@/lib/client";
import { CutLink } from "./cut";
import { DeleteButton, FormError, Stepper } from "./form";
import { Icon } from "./icon";
import { useToast } from "./toast";

type Powers = {
  accept: boolean;
  report: boolean;
  confirm: boolean;
  edit: boolean;
  remove: boolean;
  referee: boolean;
};

export function DuelActions({
  id,
  can,
  pending,
  challenger,
  opponent,
}: {
  id: number;
  can: Powers;
  pending: boolean;
  challenger: string;
  opponent: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const sheet = useRef<HTMLDialogElement>(null);
  const title = useId();
  const router = useRouter();
  const toast = useToast();

  const act = async (body: { action: string; [key: string]: unknown }, done: string) => {
    setBusy(true);
    setError(null);
    try {
      await send(`/api/duels/${id}`, "POST", body);
      sheet.current?.close();
      toast(done);
      router.refresh();
    } catch (e) {
      if (sheet.current?.open) setError(messageOf(e));
      else toast(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  if (!Object.entries(can).some(([key, allowed]) => allowed && key !== "referee")) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {can.accept ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ action: "accept" }, "Accepted. Settle it in game, then report the score.")}
            className="btn btn-lit btn-sm"
          >
            Accept
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ action: "decline" }, "Declined.")}
            className="btn btn-sm"
          >
            Decline
          </button>
        </>
      ) : null}
      {can.report ? (
        <>
          <button
            type="button"
            onClick={() => sheet.current?.showModal()}
            className="btn btn-lit btn-sm"
          >
            Report the score
          </button>
          <dialog ref={sheet} aria-labelledby={title} className="sheet text-left">
            <h2 id={title} className="font-display text-2xl text-white">
              How did it end?
            </h2>
            <p className="mt-2 text-ash">
              {can.referee
                ? "You're refereeing, so this settles it."
                : "The other side has to confirm before any RR moves."}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <Stepper
                label={challenger}
                max={200}
                value={scores[0]}
                onChange={(n) => setScores([n, scores[1]])}
              />
              <Stepper
                label={opponent}
                max={200}
                value={scores[1]}
                onChange={(n) => setScores([scores[0], n])}
              />
            </div>
            <div className="mt-5 space-y-4">
              <FormError>{error}</FormError>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    act(
                      {
                        action: "report",
                        challengerScore: scores[0],
                        opponentScore: scores[1],
                      },
                      can.referee ? "Settled." : "Reported. Waiting on the other side.",
                    )
                  }
                  className="btn btn-lit"
                >
                  {can.referee ? "Settle duel" : "Report score"}
                </button>
                <button type="button" onClick={() => sheet.current?.close()} className="btn">
                  Not yet
                </button>
              </div>
            </div>
          </dialog>
        </>
      ) : null}
      {can.confirm ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ action: "confirm" }, "Settled. The RR has changed hands.")}
            className="btn btn-lit btn-sm"
          >
            Confirm score
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ action: "dispute" }, "Disputed. Report it again when you agree.")}
            className="btn btn-sm"
          >
            Dispute
          </button>
        </>
      ) : null}
      {can.edit ? (
        <CutLink href={`/duels/${id}/edit`} className="btn btn-sm">
          <Icon name="edit" size={16} />
          Edit terms
        </CutLink>
      ) : null}
      {can.remove ? (
        <DeleteButton
          url={`/api/duels/${id}`}
          noun="duel"
          verb={pending && !can.referee ? "Withdraw" : "Delete"}
          consequence={
            pending
              ? "The challenge disappears for both of you."
              : "It comes off both records, along with any RR it moved."
          }
          target={`duel-${id}`}
        />
      ) : null}
    </div>
  );
}
