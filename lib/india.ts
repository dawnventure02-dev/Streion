/** States and union territories, for addresses. */
export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
] as const;

export const isPincode = (value: string) => /^[1-9]\d{5}$/.test(value);

/** Our spelling of a state name from another source ("Jammu & Kashmir"), or null. */
export function matchState(name: string): string | null {
  const plain = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
  return INDIAN_STATES.find((s) => plain(s) === plain(name)) ?? null;
}
