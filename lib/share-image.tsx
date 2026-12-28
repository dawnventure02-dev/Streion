import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const SHARE_SIZE = { width: 1200, height: 630 };

/** The picture shown when a page is shared: title on the left, a medal or the board on the right. */
export async function shareImage({ title, note, art, tint }: { title: string; note: string; art: string | null; tint: string }) {
  const root = process.cwd();
  const [regular, bold, picture] = await Promise.all([
    readFile(path.join(root, "lib/pdf/fonts/DMSans-400.ttf")),
    readFile(path.join(root, "lib/pdf/fonts/DMSans-700.ttf")),
    art ? sharp(path.join(root, "public", art)).resize(480, 480, { fit: "inside" }).png().toBuffer({ resolveWithObject: true }) : null,
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: 70, backgroundColor: tint, color: "#13203B", fontFamily: "Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", width: picture ? 540 : 1060 }}>
          <div style={{ display: "flex", fontSize: 38, fontWeight: 700 }}>Streion</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: title.length > 34 ? 56 : 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>{title}</div>
            <div style={{ display: "flex", fontSize: 30, marginTop: 22, color: "#4A5874" }}>{note}</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#4A5874" }}>Run where you are. Collect all of India.</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */}
        {picture ? <img src={`data:image/png;base64,${picture.data.toString("base64")}`} width={picture.info.width} height={picture.info.height} /> : null}
      </div>
    ),
    {
      ...SHARE_SIZE,
      fonts: [
        { name: "Sans", data: regular, weight: 400 },
        { name: "Sans", data: bold, weight: 700 },
      ],
    },
  );
}
