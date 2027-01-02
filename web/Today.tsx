import React from "react";
import type { Book, PortfolioSnapshot } from "./portfolio";
import { dailyPlan } from "./todayPlan";
import { india } from "./discoveryMetrics";
import { WatchedLevels } from "./WatchedLevels";
import { SessionWatch } from "./SessionWatch";

export function Today({
  snapshot,
  book,
  open,
}: {
  snapshot?: PortfolioSnapshot;
  book?: Book;
  open: (page: string) => void;
}) {
  const day = india(),
    now = new Date(Date.now() + 19800000);
  const plan = dailyPlan(
    book,
    snapshot,
    day,
    now.getUTCHours() * 60 + now.getUTCMinutes() >= 975,
  );
  return (
    <section className="folio">
      <small>{day} · India</small>
      <h2>{plan.headline}</h2>
      <p>{plan.reason}</p>
      {plan.steps.map((step, i) => (
        <section className="dispatch" key={step.title}>
          <small>{String(i + 1).padStart(2, "0")}</small>
          <div>
            <h3>{step.title}</h3>
            <p>{step.detail}</p>
            <button onClick={() => open(step.page)}>{step.link} ↗</button>
          </div>
        </section>
      ))}
      <SessionWatch book={book} today={day} open={open} />
      <WatchedLevels
        book={book}
        enabled={!!snapshot?.historyEnabled}
        open={open}
      />
      <div className="endnote">
        The plan uses your reported holdings, journal and saved scans. Review
        prices and new evidence in Kite before acting.{" "}
        <button onClick={() => open("Guide")}>How to use Golden Egg ↗</button>
      </div>
    </section>
  );
}
