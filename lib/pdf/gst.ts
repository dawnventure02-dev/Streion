/** GST inside prices that already include it. Amounts are whole paise, and the parts always add up to the price. */
export type GstSplit = { taxable: number; cgst: number; sgst: number; igst: number };

/** Buyer in the seller's state: half CGST, half SGST. Anywhere else: IGST. */
export function gstSplit(pricePaise: number, ratePercent: number, sameState: boolean): GstSplit {
  const taxable = Math.round((pricePaise * 100) / (100 + ratePercent));
  const tax = pricePaise - taxable;
  if (!sameState) return { taxable, cgst: 0, sgst: 0, igst: tax };
  const cgst = Math.floor(tax / 2);
  return { taxable, cgst, sgst: tax - cgst, igst: 0 };
}

export type Business = { name: string; address: string; state: string; gstin: string };

/** The seller's details, once they are all set. Without them the PDF is a payment receipt, not a tax invoice. */
export function businessDetails(env: Record<string, string | undefined> = process.env): Business | null {
  const { BUSINESS_NAME: name, BUSINESS_ADDRESS: address, BUSINESS_STATE: state, BUSINESS_GSTIN: gstin } = env;
  if (!name || !address || !state || !gstin || !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(gstin)) return null;
  return { name, address, state, gstin };
}
