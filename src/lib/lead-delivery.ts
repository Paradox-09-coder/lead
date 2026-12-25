import { Connection } from "@/models/Connection";
import {
  Integration,
  type FieldMappingEntry,
  type HiddenFieldEntry,
  type IntegrationDocument,
} from "@/models/Integration";
import { Lead, type LeadDocument } from "@/models/Lead";
import { User } from "@/models/User";
import { canDeliverLeads } from "@/lib/subscription";
import { uz } from "@/i18n/dict/uz";
import { pushLeadToCrm, type CrmLeadMeta, type LeadFields } from "@/lib/crm-push";
import { FACEBOOK_GRAPH_VERSION } from "@/lib/facebook-oauth";
import type { CrmEntity } from "@/lib/crm-entity";
import { loadOptionLabels, translateChoiceAnswers, type OptionLabels } from "@/lib/facebook-form-options";
import { buildFacebookUtm, fetchLeadAdInfo } from "@/lib/facebook-ad-info";

export interface FacebookFieldDatum {
  name: string;
  values?: string[];
}

export interface LeadgenChangeValue {
  form_id: string;
  leadgen_id: string;
  page_id: string;
}

export function extractFields(fieldData: FacebookFieldDatum[]): LeadFields {
  const byName = new Map<string, string>();
  for (const item of fieldData) {
    const value = item.values?.[0];
    if (value) byName.set(item.name.toLowerCase(), value);
  }

  const fields: LeadFields = {};
  const fullName = byName.get("full_name");
  const combined = [byName.get("first_name"), byName.get("last_name")].filter(Boolean).join(" ");
  fields.name = fullName ?? (combined || undefined);
  for (const [key, value] of byName) {
    if (!fields.email && key.includes("email")) fields.email = value;
    if (!fields.phone && key.includes("phone")) fields.phone = value;
  }
  return fields;
}

const UTM_KEYS = ["source", "medium", "campaign", "content", "term"] as const;

// Bitrix24 refuses a card title longer than 255 characters.
const MAX_TITLE = 255;

// What an integration decides about the lead it delivers, besides where it goes.
export interface IntegrationDeliveryOptions {
  // Bitrix24: create a deal (with a contact) instead of a lead card. Lead when absent.
  entity?: CrmEntity;
  fieldMapping?: FieldMappingEntry[];
  // Bitrix24 lead source (SOURCE_ID); Facebook's own source when absent.
  sourceId?: string;
  hiddenFields?: HiddenFieldEntry[];
  // The form's multiple-choice option labels, so "21-30" is sent instead of its key "uyga_". Looked up from Facebook
  // when absent.
  optionLabels?: OptionLabels;
}

// The delivery settings stored on an integration.
export function integrationDeliveryOptions(integration: IntegrationDocument): IntegrationDeliveryOptions {
  return {
    entity: integration.entityType,
    fieldMapping: integration.fieldMapping,
    sourceId: integration.sourceId,
    hiddenFields: integration.hiddenFields,
  };
}

function crmLeadMeta(lead: LeadDocument, options: IntegrationDeliveryOptions): CrmLeadMeta {
  const name = lead.fields?.name;
  if (lead.source === "form") {
    const formName = lead.webFormName ?? "Veb-forma";
    const utm = lead.utm;
    const utmLine = utm
      ? UTM_KEYS.filter((key) => utm[key])
          .map((key) => `utm_${key}=${utm[key]}`)
          .join(", ")
      : "";
    return {
      title: name ? `${formName} — ${name}` : formName,
      sourceId: "WEB",
      sourceDescription: [`LeadSync veb-forma: ${formName}`, utmLine].filter(Boolean).join("\n"),
      utm,
    };
  }
  if (lead.source === "api") {
    return { title: name ? `API lead — ${name}` : "API lead", sourceId: "OTHER" };
  }
  // The card is named after the Facebook form (like web forms are), with the person's name after it.
  const formLabel = lead.formName || "Facebook lead";
  return {
    title: (name ? `${formLabel} — ${name}` : formLabel).slice(0, MAX_TITLE),
    entity: options.entity,
    sourceId: options.sourceId || "FACEBOOK",
    sourceDescription: lead.formName ? `LeadSync Facebook forma: ${lead.formName}` : undefined,
    // UTM tags are always filled in, never asked for: campaign / ad set / ad from Facebook, source / medium from the form.
    utm: buildFacebookUtm(
      lead.adInfo,
      Array.isArray(lead.rawFieldData) ? (lead.rawFieldData as FacebookFieldDatum[]) : undefined,
      lead.formName,
    ),
    fieldMapping: options.fieldMapping,
    answers: Array.isArray(lead.rawFieldData)
      ? translateChoiceAnswers(lead.rawFieldData as FacebookFieldDatum[], options.optionLabels ?? {})
      : undefined,
    hiddenFields: options.hiddenFields,
  };
}

