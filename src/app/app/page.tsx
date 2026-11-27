import type { Metadata } from "next";
import { PaidUpApp } from "@/components/app/paidup-app";

export const metadata: Metadata = {
  title: "PaidUp",
};

export default function AppHome() {
  return <PaidUpApp />;
}
