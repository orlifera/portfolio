import { connection } from "next/server";
import { describeHere } from "@/lib/here";

/** Stands in for netlify/edge-functions/here.ts, which answers this address on Netlify. */
export async function GET() {
  await connection();
  return describeHere();
}