// The form and Page token a Facebook lead is read with; null for any other source or when they cannot be found.
async function facebookLeadContext(lead: LeadDocument): Promise<{ formId: string; token: string } | null> {
  if (lead.source !== "facebook" || !lead.integration) return null;
  const integration = await Integration.findById(lead.integration).select("facebookConnection formId");
  if (!integration) return null;
  const facebookConnection = await Connection.findById(integration.facebookConnection).select("+pageAccessToken");
  return facebookConnection?.pageAccessToken ? { formId: integration.formId, token: facebookConnection.pageAccessToken } : null;
}

// The option labels of the Facebook form a lead came from, for translating its choice answers. Empty for any other
// source, and when the form or its Facebook connection cannot be found or reached: the answers then go as they are.
async function facebookOptionLabels(lead: LeadDocument): Promise<OptionLabels> {
  const context = await facebookLeadContext(lead);
  return context ? loadOptionLabels(context.formId, context.token) : {};
}

// A Facebook lead's campaign / ad set / ad go into its UTM tags. They are stored with the lead when the sync imports it;
// any other lead (webhook, an earlier retry, one stored before this existed) asks Facebook now. Never fails the delivery.
async function ensureAdInfo(lead: LeadDocument): Promise<void> {
  if (lead.source !== "facebook" || !lead.leadgenId || lead.adInfo?.campaign || lead.adInfo?.ad) return;
  const context = await facebookLeadContext(lead);
  if (!context) return;
  const info = await fetchLeadAdInfo(lead.leadgenId, context.token);
  if (info) lead.adInfo = info;
}

// Sends a stored lead to its CRM connection and records the outcome on the lead.
// With `duplicateCheck`, a lead the CRM already has (same phone/email) is
// linked to that card instead of creating a second one.
export async function deliverLeadToCrm(
  lead: LeadDocument,
  options: IntegrationDeliveryOptions & { duplicateCheck?: boolean } = {},
): Promise<LeadDocument> {
  if (!lead.targetConnection) {
    lead.status = "saved";
    await lead.save();
    return lead;
  }

  // No running subscription (never given, or expired) stops CRM delivery. The lead is still stored (as failed), so it can be resent once the
  // subscription is renewed.
  const owner = await User.findById(lead.user).select("role subscriptionEndsAt").lean();
  if (owner && !canDeliverLeads(owner)) {
    lead.status = "failed";
    lead.errorMessage = uz.subscription.blockedLead;
    await lead.save();
    return lead;
  }

  const connection = await Connection.findById(lead.targetConnection).select("+webhookUrl +jwtToken");
  try {
    if (!connection) throw new Error("CRM ulanishi topilmadi (o'chirilgan bo'lishi mumkin)");
    const optionLabels = options.optionLabels ?? (await facebookOptionLabels(lead));
    await ensureAdInfo(lead);
    const result = await pushLeadToCrm(connection, lead.fields, lead.stageId, crmLeadMeta(lead, { ...options, optionLabels }), options);
    lead.crmLeadId = result.id;
    lead.crmEntity = result.entity;
    lead.crmDuplicate = result.duplicate || undefined;
    lead.status = "success";
    lead.errorMessage = undefined;
  } catch (error) {
    lead.status = "failed";
    lead.errorMessage = error instanceof Error ? error.message : String(error);
  }
  await lead.save();
  return lead;
}

