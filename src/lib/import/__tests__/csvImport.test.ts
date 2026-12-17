import { describe, expect, it } from "vitest";
import {
  ANTHROPIC_DEFAULT_MAPPING,
  OPENAI_DEFAULT_MAPPING,
  parseUsageCsv,
} from "@/lib/import/csvImport";

describe("Bonus Usage CSV Import", () => {
  it("parses and aggregates OpenAI console export rows by model", () => {
    const csv = [
      "date,model,n_requests,n_context_tokens_total,n_generated_tokens_total",
      "2026-12-01,gpt-6.3-astra,1000,2000000,500000",
      "2026-12-02,gpt-6.3-astra,1000,2000000,500000",
    ].join("\n");

    const summary = parseUsageCsv(csv, OPENAI_DEFAULT_MAPPING);
    expect(summary.rowsParsed).toBe(2);
    expect(summary.lines).toHaveLength(1);
    expect(summary.lines[0].modelId).toBe("gpt-6.3-astra");
    expect(summary.lines[0].requestsPerMonth).toBe(2000);
    expect(summary.lines[0].avgInputTokens).toBe(2000);
    expect(summary.lines[0].avgOutputTokens).toBe(500);
  });

  it("parses Anthropic usage exports and reports unmatched models cleanly", () => {
    const csv = [
      "model,input_tokens,output_tokens,requests",
      "claude-sonnet-5-5,1500000,300000,500",
      "legacy-unknown-model,1000,100,10",
    ].join("\n");

    const summary = parseUsageCsv(csv, ANTHROPIC_DEFAULT_MAPPING);
    expect(summary.lines).toHaveLength(1);
    expect(summary.lines[0].provider).toBe("anthropic");
    expect(summary.unmatchedModels).toEqual(["legacy-unknown-model"]);
  });

  it("rejects oversized CSV payloads > 2 MB", () => {
    const huge = "a".repeat(2 * 1024 * 1024 + 10);
    expect(() => parseUsageCsv(huge, OPENAI_DEFAULT_MAPPING)).toThrow(/2 MB/i);
  });
});
