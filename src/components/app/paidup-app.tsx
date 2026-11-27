"use client";

import { useLayoutEffect, useState } from "react";
import { AppTabsHeader, type AppTab } from "./app-shell";
import { Payments } from "./payments";
import { QuoteMaker } from "./quote-maker";

/** The app at /app: New quote and Payments tabs. Always opens fresh on New quote. */
export function PaidUpApp() {
  const [tab, setTab] = useState<AppTab>("new");
  // Changing this number starts a brand-new, empty quote.
  const [quoteKey, setQuoteKey] = useState(0);

  // Next.js keeps pages alive when you navigate away. When this page is hidden,
  // reset it so coming back always shows a fresh New quote screen.
  useLayoutEffect(() => {
    return () => {
      setTab("new");
      setQuoteKey((k) => k + 1);
    };
  }, []);

  const go = (t: AppTab) => {
    if (t === "new" && tab !== "new") setQuoteKey((k) => k + 1); // fresh quote each time you come back
    setTab(t);
    window.scrollTo(0, 0);
  };
  const header = <AppTabsHeader active={tab} onChange={go} />;

  return (
    <div className="flex min-h-dvh flex-col">
      {tab === "new" ? (
        <QuoteMaker key={quoteKey} header={header} onGoPayments={() => go("payments")} />
      ) : (
        <Payments header={header} onNewQuote={() => go("new")} />
      )}
    </div>
  );
}
