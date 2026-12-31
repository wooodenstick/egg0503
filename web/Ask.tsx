import React, { useState } from "react";
import type { Book, PortfolioSnapshot, Exchange } from "./portfolio";
import { privateResearch, rules } from "./answer";
export function Ask({
  book,
  snapshot,
  save,
  busy,
}: {
  book: Book;
  snapshot: PortfolioSnapshot;
  save: (next: Book, msg: string) => Promise<boolean>;
  busy: boolean;
}) {
  const chats = book.chats ?? [];
  const [thread, select] = useState(
    () => chats[0]?.thread ?? crypto.randomUUID(),
  );
  const [draft, edit] = useState("");
  const [warning, warn] = useState("");
  const firsts = chats.filter(
    (c, i) => chats.findIndex((x) => x.thread === c.thread) === i,
  );
  const messages = chats.filter((x) => x.thread === thread);
  const start = (id: string) => {
    select(id);
    edit("");
    warn("");
  };
  async function send() {
    const question = draft.trim();
    if (!question || busy) return;
    if (
      /(?:api[_ ]?(key|secret)|access[_ ]?token|request_token|password|bearer\s|authorization:)|[A-Za-z0-9_-]{32,}/i.test(
        question,
      )
    ) {
      warn("Remove any credentials or long identifiers before sending.");
      return;
    }
    const created = new Date().toISOString();
    const row: Exchange = {
      id: crypto.randomUUID(),
      created,
      thread,
      question,
      ...privateResearch.answer({
        question,
        book,
        s: snapshot,
        thread,
        now: created,
      }),
    };
    if (await save({ ...book, chats: [row, ...chats] }, "")) {
      edit("");
      warn("");
    }
  }
  return (
    <section className="ask">
      <span className="eyebrow">Private correspondence · Evidence only</span>
      <h2>Ask Golden Egg</h2>
      <p>
        Questions stay in this browser. Answers use fixed research checks, your
        Kite snapshot and relevant journal entries. No external AI or market
        search.
      </p>
      <div className="pf-grid">
        <label>
          Conversation
          <select
            disabled={busy}
            value={thread}
            onChange={(e) => start(e.target.value)}
          >
            {!messages.length && (
              <option value={thread}>New conversation</option>
            )}
            {firsts.map((c) => (
              <option key={c.thread} value={c.thread}>
                {c.subject} · {c.question.slice(0, 48)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="link"
          disabled={busy}
          onClick={() => start(crypto.randomUUID())}
        >
          New conversation +
        </button>
      </div>
      <label>
        Your question
        <textarea
          rows={3}
          value={draft}
          onChange={(e) => edit(e.target.value)}
          maxLength={1200}
          autoComplete="off"
          spellCheck={false}
          placeholder="Should I buy BSE today? It’s low from its all-time high."
        />
      </label>
      <button className="dark" disabled={busy || !draft.trim()} onClick={send}>
        Ask Golden Egg →
      </button>
      {warning && <p role="alert">{warning}</p>}
      {!messages.length && (
        <div className="ask-topics">
          {[
            "Should I buy BSE today? It’s low from its all-time high.",
            "How concentrated is my portfolio?",
            "Which decisions are due for review?",
          ].map((q) => (
            <button key={q} onClick={() => edit(q)}>
              {q} ↗
            </button>
          ))}
        </div>
      )}
      <details>
        <summary>Add a dated research note</summary>
        <p>
          Enter your own summary of evidence you can use. Notes are unverified
          and cannot approve a trade. Links are never fetched.
        </p>
        <form
          autoComplete="off"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            const val = (k: string) => String(f.get(k) ?? "").trim();
            const item = {
              symbol: val("symbol").toUpperCase(),
              source: val("source"),
              published: val("published"),
              added: new Date().toISOString(),
              finding: val("finding"),
            };
            if (
              !item.source ||
              !item.finding ||
              !item.symbol ||
              item.published >
                new Date().toLocaleDateString("sv-SE", {
                  timeZone: "Asia/Kolkata",
                }) ||
              /access.token|request_token|password|api.secret|bearer\s/i.test(
                item.source + " " + item.finding,
              )
            ) {
              warn(
                "Check the date, source and text. Do not include credentials.",
              );
              return;
            }
            if (
              await save(
                { ...book, research: [item, ...(book.research ?? [])] },
                "Research note saved on this browser.",
              )
            ) {
              form.reset();
              warn("");
            }
          }}
        >
          <label>
            Ticker
            <input
              name="symbol"
              required
              maxLength={32}
              pattern={"[a-zA-Z0-9&.\\-]+"}
            />
          </label>
          <label>
            Publication date
            <input type="date" required name="published" />
          </label>
          <label>
            Source and document title
            <input name="source" required maxLength={200} />
          </label>
          <label>
            Observation
            <textarea
              name="finding"
              required
              maxLength={800}
              spellCheck={false}
            />
          </label>
          <button disabled={busy} className="dark">
            Save research note
          </button>
        </form>
      </details>
      <details>
        <summary>Research principles and limits</summary>
        {rules.map((x) => (
          <p key={x}>{x}</p>
        ))}
        <p>
          Only saved chats on this browser are recalled. Use $TICKER for a new
          security. Never enter keys or passwords.
        </p>
      </details>
      <div aria-live="polite">
        {messages.map((x) => (
          <section className="ask-entry" key={x.id}>
            <small>
              {new Date(x.created).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}{" "}
              IST · {x.subject}
            </small>
            <h3>{x.question}</h3>
            <p>{x.answer}</p>
            <details>
              <summary>Sources and context</summary>
              {x.sources.map((v, i) => (
                <p key={i}>{v}</p>
              ))}
            </details>
          </section>
        ))}
      </div>
    </section>
  );
}
