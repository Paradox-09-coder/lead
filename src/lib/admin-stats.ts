import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Lead } from "@/models/Lead";
import { Connection } from "@/models/Connection";

export interface AdminClientRow {
  id: string;
  fullName: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date;
  leadsCount: number;
  connectionsCount: number;
}

// Admin-only overview: every registered account plus how many leads and CRM
// connections each one has. Two aggregation queries (grouped by user) are
// cheaper than N+1 counts per client.
export async function getAdminClientsOverview(): Promise<AdminClientRow[]> {
  await connectDB();

  const [users, leadCounts, connectionCounts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Lead.aggregate([{ $group: { _id: "$user", count: { $sum: 1 } } }]),
    Connection.aggregate([{ $group: { _id: "$user", count: { $sum: 1 } } }]),
  ]);

  const leadsByUser = new Map(leadCounts.map((row) => [String(row._id), row.count as number]));
  const connectionsByUser = new Map(connectionCounts.map((row) => [String(row._id), row.count as number]));

  return users.map((user) => {
    const id = String(user._id);
    return {
      id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      leadsCount: leadsByUser.get(id) ?? 0,
      connectionsCount: connectionsByUser.get(id) ?? 0,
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
  stats: { total: number; success: number; failed: number; connections: number };
}

// Full drill-down for one client: their own leads (most recent first, capped)
// and CRM connections, for the admin detail page.
export async function getAdminClientDetail(userId: string): Promise<AdminClientDetail | null> {
  await connectDB();

  const user = await User.findById(userId).lean();
  if (!user) return null;

  const [leads, connections] = await Promise.all([
    Lead.find({ user: userId }).sort({ createdAt: -1 }).limit(200).lean(),
    Connection.find({ user: userId }).sort({ createdAt: -1 }).lean(),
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
    stats: { total: leads.length, success, failed, connections: connections.length },
  };
}
