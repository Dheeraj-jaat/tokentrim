import { NextResponse } from "next/server";
import { getRepository } from "@/lib/storage/repository";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token")?.trim() ?? "";
  if (!token || token.length > 64) {
    return new NextResponse("Invalid unsubscribe token.", { status: 400 });
  }

  try {
    const repo = getRepository();
    const ok = await repo.unsubscribeByToken(token);
    return new NextResponse(
      ok
        ? "You have been unsubscribed from TokenTrim price-drop alerts."
        : "Subscription not found or already unsubscribed.",
      { status: ok ? 200 : 404, headers: { "Content-Type": "text/plain" } }
    );
  } catch {
    return new NextResponse("Unable to process unsubscribe right now.", {
      status: 500,
    });
  }
}
