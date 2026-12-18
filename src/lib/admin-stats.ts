import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Lead } from "@/models/Lead";
import { Connection } from "@/models/Connection";
import { WebForm } from "@/models/WebForm";

export interface AdminClientRow {
  id: string;
  fullName: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date;
  subscriptionEndsAt: Date | null;
  leadsCount: number;
  formsCount: number;
  bitrixCount: number;
  amoCount: number;
}

// Admin-only overview: every registered account plus how many leads, web
// forms and CRM connections (split by platform) each one has. Aggregation
// queries grouped by user are cheaper than N+1 counts per client.
export async function getAdminClientsOverview(): Promise<AdminClientRow[]> {
  await connectDB();

  const [users, leadCounts, formCounts, connectionsByPlatform] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Lead.aggregate([{ $group: { _id: "$user", count: { $sum: 1 } } }]),
    WebForm.aggregate([{ $group: { _id: "$user", count: { $sum: 1 } } }]),
    Connection.aggregate([{ $group: { _id: { user: "$user", platform: "$platform" }, count: { $sum: 1 } } }]),
  ]);

  const leadsByUser = new Map(leadCounts.map((row) => [String(row._id), row.count as number]));
  const formsByUser = new Map(formCounts.map((row) => [String(row._id), row.count as number]));

  const bitrixByUser = new Map<string, number>();
  const amoByUser = new Map<string, number>();
  for (const row of connectionsByPlatform) {
    const userId = String(row._id.user);
    if (row._id.platform === "bitrix24") bitrixByUser.set(userId, row.count as number);
    if (row._id.platform === "amocrm") amoByUser.set(userId, row.count as number);
  }

  return users.map((user) => {
    const id = String(user._id);
    return {
      id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      subscriptionEndsAt: user.subscriptionEndsAt ?? null,
      leadsCount: leadsByUser.get(id) ?? 0,
      formsCount: formsByUser.get(id) ?? 0,
      bitrixCount: bitrixByUser.get(id) ?? 0,
      amoCount: amoByUser.get(id) ?? 0,
    };
  });
}

export interface AdminClientDetail {
  user: { id: string; fullName: string; email: string; role: "user" | "admin"; createdAt: Date };
  leads: {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    status: string;
    source: string;
    createdAt: Date;
  }[];
  connections: { id: string; platform: string; label: string; createdAt: Date }[];
  forms: { id: string; name: string; slug: string; createdAt: Date }[];
  stats: { total: number; success: number; failed: number; connections: number; forms: number };
}

// Full drill-down for one client: their own leads (most recent first, capped),
// CRM connections and web forms, for the admin detail page.
export async function getAdminClientDetail(userId: string): Promise<AdminClientDetail | null> {
  await connectDB();

  const user = await User.findById(userId).lean();
  if (!user) return null;

  const [leads, connections, forms] = await Promise.all([
    Lead.find({ user: userId }).sort({ createdAt: -1 }).limit(200).lean(),
    Connection.find({ user: userId }).sort({ createdAt: -1 }).lean(),
    WebForm.find({ user: userId }).sort({ createdAt: -1 }).lean(),
  ]);

  const success = leads.filter((lead) => lead.status === "success" || lead.status === "saved").length;
  const failed = leads.filter((lead) => lead.status === "failed").length;

  return {
    user: {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
    leads: leads.map((lead) => ({
      id: String(lead._id),
      name: lead.fields?.name || "",
      phone: lead.fields?.phone,
      email: lead.fields?.email,
      status: lead.status,
      source: lead.source,
      createdAt: lead.createdAt,
    })),
    connections: connections.map((conn) => ({
      id: String(conn._id),
      platform: conn.platform,
      label: conn.label,
      createdAt: conn.createdAt,
    })),
    forms: forms.map((form) => ({
      id: String(form._id),
      name: form.name,
      slug: form.slug,
      createdAt: form.createdAt,
    })),
    stats: { total: leads.length, success, failed, connections: connections.length, forms: forms.length },
  };
}
