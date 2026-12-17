import fs from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as createReport } from "@/app/api/reports/route";
import { GET as getReport } from "@/app/api/reports/[id]/route";
import { POST as createLead } from "@/app/api/leads/route";
import { POST as intakePost } from "@/app/api/intake/route";
import { __resetRateLimitMemoryForTests } from "@/lib/security/rateLimit";

describe("API Route Smoke & Security Tests", () => {
  const localStoreDir = path.join(process.cwd(), ".local-data");

  beforeEach(async () => {
    __resetRateLimitMemoryForTests();
    process.env.ALLOW_LOCAL_DEV_FALLBACK = "true";
    await fs.rm(localStoreDir, { recursive: true, force: true });
  });

  afterAll(async () => {
    await fs.rm(localStoreDir, { recursive: true, force: true });
  });

  it("creates a report, retrieves sanitized public JSON without PII, and dedupes leads", async () => {
    const workload = {
      lines: [
        {
          id: "smoke-1",
          label: "Support Chat",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 50_000,
          avgInputTokens: 3_000,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixSharePct: 50,
          batchableSharePct: 0,
        },
      ],
    };

    const saveRes = await createReport(
      new Request("http://localhost/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      })
    );
    expect(saveRes.status).toBe(201);
    const saveJson = (await saveRes.json()) as { ok: boolean; id: string };
    expect(saveJson.ok).toBe(true);

    // Save a lead with private company/email
    const leadRes1 = await createLead(
      new Request("http://localhost/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: saveJson.id,
          email: "cto@privatecompany.io",
          company: "PrivateCompany LLC",
          role: "CTO",
          spendBand: "2500_10000",
          leadType: "meterline_call",
          consent: true,
          website: "",
        }),
      })
    );
    expect(leadRes1.status).toBe(200);
    const leadJson1 = (await leadRes1.json()) as {
      ok: boolean;
      deduplicated: boolean;
    };
    expect(leadJson1.ok).toBe(true);
    expect(leadJson1.deduplicated).toBe(false);

    // Duplicate email+report is deduplicated
    const leadRes2 = await createLead(
      new Request("http://localhost/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: saveJson.id,
          email: "cto@privatecompany.io",
          consent: true,
          website: "",
        }),
      })
    );
    const leadJson2 = (await leadRes2.json()) as { deduplicated: boolean };
    expect(leadJson2.deduplicated).toBe(true);

    // Public report endpoint must NOT return email or company
    const pubRes = await getReport(new Request("http://localhost/api/reports/" + saveJson.id), {
      params: Promise.resolve({ id: saveJson.id }),
    });
    expect(pubRes.status).toBe(200);
    const pubText = await pubRes.text();
    expect(pubText).not.toContain("cto@privatecompany.io");
    expect(pubText).not.toContain("PrivateCompany");
  });

  it("rejects malformed report IDs on public lookup and returns manual fallback when AI_ENABLED=false", async () => {
    const badIdRes = await getReport(
      new Request("http://localhost/api/reports/bad!"),
      { params: Promise.resolve({ id: "bad!" }) }
    );
    expect(badIdRes.status).toBe(400);

    const prevAi = process.env.AI_ENABLED;
    process.env.AI_ENABLED = "false";
    try {
      const intakeRes = await intakePost(
        new Request("http://localhost/api/intake", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: "We run 40k chats per month on GPT-4 class models.",
          }),
        })
      );
      const intakeJson = (await intakeRes.json()) as {
        ok: boolean;
        fallback: string;
        reason: string;
      };
      expect(intakeJson.ok).toBe(false);
      expect(intakeJson.fallback).toBe("manual");
      expect(intakeJson.reason).toBe("ai_disabled");
    } finally {
      if (prevAi === undefined) delete process.env.AI_ENABLED;
      else process.env.AI_ENABLED = prevAi;
    }
  });
});
