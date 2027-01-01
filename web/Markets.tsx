import React, { useState } from "react";
import { calendar } from "./calendar";
import {
  change,
  readPrices,
  response,
  rupee,
  selectFeed,
  study,
  type Series,
  type Feed,
} from "./market";
import { report, type PortfolioSnapshot } from "./portfolio";
import archive from "./observations.json";
const ecb = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml",
  oil =
    "https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WCESTUS1&f=W",
  gov =
    "https://www.mospi.gov.in/uploads/documents/releaseCalender/1774849665042-ADVANCE_RELEASE_CALENDAR_2026_27_FINAL.pdf",
  fed = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
  copper =
    "https://www.whitehouse.gov/presidential-actions/2026/12/further-strengthening-actions-taken-to-adjust-imports-of-copper-into-the-united-states/",
  cupid =
    "https://www.business-standard.com/markets/news/f-o-debut-buyback-limbo-drag-cupid-patanjali-foods-shares-down-23-126123000995_1.html";
const events = [
  [
    "2026-12-30",
    "Cupid enters derivatives trading",
    "Business Standard",
    cupid,
    "Shares fell about 23% that day. Timing alone cannot establish cause.",
  ],
  [
    "2027-01-01",
    "US copper duty begins",
    "White House",
    copper,
    "15% on covered refined copper imports. Check regional premiums before drawing conclusions for India.",
  ],
  [
    "2027-01-07",
    "India’s first GDP estimate",
    "MoSPI",
    gov,
    "Compare investment and consumption growth for FY 2026–27.",
  ],
  [
    "2027-01-12",
    "India’s consumer prices",
    "MoSPI",
    gov,
    "Separate food inflation from broader price pressure.",
  ],
  [
    "2027-01-15",
    "December labour survey",
    "MoSPI",
    gov,
    "Check participation alongside unemployment.",
  ],
  [
    "2027-01-27",
    "US interest rates",
    "Federal Reserve",
    fed,
    "26–27 January, US dates. Watch the dollar and Indian financing costs.",
  ],
  [
    "2027-02-05",
    "RBI policy meeting closes",
    "Reserve Bank of India",
    "https://www.rbi.org.in/Scripts/FS_PressRelease.aspx?prid=62422",
    "3–5 February. Compare guidance with bank funding costs.",
  ],
  [
    "2027-02-26",
    "India’s quarterly GDP",
    "MoSPI",
    gov,
    "Look for revisions to previous estimates alongside the headline.",
  ],
  [
    "2027-03-17",
    "US interest rates",
    "Federal Reserve",
    fed,
    "16–17 March, US dates. Recheck before the meeting.",
  ],
];
const chapters = [
  "Calendar",
  "Anomalies",
  "Exposure",
  "Expectations",
  "Vulnerability",
  "Hypotheses",
];
const pct = (x: number) => (x > 0 ? "+" : "") + x.toFixed(2) + "%";
const date = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const current = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
function source(url: string, name: string) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {name} ↗
    </a>
  );
}
function Row({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="dispatch">
      <small>{label}</small>
      <div>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}
function Chart({ series, title }: { series: Series; title: string }) {
  const x = study(series),
    values = series.map((r) => r[1]),
    min = Math.min(...values),
    max = Math.max(...values);
  return (
    <figure>
      <small>
        {title} · {date(x.last[0])}
      </small>
      <strong>
        {x.last[1].toLocaleString("en-IN", { maximumFractionDigits: 4 })}
      </strong>{" "}
      {pct(x.move)}
      <svg
        viewBox="0 0 400 78"
        role="img"
        aria-label={
          title + " from " + date(series[0][0]) + " to " + date(x.last[0])
        }
      >
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          points={values
            .map((v, i) =>
              [
                (i * 398) / (values.length - 1) + 1,
                75 - (72 * (v - min)) / (max - min || 1),
              ].join(","),
            )
            .join(" ")}
        />
      </svg>
      <small>
        {values.length} observations · change since {date(x.prev[0])}
      </small>
    </figure>
  );
}
function Pattern({ series, name }: { series: Series; name: string }) {
  const x = study(series);
  return (
    <Row label={date(x.last[0])} title={name + " · " + pct(x.move)}>
      <p>
        {x.score == null
          ? "No variation in the baseline."
          : (x.extreme ? "Unusual move" : "Within range") +
            " · " +
            x.score.toFixed(2) +
            " standard deviations from the previous 20 changes."}
      </p>
      <details>
        <summary>{x.past.length} earlier extremes in this direction</summary>
        <p>
          {x.continued} continued the next observation. Adjacent observations
          can overlap.
        </p>
        {x.past.map((r) => (
          <p key={r.date}>
            {date(r.date)} · {pct(r.move)} → {pct(r.next)}
          </p>
        ))}
      </details>
    </Row>
  );
}
function Comparison() {
  const reaction = response(rupee(archive as Feed), "2026-12-14")!;
  const actual = 6.17,
    expected = 6.3;
  return (
    <>
      <Row
        label="14 Dec 2026 · India"
        title="Inflation came in below the poll."
      >
        <p>
          November CPI rose {actual}% year on year, provisionally. The Reuters
          poll was {expected.toFixed(2)}%. The difference was{" "}
          {Math.round((actual - expected) * 100)} basis points.
        </p>
        {source(
          "https://www.mospi.gov.in/uploads/latestreleasesfiles/1797245162241-Press%20Release%20of%20CPI%20for%20November%202026.pdf",
          "MoSPI",
        )}{" "}
        ·{" "}
        {source(
          "https://in.marketscreener.com/news/india-s-november-retail-inflation-at-6-17-on-year-ce7850d9d08cf123",
          "Reuters poll",
        )}
      </Row>
      <Row label="Around the release" title={"USD/INR " + pct(reaction.move)}>
        <p>
          {date(reaction.before[0])} at ₹{reaction.before[1].toFixed(4)} to{" "}
          {date(reaction.after[0])} at ₹{reaction.after[1].toFixed(4)}. Nearest
          ECB observations either side, excluding release day. Other events can
          explain this change.
        </p>
      </Row>
    </>
  );
}
export function Market({
  feed,
  s,
  pending,
}: {
  feed: ReturnType<typeof selectFeed>;
  s?: PortfolioSnapshot;
  pending: boolean;
}) {
  const [page, go] = useState(0),
    [file, load] = useState<ReturnType<typeof readPrices> & { name: string }>(),
    [notice, say] = useState("");
  const today = current(),
    fx = rupee(feed.data),
    stocks = feed.data.oil,
    r = study(fx),
    o = study(stocks),
    portfolio = s && report(s);
  const moves = (s?.holdings ?? [])
    .flatMap((h) =>
      h.last && h.previousClose
        ? [{ symbol: h.symbol, move: change(h.last, h.previousClose) }]
        : [],
    )
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move));
  const upcoming = events.filter((e) => e[0] >= today),
    past = events.filter((e) => e[0] < today).reverse();
  const rows = (list: string[][]) =>
    list.map(([d, t, n, u, note]) => (
      <Row key={d} label={date(d)} title={t}>
        <p>{note}</p>
        {source(u, n)}
      </Row>
    ));
  const age = (d: string, n: number) =>
    Date.parse(today) - Date.parse(d) > n * 86400000 ? " · stale" : "";
  async function analyse(name: string, get: () => Promise<string>) {
    load(undefined);
    say("Reading observations…");
    try {
      const text = await get();
      load({ ...readPrices(text, today), name });
      say("");
    } catch {
      say("Could not verify this series. Check access, dates and fields.");
    }
  }
  const studies: [Series, string][] = [
    [fx, "USD/INR"],
    [stocks, "US commercial crude stocks"],
  ];
  if (file) studies.push([file.close, file.name]);
  return (
    <section className="markets">
      <div className="spread">
        <div>
          <small>Market notes / India</small>
          <h2>{upcoming[0]?.[1] ?? "The calendar needs a new edition."}</h2>
          <p>
            {upcoming[0] && date(upcoming[0][0]) + " · "}
            {upcoming[0]?.[4]}
          </p>
        </div>
        <div>
          <Chart series={fx} title="USD/INR · ₹ per dollar" />
          <small>
            {source(ecb, "ECB statistics")} ·{" "}
            {pending
              ? "Checking"
              : feed.fx
                ? "Daily reference"
                : "Saved series"}
            {age(r.last[0], 4)}
          </small>
        </div>
        <div>
          <Chart series={stocks} title="US crude stocks · thousand barrels" />
          <small>
            {source(oil, "US EIA")} ·{" "}
            {pending ? "Checking" : feed.stocks ? "Weekly" : "Saved series"} ·
            released {date(feed.data.release)}
            {age(feed.data.release, 9)}
          </small>
        </div>
      </div>
      <div className="chapters">
        {chapters.map((x, i) => (
          <button key={x} aria-pressed={page === i} onClick={() => go(i)}>
            <small>0{i + 1}</small>
            {x}
          </button>
        ))}
      </div>
      <article className="column">
        <h2>
          {
            [
              "Dates to watch",
              "What moved?",
              "Who bears the cost?",
              "How far off was the forecast?",
              "Where a loss could spread",
              "Questions to test",
            ][page]
          }
        </h2>
        {page === 0 && (
          <>
            <p>
              Selected announcements and scheduled releases, checked 1 January
              2027. Dates follow the issuing authority and can change.
            </p>
            {upcoming.length > 0 && (
              <button
                className="save-dates"
                onClick={() =>
                  calendar(
                    upcoming.map(([d, title]) => [d, title, "release-" + d]),
                  )
                }
              >
                Download upcoming dates · ICS ↓
              </button>
            )}
            {rows(upcoming)}
            <h3>Earlier dates</h3>
            {rows(past)}
          </>
        )}
        {page === 1 && (
          <>
            <p>
              Two standard deviations flags an unusual change. Price alone
              reveals neither motive nor insider activity.
            </p>
            <Pattern name="USD/INR" series={fx} />
            <Pattern name="US crude stocks" series={stocks} />
            <Row label="Kite · holdings" title="Against the previous close">
              <p>
                {moves.length} of {s?.holdings.length ?? 0} holdings comparable.
                Review moves of 3% or more and check corporate actions.
              </p>
              {moves.map((m, i) => (
                <p key={i}>
                  {m.symbol} · {pct(m.move)}{" "}
                  {Math.abs(m.move) >= 3 && "· Review"}
                </p>
              ))}
            </Row>
            <Row label="Single security" title="Price, volume and opening gap">
              {s?.historyEnabled ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const symbol = String(
                      new FormData(e.currentTarget).get("symbol"),
                    )
                      .trim()
                      .toUpperCase();
                    void analyse("NSE · " + symbol, async () => {
                      const res = await fetch("/api/kite", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "history", symbol }),
                        cache: "no-store",
                      });
                      if (!res.ok) throw Error();
                      return (
                        "date,open,close,volume\n" +
                        (await res.json()).rows.join("\n")
                      );
                    });
                  }}
                >
                  <input
                    name="symbol"
                    aria-label="NSE symbol"
                    required
                    maxLength={24}
                    placeholder="NSE symbol"
                  />
                  <button disabled={notice.startsWith("Reading")}>
                    Read prior sessions ↗
                  </button>
                </form>
              ) : (
                <p>
                  Kite history is off. Free holdings lack daily volume and
                  opening prices.
                </p>
              )}
              <p>
                Open a licensed CSV for one security on this device. Use
                date,open,close,volume in that order, ISO dates oldest first and
                at least 22 complete sessions. Use consistent adjustments.
              </p>
              <input
                type="file"
                accept=".csv"
                aria-label="Read local history"
                disabled={notice.startsWith("Reading")}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    void analyse(f.name, () =>
                      f.size > 1500000 ? Promise.reject() : f.text(),
                    );
                  e.target.value = "";
                }}
              />
              <p role="status">{notice}</p>
            </Row>
            {file && (
              <>
                <Chart title={file.name} series={file.close} />
                <p>Opening gap {pct(file.gap)} versus previous close.</p>
                <Pattern name="Close" series={file.close} />
                <Pattern name="Volume" series={file.volume} />
                <button onClick={() => load(undefined)}>Clear history</button>
              </>
            )}
          </>
        )}
        {page === 2 && (
          <>
            <Row
              label={date(r.last[0])}
              title={"Dollar costs " + pct(r.move) + " in rupees"}
            >
              <p>
                At unchanged dollar prices, each US$1 million payable changed by
                ₹
                {Math.round((r.last[1] - r.prev[1]) * 1e6).toLocaleString(
                  "en-IN",
                )}
                . A dollar receivable has the opposite cash flow effect. Net off
                hedges first.
              </p>
            </Row>
            <Row label="Copper · producer" title="Hindustan Copper">
              <p>
                The US duty may redirect metal. Higher local realisations would
                help a miner only if output and costs hold. Check realised
                prices against the Indian benchmark.
              </p>
              {source(
                "https://www.hindustancopper.com/Home/Index/104",
                "Company profile",
              )}{" "}
              · {source(copper, "US proclamation")}
            </Row>
            <Row label="Copper · user" title="Polycab India">
              <p>
                Imported copper exposes cable makers to the dollar. Price resets
                can offset input costs with a lag. Confirm current contracts and
                hedging before estimating margins. No licensed copper quote is
                connected.
              </p>
              {source(
                "https://cms.polycab.com/media/c3qn4ii1/q3fy23-investor-call-transcript.pdf",
                "Historical company discussion",
              )}
            </Row>
            <Row label={date(o.last[0])} title={"US inventory " + pct(o.move)}>
              <p>
                Stocks exclude the strategic reserve. Check crude and jet fuel
                prices before inferring a cost change for Indian airlines.
                Refinery outages can also shift inventories.
              </p>
            </Row>
          </>
        )}
        {page === 3 && (
          <>
            <Comparison />
            <Row
              label="Weekly · US EIA"
              title="Inventory versus an unchanged baseline"
            >
              <p>
                {o.prev[1].toLocaleString()} thousand barrels on{" "}
                {date(o.prev[0])} against {o.last[1].toLocaleString()} on{" "}
                {date(o.last[0])}. Change of{" "}
                {(o.last[1] - o.prev[1]).toLocaleString()} thousand barrels. No
                analyst consensus or oil price reaction available.
              </p>
            </Row>
          </>
        )}
        {page === 4 && (
          <>
            <p>
              Review thresholds use 20% of holdings by{" "}
              {portfolio?.value ? "market value" : "cost"} or a 3% decline.
              Issuer pledges, valuation and market depth remain unverified.
            </p>
            {!portfolio?.weights.length && (
              <p>No weighted holdings available.</p>
            )}
            {portfolio?.weights.map((h) => {
              const m =
                h.previousClose && h.last
                  ? change(h.last, h.previousClose)
                  : null;
              const flags = [
                h.weight == null
                  ? "Weight unknown"
                  : h.weight >= 0.2
                    ? "Concentrated"
                    : "",
                h.pledged == null
                  ? "Collateral unknown"
                  : h.pledged
                    ? "Your collateral · " + h.pledged + " units"
                    : "",
                h.overlap ? "Also in net positions" : "",
                h.pending ? "Delivery pending" : "",
                m == null
                  ? "Change unavailable"
                  : m <= -3
                    ? "Price decline " + pct(m)
                    : "",
              ].filter(Boolean);
              return (
                <Row
                  key={h.id}
                  label={h.venue}
                  title={
                    h.symbol +
                    (h.weight == null
                      ? ""
                      : " · " + (h.weight * 100).toFixed(1) + "%")
                  }
                >
                  <p>
                    {flags.join(" / ") ||
                      "No threshold crossed on available fields."}
                  </p>
                </Row>
              );
            })}
            <Row
              label="Case study · Cupid"
              title="A change in market structure"
            >
              <p>
                Derivatives trading began on 30 December 2026 as the shares fell
                sharply. Compare spreads and turnover with earlier sessions and
                check concurrent disclosures.
              </p>
              {source(cupid, "Business Standard")}
            </Row>
          </>
        )}
        {page === 5 && (
          <>
            <p>
              Research only. These questions cannot trigger recommendations or
              orders. Validation and your explicit approval are required before
              adopting any method.
            </p>
            {studies.map(([series, name]) => {
              const x = study(series);
              return (
                <Row
                  key={name}
                  label={date(x.last[0])}
                  title={name + " · does the move persist?"}
                >
                  <p>
                    {pct(x.move)} in the latest observation.{" "}
                    {x.extreme
                      ? "The move crossed the two-deviation threshold."
                      : "Below the evidence threshold for a continuation study."}{" "}
                    {x.move !== 0 &&
                      "A flat or opposite next reading rejects continuation."}
                  </p>
                  <p>
                    Among {x.past.length} prior same-direction extremes,{" "}
                    {x.continued} continued. A reversal after temporary pressure
                    is plausible. Require independent observations across
                    regimes and a cost-adjusted test before drawing conclusions.
                  </p>
                </Row>
              );
            })}
            {moves
              .filter((m) => Math.abs(m.move) >= 3)
              .map((m) => (
                <Row
                  key={m.symbol}
                  label="Kite · investigation"
                  title={m.symbol + " " + pct(m.move)}
                >
                  <p>
                    Does this reflect company news? Compare the sector and
                    exchange filings. Reject a company-specific explanation if
                    peers moved similarly without a distinct catalyst. Check for
                    price adjustments first.
                  </p>
                </Row>
              ))}
          </>
        )}
      </article>
      <div className="endnote">
        Source: ECB statistics. Golden Egg divides rupees per euro by dollars
        per euro. Indicative rates only. US Energy Information Administration
        weekly series. All comparisons are Golden Egg calculations. No
        continuous monitoring.
      </div>
    </section>
  );
}
