import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { CreateLeadInput } from "@/lib/validation/leads";
import type { StoredLeadRecord, StoredReportRecord } from "./types";

export interface ReportLeadRepository {
  saveReport(record: StoredReportRecord): Promise<void>;
  getReportById(id: string): Promise<StoredReportRecord | null>;
  upsertLead(
    input: Omit<CreateLeadInput, "website">
  ): Promise<{ lead: StoredLeadRecord; deduplicated: boolean }>;
  listPriceAlertSubscribers(currentCatalogVersion: string): Promise<
    Array<{
      lead: StoredLeadRecord;
      report: StoredReportRecord;
    }>
  >;
  markLeadAlerted(leadId: string, catalogVersion: string): Promise<void>;
  unsubscribeByToken(leadId: string): Promise<boolean>;
}

let cachedSupabase: SupabaseClient | null | undefined;

function getSupabaseAdmin(): SupabaseClient | null {
  if (cachedSupabase !== undefined) return cachedSupabase;
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    cachedSupabase = null;
    return null;
  }
  cachedSupabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedSupabase;
}

function createSupabaseRepository(client: SupabaseClient): ReportLeadRepository {
  return {
    async saveReport(record) {
      const { error } = await client.from("reports").insert({
        id: record.id,
        workload_json: record.workload,
        results_json: record.report,
        assumptions_json: record.assumptions,
        prices_version: record.pricesVersion,
        monthly_savings_usd: record.monthlySavingsUsd,
        created_at: record.createdAtIso,
      });
      if (error) {
        throw new Error(`Supabase saveReport failed: ${error.message}`);
      }
    },

    async getReportById(id) {
      const { data, error } = await client
        .from("reports")
        .select(
          "id, workload_json, results_json, assumptions_json, prices_version, monthly_savings_usd, created_at"
        )
        .eq("id", id)
        .maybeSingle();
      if (error) {
        throw new Error(`Supabase getReportById failed: ${error.message}`);
      }
      if (!data) return null;
      return {
        id: data.id as string,
        workload: data.workload_json as StoredReportRecord["workload"],
        report: data.results_json as StoredReportRecord["report"],
        assumptions: data.assumptions_json as StoredReportRecord["assumptions"],
        pricesVersion: data.prices_version as string,
        monthlySavingsUsd: Number(data.monthly_savings_usd),
        createdAtIso: data.created_at as string,
      };
    },

    async upsertLead(input) {
      const { data: existing } = await client
        .from("leads")
        .select("id")
        .eq("report_id", input.reportId)
        .eq("email", input.email)
        .maybeSingle();

      const { data, error } = await client
        .from("leads")
        .upsert(
          {
            report_id: input.reportId,
            email: input.email,
            company: input.company || null,
            role: input.role || null,
            spend_band: input.spendBand ?? null,
            lead_type: input.leadType,
            consent: input.consent,
          },
          { onConflict: "report_id,email" }
        )
        .select(
          "id, report_id, email, company, role, spend_band, lead_type, consent, unsubscribed, last_alerted_version, created_at"
        )
        .single();

      if (error || !data) {
        throw new Error(`Supabase upsertLead failed: ${error?.message ?? "unknown"}`);
      }

      return {
        deduplicated: Boolean(existing),
        lead: {
          id: data.id as string,
          reportId: data.report_id as string,
          email: data.email as string,
          company: (data.company as string | null) ?? null,
          role: (data.role as string | null) ?? null,
          spendBand: (data.spend_band as string | null) ?? null,
          leadType: data.lead_type as StoredLeadRecord["leadType"],
          consent: Boolean(data.consent),
          unsubscribed: Boolean(data.unsubscribed),
          lastAlertedVersion: (data.last_alerted_version as string | null) ?? null,
          createdAtIso: data.created_at as string,
        },
      };
    },

    async listPriceAlertSubscribers(currentCatalogVersion) {
      const { data, error } = await client
        .from("leads")
        .select(
          "id, report_id, email, company, role, spend_band, lead_type, consent, unsubscribed, last_alerted_version, created_at, reports!inner(id, workload_json, results_json, assumptions_json, prices_version, monthly_savings_usd, created_at)"
        )
        .eq("lead_type", "price_alert")
        .eq("unsubscribed", false)
        .or(
          `last_alerted_version.is.null,last_alerted_version.neq.${currentCatalogVersion}`
        )
        .limit(100);

      if (error || !data) return [];

      return data.map((row) => {
        const rawReport = Array.isArray(row.reports)
          ? row.reports[0]
          : row.reports;
        const r = rawReport as Record<string, unknown>;
        return {
          lead: {
            id: row.id as string,
            reportId: row.report_id as string,
            email: row.email as string,
            company: (row.company as string | null) ?? null,
            role: (row.role as string | null) ?? null,
            spendBand: (row.spend_band as string | null) ?? null,
            leadType: row.lead_type as StoredLeadRecord["leadType"],
            consent: Boolean(row.consent),
            unsubscribed: Boolean(row.unsubscribed),
            lastAlertedVersion:
              (row.last_alerted_version as string | null) ?? null,
            createdAtIso: row.created_at as string,
          },
          report: {
            id: r.id as string,
            workload: r.workload_json as StoredReportRecord["workload"],
            report: r.results_json as StoredReportRecord["report"],
            assumptions: r.assumptions_json as StoredReportRecord["assumptions"],
            pricesVersion: r.prices_version as string,
            monthlySavingsUsd: Number(r.monthly_savings_usd),
            createdAtIso: r.created_at as string,
          },
        };
      });
    },

    async markLeadAlerted(leadId, catalogVersion) {
      await client
        .from("leads")
        .update({ last_alerted_version: catalogVersion })
        .eq("id", leadId);
    },

    async unsubscribeByToken(leadId) {
      const { data, error } = await client
        .from("leads")
        .update({ unsubscribed: true })
        .eq("id", leadId)
        .select("id");
      return !error && Array.isArray(data) && data.length > 0;
    },
  };
}

