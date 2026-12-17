export async function readJsonBodyWithLimit(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; message: string }> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        ok: false,
        status: 413,
        message: "Request payload exceeds maximum allowed size.",
      };
    }
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return { ok: false, status: 400, message: "Could not read request body." };
  }

  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return {
      ok: false,
      status: 413,
      message: "Request payload exceeds maximum allowed size.",
    };
  }

  try {
    return { ok: true, data: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, status: 400, message: "Invalid JSON body." };
  }
}
