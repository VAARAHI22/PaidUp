// Indian states and union territories with their GST state codes.
export const STATES: { code: string; name: string }[] = [
  { code: "35", name: "Andaman and Nicobar Islands" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "18", name: "Assam" },
  { code: "10", name: "Bihar" },
  { code: "04", name: "Chandigarh" },
  { code: "22", name: "Chhattisgarh" },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "07", name: "Delhi" },
  { code: "30", name: "Goa" },
  { code: "24", name: "Gujarat" },
  { code: "06", name: "Haryana" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "01", name: "Jammu and Kashmir" },
  { code: "20", name: "Jharkhand" },
  { code: "29", name: "Karnataka" },
  { code: "32", name: "Kerala" },
  { code: "38", name: "Ladakh" },
  { code: "31", name: "Lakshadweep" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "27", name: "Maharashtra" },
  { code: "14", name: "Manipur" },
  { code: "17", name: "Meghalaya" },
  { code: "15", name: "Mizoram" },
  { code: "13", name: "Nagaland" },
  { code: "21", name: "Odisha" },
  { code: "34", name: "Puducherry" },
  { code: "03", name: "Punjab" },
  { code: "08", name: "Rajasthan" },
  { code: "11", name: "Sikkim" },
  { code: "33", name: "Tamil Nadu" },
  { code: "36", name: "Telangana" },
  { code: "16", name: "Tripura" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "05", name: "Uttarakhand" },
  { code: "19", name: "West Bengal" },
];

export function stateName(code: string): string {
  return STATES.find((s) => s.code === code)?.name ?? "";
}

/** GSTIN: 2-digit state code + 10-character PAN + entity number + Z + check character. */
export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/** Read the state code and PAN out of a valid GSTIN. */
export function infoFromGstin(gstin: string): { state: string; pan: string } | null {
  if (!GSTIN_RE.test(gstin)) return null;
  const state = gstin.slice(0, 2);
  return { state: stateName(state) ? state : "", pan: gstin.slice(2, 12) };
}

/** A business or person on an invoice. */
export type Party = {
  id: string;
  name: string;
  state: string; // GST state code, e.g. "36"
  gstin: string;
  pan: string;
  address: string;
  registered?: boolean; // GST-registered? Sellers: assumed yes unless set to false. Clients: assumed no.
};

export const emptyParty = (id = ""): Party => ({ id, name: "", state: "", gstin: "", pan: "", address: "" });

/** What's missing or wrong in a party's details (empty list = all good). */
export function partyProblems(p: Party, role: "seller" | "client" = "client"): string[] {
  const out: string[] = [];
  if (!p.name.trim()) out.push("name");
  if (!p.state) out.push("state");
  const registered = role === "seller" ? p.registered !== false : p.registered === true;
  if (registered && !p.gstin) out.push(role === "seller" ? "your GSTIN" : "client GSTIN");
  else if (p.gstin && !GSTIN_RE.test(p.gstin)) out.push("valid GSTIN");
  if (p.pan && !PAN_RE.test(p.pan)) out.push("valid PAN");
  return out;
}
