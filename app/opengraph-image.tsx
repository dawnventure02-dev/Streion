import { SHARE_SIZE, shareImage } from "@/lib/share-image";

export const alt = "Streion: eight regional runs, eight medals, one map of India";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return shareImage({ title: "Run India, one region at a time", note: "Eight runs, eight medals, one map", art: "medals/board-complete.svg", tint: "#D7EAFB" });
}
