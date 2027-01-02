import React from "react";

export function Guide({ open }: { open: (page: string) => void }) {
  return (
    <section className="folio">
      <small>Owner’s guide</small>
      <h2>From the edition to a decision</h2>
      <p>
        Start with a question. Which names merit more work today? Where is the
        evidence weak? What would change your mind?
      </p>
      <div className="dispatch">
        <small>Before the session</small>
        <h3>Check the market and your exposure</h3>
        <p>
          Read the quote and source dates. In Portfolio, check review flags,
          existing exposure and concentration. In Newsroom, open the original
          release and check which company it applies to and when it became
          public.
        </p>
        <button onClick={() => open("Markets")}>Open Markets</button>
      </div>
      <div className="dispatch">
        <small>After the close</small>
        <h3>Scan and check coverage</h3>
        <p>
          Open Discovery after 4:15 pm IST. Compare usable quotes with requested
          names. If coverage is low, leave the breadth conclusion open. Identify
          leading sectors and compare the quote date with the daily candle date.
          Save the completed edition, including days with no candidates.
        </p>
        <button onClick={() => open("Discovery")}>Open Discovery</button>
      </div>
      <div className="dispatch">
        <small>Company review</small>
        <h3>Read a shortlist item</h3>
        <p>
          Relative strength describes performance against the benchmark. Check
          whether the stock advanced or simply declined less. A volume shock
          tells you participation changed. Inspect the candle, liquidity,
          filings, corporate actions and possible block deals. In a saved
          edition, open Company filings to record the dated document and what it
          establishes. Write down one reason the setup could fail.
        </p>
        <button onClick={() => open("Research")}>Open Research</button>
      </div>
      <div className="dispatch">
        <small>Decision</small>
        <h3>Record your judgment</h3>
        <p>
          Expand the saved edition in Discovery. Choose Investigate, Watch or
          Pass. Record the source, what would justify reconsidering, what would
          invalidate the thesis, and when you’ll review it. Use Research →
          Independent risk check for a sizing scenario and Portfolio for
          aggregate exposure and switching costs. Reassess from current evidence
          before changing an existing position.
        </p>
        <button onClick={() => open("Portfolio")}>Open Portfolio</button>
      </div>
      <div className="dispatch">
        <small>Follow-up</small>
        <h3>Review the outcome and the reasoning</h3>
        <p>
          After five completed sessions, check and save outcomes on the original
          edition. Compare the result with your original decision, without
          editing it. In Notebook, log time saved, data issues and what you
          would have missed. A single good result is insufficient evidence to
          adopt a methodology.
        </p>
        <button onClick={() => open("Notebook")}>Open Notebook</button>
      </div>
    </section>
  );
}
