"use client";

import { useState } from "react";
import { AppTabsHeader, type AppTab } from "./app-shell";
import { Payments } from "./payments";
import { QuoteMaker } from "./quote-maker";

/** The app at /app: New quote and Payments tabs. */
export function PaidUpApp() {
  const [tab, setTab] = useState<AppTab>("new");
  const go = (t: AppTab) => {
    setTab(t);
    window.scrollTo(0, 0);
  };
  const header = <AppTabsHeader active={tab} onChange={go} />;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* The quote flow stays alive in the background so a half-made quote isn't lost. */}
      <div className={tab === "new" ? "flex flex-1 flex-col" : "hidden"}>
        <QuoteMaker header={header} onGoPayments={() => go("payments")} />
      </div>
      {tab === "payments" && <Payments header={header} onNewQuote={() => go("new")} />}
    </div>
  );
}
