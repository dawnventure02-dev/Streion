/* eslint-disable jsx-a11y/alt-text -- react-pdf's Image is not an <img> and has no alt prop */
import "server-only";
import path from "node:path";
import { Circle, Document, Font, Image, Line, Page, renderToBuffer, StyleSheet, Svg, Path, Text, View } from "@react-pdf/renderer";
import sharp from "sharp";
import { formatRupees } from "@/lib/format";
import type { Business } from "./gst";
import { gstSplit } from "./gst";

/** Certificate, e-bib and receipt. Made when asked for, never stored, so a corrected name shows at once. */

const FONTS = path.join(process.cwd(), "lib", "pdf", "fonts");
for (const [family, file] of [["Sans", "DMSans"], ["SansExt", "DMSansExt"], ["Hindi", "Devanagari"]]) {
  for (const fontWeight of [400, 700]) Font.register({ family, src: path.join(FONTS, `${file}-${fontWeight}.ttf`), fontWeight });
}
Font.registerHyphenationCallback((word) => [word]); // never split a name

const INK = "#13203B";
const INK_2 = "#4A5874";
const s = StyleSheet.create({
  page: { fontFamily: ["Sans", "SansExt", "Hindi"], color: INK, fontSize: 11 },
  bold: { fontWeight: 700 },
  row: { flexDirection: "row", justifyContent: "space-between" },
});

/** Medal art is SVG; PDFs need pixels. */
async function medalPng(regionNumber: number | null): Promise<Buffer | null> {
  if (!regionNumber) return null;
  return sharp(path.join(process.cwd(), "public", "medals", `medal-${regionNumber}-front.svg`)).resize(700, 700, { fit: "inside" }).png().toBuffer();
}

function Brand({ color = INK }: { color?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Svg viewBox="0 0 34 34" width={26} height={26}>
        <Circle cx={17} cy={17} r={17} fill={color} />
        <Path d="M7.7 21.8 A9.4 9.4 0 0 1 26.3 21.8 Z" fill="#FFC8AA" />
        <Line x1={9.9} y1={26.9} x2={24.1} y2={26.9} stroke="#B8DBF7" strokeWidth={2.2} />
      </Svg>
      <Text style={{ fontWeight: 700, fontSize: 18, color }}>Streion</Text>
    </View>
  );
}

export type RunDocument = { name: string; title: string; region: { number: number; name: string; color: string; tint: string } | null; distanceKm: number; activity: string; bibNumber: string };

export async function certificatePdf(run: RunDocument & { finishedOn: string }): Promise<Buffer> {
  const medal = await medalPng(run.region?.number ?? null);
  const accent = run.region?.color ?? "#C99A3D";
  return renderToBuffer(
    <Document title={`Certificate, ${run.title}`} author="Streion">
      <Page size="A4" orientation="landscape" style={[s.page, { padding: 28, backgroundColor: run.region?.tint ?? "#FDF0D6" }]}>
        <View style={{ flex: 1, backgroundColor: "#FFFFFF", border: `2pt solid ${accent}`, borderRadius: 14, paddingVertical: 34, paddingHorizontal: 48, alignItems: "center", justifyContent: "space-between" }}>
          <Brand />
          <View style={{ alignItems: "center" }}>
            <Text style={{ fontSize: 13, color: INK_2 }}>Certificate of completion</Text>
            <Text style={{ fontSize: 38, fontWeight: 700, marginTop: 10, textAlign: "center" }}>{run.name}</Text>
            <Text style={{ fontSize: 15, marginTop: 12, textAlign: "center" }}>
              completed the {run.distanceKm} km {run.activity}
            </Text>
            <Text style={{ fontSize: 21, fontWeight: 700, marginTop: 8, textAlign: "center", color: accent }}>{run.title}</Text>
          </View>
          {medal ? <Image src={{ data: medal, format: "png" }} style={{ height: 150, objectFit: "contain" }} /> : null}
          <View style={[s.row, { alignSelf: "stretch", color: INK_2 }]}>
            <Text>Finished {run.finishedOn}</Text>
            <Text>{run.region ? `Sunrise to Starlight, ${run.region.name}` : ""}</Text>
            <Text>Bib {run.bibNumber}</Text>
          </View>
        </View>
      </Page>
    </Document>,
  );
}

