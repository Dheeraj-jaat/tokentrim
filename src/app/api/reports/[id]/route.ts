import { NextResponse } from "next/server";
import { getRepository } from "@/lib/storage/repository";
import { toPublicReport } from "@/lib/storage/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,32}$/.test(id)) {
    return NextResponse.json(
      { ok: false, message: "Invalid report ID." },
      { status: 400 }
    );
  }

  try {
    const repo = getRepository();
    const record = await repo.getReportById(id);
    if (!record) {
      return NextResponse.json(
        { ok: false, message: "Report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { ok: true, report: toPublicReport(record) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Unable to load report." },
      { status: 500 }
    );
  }
}
