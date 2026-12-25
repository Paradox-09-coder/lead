import { Connection, type ConnectionDocument } from "@/models/Connection";
import { Integration, type IntegrationDocument } from "@/models/Integration";
import { Lead } from "@/models/Lead";
import { User } from "@/models/User";
import { canDeliverLeads } from "@/lib/subscription";
import { FACEBOOK_GRAPH_VERSION } from "@/lib/facebook-oauth";
import { AD_INFO_FIELDS, parseAdInfo } from "@/lib/facebook-ad-info";
import {
  deliverLeadToCrm,
  extractFields,
  integrationDeliveryOptions,
  type FacebookFieldDatum,
} from "@/lib/lead-delivery";

// Pulls leads straight from each active integration's Facebook form
// (GET /{form-id}/leads) and stores the ones LeadSync never received. This is
// the safety net for webhooks that never arrive — app not Live, Page not
// subscribed, Leads Access Manager blocking the app — and it reports exactly
// which of those Facebook complains about.

interface GraphLead {
  id: string;
  created_time: string;
  field_data?: FacebookFieldDatum[];
  ad_name?: string;
  adset_name?: string;
  campaign_name?: string;
  platform?: string;
}

interface GraphPage<T> {
  data?: T[];
  paging?: { next?: string };
  error?: { message: string };
}

export interface SyncProblem {
  scope: string; // Page or form name the problem belongs to
  message: string;
}

export interface SyncResult {
  checkedForms: number;
  imported: number;
  // Leads that had been stored earlier but never reached the CRM (stuck or failed) and were delivered again.
  retried: number;
  problems: SyncProblem[];
}

// A form's leads come newest first, so a cap here would leave the OLDEST missing leads out of every sync for good
// (with a cap of 500, a form that is 600 leads behind never gets its oldest 100). 100 × 100 = 10 000 is a
// safety stop, not a working limit.
const MAX_PAGES_PER_FORM = 100;

// A lead is stored before it is pushed to the CRM, so a restart in between leaves it "pending" for good.
const STUCK_PENDING_MS = 10 * 60 * 1000;
// Failed leads are tried again automatically this many times (manual retries count too); mostly they are network blips.
const MAX_AUTO_RETRIES = 3;
const MAX_REDELIVERIES_PER_FORM = 50;

async function graphJson<T>(url: URL, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = (await response.json().catch(() => ({}))) as T & { error?: { message: string } };
  if (!response.ok || body.error) {
    throw new Error(body.error?.message ?? `Facebook HTTP ${response.status}`);
  }
  return body;
}

// (Re)subscribes the Page to this app's `leadgen` webhook. Idempotent, and the
// only way to find out whether Facebook will actually send us webhooks.
export async function subscribePageToLeadgen(pageId: string, pageAccessToken: string): Promise<void> {
  const url = new URL(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/${pageId}/subscribed_apps`);
  url.searchParams.set("subscribed_fields", "leadgen");
  url.searchParams.set("access_token", pageAccessToken);
  const body = await graphJson<{ success?: boolean }>(url, { method: "POST" });
  if (!body.success) throw new Error("Sahifani leadgen webhook'iga obuna qilib bo'lmadi");
}

const LEAD_FIELDS = "id,created_time,field_data";

// The form's leads together with their ad details. If Facebook refuses the extra fields (a Page token without the ads
// permission) the list is read again without them: the leads themselves matter more, and each one asks for its ad
// details when it is delivered.
async function fetchFormLeads(formId: string, since: Date, pageAccessToken: string): Promise<GraphLead[]> {
  try {
    return await fetchFormLeadsWith(`${LEAD_FIELDS},${AD_INFO_FIELDS}`, formId, since, pageAccessToken);
  } catch {
    return fetchFormLeadsWith(LEAD_FIELDS, formId, since, pageAccessToken);
  }
}

async function fetchFormLeadsWith(fields: string, formId: string, since: Date, pageAccessToken: string): Promise<GraphLead[]> {
  const first = new URL(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/${formId}/leads`);
  first.searchParams.set("fields", fields);
  first.searchParams.set("limit", "100");
  first.searchParams.set(
    "filtering",
    JSON.stringify([
      { field: "time_created", operator: "GREATER_THAN", value: Math.floor(since.getTime() / 1000) },
    ]),
  );
  first.searchParams.set("access_token", pageAccessToken);

  const leads: GraphLead[] = [];
  let next: URL | null = first;
  for (let page = 0; next && page < MAX_PAGES_PER_FORM; page++) {
    const body: GraphPage<GraphLead> = await graphJson<GraphPage<GraphLead>>(next);
    leads.push(...(body.data ?? []));
    next = body.paging?.next ? new URL(body.paging.next) : null;
  }
  return leads;
}

