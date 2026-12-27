// Netlify knows roughly where a visitor is, so no IP address has to go to anyone else.
// Locally src/app/api/here answers instead, always from Padua.
import { describeHere } from "../../src/lib/here.ts";

export default (_request: Request, context: { geo?: Parameters<typeof describeHere>[0] }) => describeHere(context.geo);

export const config = { path: "/api/here" };
