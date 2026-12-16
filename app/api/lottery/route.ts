import { lotteryState } from "@/lib/lottery";

/** Live state for the big screen, polled every couple of seconds. */
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await lotteryState(), { headers: { "Cache-Control": "no-store" } });
}