async function importFormLeads(
  integration: IntegrationDocument,
  facebookConnection: ConnectionDocument,
): Promise<number> {
  // Leads submitted before the integration existed were never ours to deliver.
  const graphLeads = await fetchFormLeads(
    integration.formId,
    integration.createdAt,
    facebookConnection.pageAccessToken!,
  );
  if (graphLeads.length === 0) return 0;

  const known = new Set(
    (await Lead.find({ leadgenId: { $in: graphLeads.map((l) => l.id) } }).select("leadgenId")).map(
      (l) => l.leadgenId,
    ),
  );

  let imported = 0;
  for (const graphLead of graphLeads) {
    if (known.has(graphLead.id)) continue;
    const fieldData = graphLead.field_data ?? [];
    const lead = new Lead({
      user: integration.user,
      source: "facebook",
      leadgenId: graphLead.id,
      integration: integration._id,
      targetConnection: integration.targetConnection,
      stageId: integration.stageId,
      pageId: integration.pageId,
      formId: integration.formId,
      formName: integration.formName,
      rawFieldData: fieldData,
      fields: extractFields(fieldData),
      adInfo: parseAdInfo(graphLead),
      createdAt: new Date(graphLead.created_time),
    });
    // Store first: the unique leadgenId makes this the claim on the lead, so a
    // webhook arriving at the same moment can't push it to the CRM twice.
    try {
      await lead.save();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) continue;
      throw error;
    }
    // A missed webhook may still have reached the CRM some other way (e.g. the
    // CRM's own Facebook connector), so always match before creating.
    await deliverLeadToCrm(lead, { duplicateCheck: true, ...integrationDeliveryOptions(integration) });
    imported++;
  }
  return imported;
}

// Removes this app's `leadgen` webhook subscription from a Page (for accounts that opted out of webhooks).
export async function unsubscribePageFromLeadgen(pageId: string, pageAccessToken: string): Promise<void> {
  const url = new URL(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/${pageId}/subscribed_apps`);
  url.searchParams.set("access_token", pageAccessToken);
  const body = await graphJson<{ success?: boolean }>(url, { method: "DELETE" });
  if (!body.success) throw new Error("Sahifani leadgen webhook'idan chiqarib bo'lmadi");
}

// Delivers again the Facebook leads of one integration that were stored but never made it to the CRM: "pending" for
// longer than a delivery can take, or "failed" fewer than MAX_AUTO_RETRIES times. The duplicate check is on, as it is
// for imports, because a failed push may have reached the CRM before the connection broke.
async function redeliverUndelivered(integration: IntegrationDocument): Promise<number> {
  // While the subscription is expired every attempt is refused; waiting keeps the retries for after it is renewed.
  const owner = await User.findById(integration.user).select("role subscriptionEndsAt").lean();
  if (owner && !canDeliverLeads(owner)) return 0;

  const stuck = await Lead.find({
    integration: integration._id,
    source: "facebook",
    rawFieldData: { $exists: true },
    $or: [
      { status: "pending", updatedAt: { $lt: new Date(Date.now() - STUCK_PENDING_MS) } },
      { status: "failed", retryCount: { $lt: MAX_AUTO_RETRIES } },
    ],
  })
    .sort({ createdAt: 1 })
    .limit(MAX_REDELIVERIES_PER_FORM);

  for (const lead of stuck) {
    lead.retryCount += 1;
    // Follow the integration as it is now, like a manual retry does.
    lead.targetConnection = integration.targetConnection;
    lead.stageId = integration.stageId;
    lead.formName = integration.formName;
    await deliverLeadToCrm(lead, { duplicateCheck: true, ...integrationDeliveryOptions(integration) });
  }
  return stuck.length;
}

export interface SyncOptions {
  // Re-subscribe each Page to the `leadgen` webhook (what the manual sync has always done). The background sync
  // leaves the subscription alone.
  resubscribe?: boolean;
}

export async function syncFacebookLeads(userId: string, options: SyncOptions = {}): Promise<SyncResult> {
  // An account that opted out of webhooks never has its Pages subscribed again.
  const owner = await User.findById(userId).select("skipFacebookWebhook");
  const resubscribe = (options.resubscribe ?? true) && !owner?.skipFacebookWebhook;
  const integrations = await Integration.find({ user: userId, status: "active" });
  const result: SyncResult = { checkedForms: 0, imported: 0, retried: 0, problems: [] };
  if (integrations.length === 0) return result;

  const connectionIds = [...new Set(integrations.map((i) => i.facebookConnection.toString()))];
  const connections = await Connection.find({ _id: { $in: connectionIds }, user: userId }).select(
    "+pageAccessToken",
  );
  const connectionById = new Map(connections.map((c) => [c._id.toString(), c]));

  for (const connection of resubscribe ? connections : []) {
    if (!connection.pageId || !connection.pageAccessToken) continue;
    try {
      await subscribePageToLeadgen(connection.pageId, connection.pageAccessToken);
    } catch (error) {
      result.problems.push({
        scope: connection.label,
        message: `Webhook obunasi: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  for (const integration of integrations) {
    const connection = connectionById.get(integration.facebookConnection.toString());
    if (!connection?.pageAccessToken) {
      result.problems.push({ scope: integration.formName, message: "Facebook ulanishi topilmadi" });
      continue;
    }
    try {
      result.imported += await importFormLeads(integration, connection);
      result.retried += await redeliverUndelivered(integration);
      result.checkedForms++;
    } catch (error) {
      result.problems.push({
        scope: integration.formName,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return result;
}
