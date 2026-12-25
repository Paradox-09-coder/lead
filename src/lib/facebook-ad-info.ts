import type { LeadAdInfo, LeadUtm } from "@/models/Lead";
import { FACEBOOK_GRAPH_VERSION } from "@/lib/facebook-oauth";

// A Facebook lead knows which ad it came from. The lead's own field_data only holds the form answers, so the campaign,
// ad set and ad names are separate fields of the lead (`campaign_name`, `adset_name`, `ad_name`, `platform`). Ads
// Manager's "URL parameters" never reach a lead-form lead: nobody clicks through to a website, the form is filled in
// inside Facebook. These fields are the only place the creative's names are available.

export const AD_INFO_FIELDS = "ad_name,adset_name,campaign_name,platform";

interface GraphAdFields {
  ad_name?: string;
  adset_name?: string;
  campaign_name?: string;
  platform?: string;
}

interface AnswerLike {
  name: string;
  values?: string[];
}

function clean(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

// The ad details out of a Graph response (a lead node, or one item of a form's leads list). Undefined when Facebook
// gave none of them, as for a test lead or an organic one.
export function parseAdInfo(raw: GraphAdFields): LeadAdInfo | undefined {
  const info: LeadAdInfo = {
    campaign: clean(raw.campaign_name),
    adset: clean(raw.adset_name),
    ad: clean(raw.ad_name),
    platform: clean(raw.platform),
  };
  return info.campaign || info.adset || info.ad || info.platform ? info : undefined;
}

// Reads one lead's ad details. Never throws: a Page token without the ads permission, or Facebook being slow, must not
// stop the lead from reaching the CRM; its UTM tags then fall back to the form-level values.
export async function fetchLeadAdInfo(leadgenId: string, pageAccessToken: string): Promise<LeadAdInfo | undefined> {
  try {
    const url = new URL(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/${leadgenId}`);
    url.searchParams.set("fields", AD_INFO_FIELDS);
    url.searchParams.set("access_token", pageAccessToken);
    const response = await fetch(url);
    const body = (await response.json()) as GraphAdFields & { error?: { message: string } };
    if (!response.ok || body.error) throw new Error(body.error?.message ?? `Facebook HTTP ${response.status}`);
    return parseAdInfo(body);
  } catch (error) {
    console.warn("[facebook-ad-info] could not read the lead's ad details:", error instanceof Error ? error.message : error);
    return undefined;
  }
}

// Facebook's `platform` codes, spelled the way a UTM source is written.
const PLATFORM_NAMES: Record<string, string> = {
  ig: "instagram",
  fb: "facebook",
  an: "audience_network",
  msg: "messenger",
};

function answer(answers: AnswerLike[] | undefined, key: string): string | undefined {
  const found = answers?.find((item) => item.name.toLowerCase() === key);
  return clean(found?.values?.find((value) => clean(value)));
}

// The UTM tags written to the CRM card of a Facebook lead:
//   utm_campaign = the campaign, utm_term = the ad set, utm_content = the ad (as in the ad's own URL parameters
//   `utm_term={{adset.name}}&utm_content={{ad.name}}`).
//   utm_source / utm_medium = what the form itself carries in its `utm_source` / `utm_medium` answers (e.g. "instagram"
//   / "pay_per_lead"); a form without them gets the lead's platform and "lead_ads".
// Without ad details the content falls back to the form name and campaign / term stay empty.
export function buildFacebookUtm(info: LeadAdInfo | undefined, answers: AnswerLike[] | undefined, formName?: string): LeadUtm {
  return {
    source: answer(answers, "utm_source") ?? (info?.platform ? PLATFORM_NAMES[info.platform] : undefined) ?? "facebook",
    medium: answer(answers, "utm_medium") ?? "lead_ads",
    campaign: info?.campaign,
    content: info?.ad ?? formName,
    term: info?.adset,
  };
}