export async function bibPdf(run: RunDocument & { runWindow: string }): Promise<Buffer> {
  const medal = await medalPng(run.region?.number ?? null);
  const accent = run.region?.color ?? "#2F6DB5";
  return renderToBuffer(
    <Document title={`E-bib ${run.bibNumber}, ${run.title}`} author="Streion">
      <Page size="A5" orientation="landscape" style={[s.page, { backgroundColor: "#FFFFFF" }]}>
        <View style={{ backgroundColor: accent, paddingVertical: 16, paddingHorizontal: 28, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
          <Text style={{ color: "#FFFFFF", fontWeight: 700, fontSize: 18 }}>Streion</Text>
          <Text style={{ color: "#FFFFFF", fontWeight: 700, fontSize: 13, flexShrink: 1, textAlign: "right" }}>{run.title}</Text>
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 120, lineHeight: 1.1, fontWeight: 700 }}>{run.bibNumber}</Text>
          <Text style={{ fontSize: 32, lineHeight: 1.3, fontWeight: 700 }}>{run.name}</Text>
        </View>
        <View style={{ paddingHorizontal: 28, paddingBottom: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <View>
            <Text style={{ fontSize: 20, fontWeight: 700 }}>
              {run.distanceKm} km {run.activity}
            </Text>
            <Text style={{ marginTop: 3, color: INK_2 }}>{run.runWindow}</Text>
          </View>
          {medal ? <Image src={{ data: medal, format: "png" }} style={{ height: 66, objectFit: "contain" }} /> : null}
          <Text style={{ fontWeight: 700, color: INK_2 }}>#RunStreion</Text>
        </View>
      </Page>
    </Document>,
  );
}

export type ReceiptDocument = {
  number: string;
  issuedOn: string;
  buyer: { name: string; state: string } | null;
  paymentId: string | null;
  items: { name: string; quantity: number; unitPricePaise: number; gstRate: number }[];
  totalPaise: number;
};

/** A tax invoice once the business details are set; until then a payment receipt that claims no tax details. */
export async function receiptPdf(r: ReceiptDocument, business: Business | null): Promise<Buffer> {
  const sameState = business !== null && r.buyer?.state === business.state;
  const lines = r.items.map((i) => ({ ...i, total: i.unitPricePaise * i.quantity, gst: gstSplit(i.unitPricePaise * i.quantity, i.gstRate, sameState) }));
  const sum = (pick: (l: (typeof lines)[number]) => number) => lines.reduce((n, l) => n + pick(l), 0);
  const cell = { flex: 1, textAlign: "right" as const };
  const totals: [string, number][] = business
    ? [["Taxable value", sum((l) => l.gst.taxable)], ...(sameState ? ([["CGST", sum((l) => l.gst.cgst)], ["SGST", sum((l) => l.gst.sgst)]] as [string, number][]) : ([["IGST", sum((l) => l.gst.igst)]] as [string, number][]))]
    : [];
  const title = business ? "Tax invoice" : "Payment receipt";
  return renderToBuffer(
    <Document title={`${title} ${r.number}`} author="Streion">
      <Page size="A4" style={[s.page, { padding: 48 }]}>
        <View style={[s.row, { alignItems: "center" }]}>
          <Brand />
          <Text style={{ fontSize: 20, fontWeight: 700 }}>{title}</Text>
        </View>
        <View style={[s.row, { marginTop: 34 }]}>
          <View style={{ maxWidth: 260, gap: 3 }}>
            <Text style={{ color: INK_2 }}>From</Text>
            <Text style={s.bold}>{business?.name ?? "Streion"}</Text>
            {business ? <Text>{business.address}</Text> : null}
            {business ? <Text>GSTIN {business.gstin}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end", gap: 3 }}>
            <Text style={s.bold}>{r.number}</Text>
            <Text>{r.issuedOn}</Text>
            {r.paymentId ? <Text style={{ color: INK_2 }}>Payment {r.paymentId}</Text> : null}
          </View>
        </View>
        <View style={{ marginTop: 22, gap: 3 }}>
          <Text style={{ color: INK_2 }}>To</Text>
          <Text style={s.bold}>{r.buyer?.name ?? ""}</Text>
          {r.buyer ? <Text>{business ? `Place of supply: ${r.buyer.state}` : r.buyer.state}</Text> : null}
        </View>
        <View style={{ flexDirection: "row", marginTop: 30, paddingBottom: 8, borderBottom: "1pt solid #13203B", fontWeight: 700 }}>
          <Text style={{ flex: 4 }}>Item</Text>
          <Text style={cell}>Quantity</Text>
          {business ? <Text style={cell}>GST</Text> : null}
          <Text style={cell}>Amount</Text>
        </View>
        {lines.map((l) => (
          <View key={l.name} style={{ flexDirection: "row", paddingVertical: 10, borderBottom: "0.5pt solid #DCE4EE" }}>
            <Text style={{ flex: 4 }}>{l.name}</Text>
            <Text style={cell}>{l.quantity}</Text>
            {business ? <Text style={cell}>{l.gstRate}%</Text> : null}
            <Text style={cell}>{formatRupees(l.total)}</Text>
          </View>
        ))}
        <View style={{ alignSelf: "flex-end", width: 230, marginTop: 16, gap: 6 }}>
          {totals.map(([label, paise]) => (
            <View key={label} style={s.row}>
              <Text style={{ color: INK_2 }}>{label}</Text>
              <Text>{formatRupees(paise)}</Text>
            </View>
          ))}
          <View style={[s.row, { fontSize: 14, fontWeight: 700, marginTop: 4 }]}>
            <Text>Total paid</Text>
            <Text>{formatRupees(r.totalPaise)}</Text>
          </View>
        </View>
        <Text style={{ position: "absolute", bottom: 40, left: 48, right: 48, fontSize: 9, color: INK_2 }}>All registrations are final: no returns or refunds.</Text>
      </Page>
    </Document>,
  );
}
