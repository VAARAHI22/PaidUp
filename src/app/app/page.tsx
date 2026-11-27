import type { Metadata } from "next";
import { QuoteMaker } from "@/components/app/quote-maker";

export const metadata: Metadata = {
  title: "PaidUp: New quote",
};

export default function AppHome() {
  return <QuoteMaker />;
}