// Local JSON file fallback ONLY when ALLOW_LOCAL_DEV_FALLBACK=true or NODE_ENV=test
interface LocalStoreFile {
  reports: Record<string, StoredReportRecord>;
  leads: StoredLeadRecord[];
}

function getLocalStorePath(): string {
  return path.join(process.cwd(), ".local-data", "store.json");
}

async function readLocalStore(): Promise<LocalStoreFile> {
  const filePath = getLocalStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as LocalStoreFile;
    return {
      reports: parsed.reports ?? {},
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
    };
  } catch {
    return { reports: {}, leads: [] };
  }
}

async function writeLocalStore(data: LocalStoreFile): Promise<void> {
  const filePath = getLocalStorePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

export function createLocalFileRepository(): ReportLeadRepository {
  return {
    async saveReport(record) {
      const db = await readLocalStore();
      db.reports[record.id] = record;
      await writeLocalStore(db);
    },

    async getReportById(id) {
      const db = await readLocalStore();
      return db.reports[id] ?? null;
    },

    async upsertLead(input) {
      const db = await readLocalStore();
      const idx = db.leads.findIndex(
        (l) => l.reportId === input.reportId && l.email === input.email
      );
      if (idx >= 0) {
        const updated: StoredLeadRecord = {
          ...db.leads[idx],
          company: input.company || db.leads[idx].company,
          role: input.role || db.leads[idx].role,
          spendBand: input.spendBand ?? db.leads[idx].spendBand,
          leadType: input.leadType,
          consent: input.consent,
        };
        db.leads[idx] = updated;
        await writeLocalStore(db);
        return { lead: updated, deduplicated: true };
      }
      const created: StoredLeadRecord = {
        id: crypto.randomUUID(),
        reportId: input.reportId,
        email: input.email,
        company: input.company || null,
        role: input.role || null,
        spendBand: input.spendBand ?? null,
        leadType: input.leadType,
        consent: input.consent,
        unsubscribed: false,
        lastAlertedVersion: null,
        createdAtIso: new Date().toISOString(),
      };
      db.leads.push(created);
      await writeLocalStore(db);
      return { lead: created, deduplicated: false };
    },

    async listPriceAlertSubscribers(currentCatalogVersion) {
      const db = await readLocalStore();
      return db.leads
        .filter(
          (l) =>
            l.leadType === "price_alert" &&
            !l.unsubscribed &&
            l.lastAlertedVersion !== currentCatalogVersion &&
            Boolean(db.reports[l.reportId])
        )
        .map((lead) => ({
          lead,
          report: db.reports[lead.reportId],
        }));
    },

    async markLeadAlerted(leadId, catalogVersion) {
      const db = await readLocalStore();
      const found = db.leads.find((l) => l.id === leadId);
      if (found) {
        found.lastAlertedVersion = catalogVersion;
        await writeLocalStore(db);
      }
    },

    async unsubscribeByToken(leadId) {
      const db = await readLocalStore();
      const found = db.leads.find((l) => l.id === leadId);
      if (!found) return false;
      found.unsubscribed = true;
      await writeLocalStore(db);
      return true;
    },
  };
}

export function getRepository(): ReportLeadRepository {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    return createSupabaseRepository(supabase);
  }
  if (
    process.env.ALLOW_LOCAL_DEV_FALLBACK === "true" ||
    process.env.NODE_ENV !== "production"
  ) {
    return createLocalFileRepository();
  }
  throw new Error(
    "Database not configured: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required."
  );
}