export async function fetchFacebookLead(leadgenId: string, pageAccessToken: string): Promise<FacebookFieldDatum[]> {
  const url = new URL(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/${leadgenId}`);
  url.searchParams.set("access_token", pageAccessToken);
  const response = await fetch(url);
  const body = (await response.json()) as { field_data?: FacebookFieldDatum[]; error?: { message: string } };
  if (!response.ok) {
    throw new Error(body.error?.message ?? "Facebook'dan lid ma'lumoti olinmadi");
  }
  return body.field_data ?? [];
}

// A page+form pair can have several integrations (e.g. a stale one pointing at
// connections that were since deleted). Pick the newest one whose Facebook and
// CRM connections still exist; fall back to the newest active one so the
// failure is recorded against something.
async function findIntegration(pageId: string, formId: string): Promise<IntegrationDocument | null> {
  const candidates = await Integration.find({ pageId, formId, status: "active" }).sort({ createdAt: -1 });
  for (const candidate of candidates) {
    const [facebookConnection, crmConnection] = await Promise.all([
      Connection.exists({ _id: candidate.facebookConnection }),
      Connection.exists({ _id: candidate.targetConnection }),
    ]);
    if (facebookConnection && crmConnection) return candidate;
  }
  return candidates[0] ?? null;
}

// Handles one Facebook `leadgen` webhook event: finds the matching integration,
// downloads the lead, stores it and pushes it to the CRM. Every lead is stored,
// including failures, so it shows up in "Lid tempi" and can be retried.
export async function processFacebookLead(value: LeadgenChangeValue): Promise<void> {
  const existing = await Lead.findOne({ leadgenId: value.leadgen_id });
  if (existing && existing.status !== "failed") return;

  const integration = await findIntegration(value.page_id, value.form_id);
  if (!integration) {
    console.warn(
      "[facebook-webhook] no active integration for page/form",
      value.page_id,
      value.form_id,
      value.leadgen_id,
    );
    return;
  }

  const lead =
    existing ??
    new Lead({
      user: integration.user,
      source: "facebook",
      leadgenId: value.leadgen_id,
      pageId: value.page_id,
      formId: value.form_id,
    });
  // A re-processed failed lead follows the integration as it is now.
  lead.integration = integration._id;
  lead.targetConnection = integration.targetConnection;
  lead.stageId = integration.stageId;
  lead.formName = integration.formName;

  try {
    const facebookConnection = await Connection.findById(integration.facebookConnection).select(
      "+pageAccessToken",
    );
    if (!facebookConnection?.pageAccessToken) throw new Error("Facebook ulanishi topilmadi");

    const fieldData = await fetchFacebookLead(value.leadgen_id, facebookConnection.pageAccessToken);
    lead.rawFieldData = fieldData;
    lead.fields = extractFields(fieldData);
  } catch (error) {
    lead.status = "failed";
    lead.errorMessage = error instanceof Error ? error.message : String(error);
    await lead.save();
    return;
  }

  // Store before pushing: if a sync (or a redelivered webhook) already claimed
  // this leadgenId, the unique index stops a second CRM push.
  try {
    await lead.save();
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return;
    throw error;
  }
  await deliverLeadToCrm(lead, {
    duplicateCheck: integration.duplicateCheck,
    ...integrationDeliveryOptions(integration),
  });
}

// Re-attempts delivery of a failed lead. A Facebook lead whose answers were
// never downloaded is fetched again first.
export async function retryLead(lead: LeadDocument): Promise<LeadDocument> {
  lead.retryCount += 1;

  const hasFields = Boolean(lead.fields?.name || lead.fields?.phone || lead.fields?.email);
  let deliveryOptions: IntegrationDeliveryOptions = {};
  if (lead.source === "facebook" && lead.pageId && lead.formId) {
    const current = await findIntegration(lead.pageId, lead.formId);
    if (current) {
      lead.integration = current._id;
      lead.targetConnection = current.targetConnection;
      lead.stageId = current.stageId;
      lead.formName = current.formName;
      deliveryOptions = integrationDeliveryOptions(current);
    }
  }
  if (!hasFields && lead.source === "facebook" && lead.leadgenId && lead.integration) {
    try {
      const integration = await Integration.findById(lead.integration);
      const facebookConnection = integration
        ? await Connection.findById(integration.facebookConnection).select("+pageAccessToken")
        : null;
      if (!facebookConnection?.pageAccessToken) throw new Error("Facebook ulanishi topilmadi");

      const fieldData = await fetchFacebookLead(lead.leadgenId, facebookConnection.pageAccessToken);
      lead.rawFieldData = fieldData;
      lead.fields = extractFields(fieldData);
    } catch (error) {
      lead.status = "failed";
      lead.errorMessage = error instanceof Error ? error.message : String(error);
      await lead.save();
      return lead;
    }
  }

  return deliverLeadToCrm(lead, deliveryOptions);
}
