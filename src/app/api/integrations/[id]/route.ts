import { NextResponse } from "next/server";
import { localizedJson } from "@/i18n/api";
import { connectDB } from "@/lib/mongodb";
import { Connection } from "@/models/Connection";
import { Integration } from "@/models/Integration";
import { getSessionUserId } from "@/lib/server-session";
import { requireServiceAccess } from "@/lib/service-access";
import { toErrorResponseBody } from "@/lib/api-error";
import {
  FieldMappingError,
  normalizeFieldMapping,
  normalizeHiddenFields,
  normalizeSourceId,
} from "@/lib/field-mapping";
import { parseCrmEntity } from "@/lib/crm-entity";

export const runtime = "nodejs";

// PATCH /api/integrations/<id> — rename, pause/resume, or change where leads go.
// The Facebook page/form is fixed once created; to change it, make a new integration.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) {
    return localizedJson({ message: "Avtorizatsiya talab qilinadi" }, { status: 401 });
  }
  const noAccess = await requireServiceAccess(userId);
  if (noAccess) return noAccess;

  try {
    const body = (await request.json()) as {
      name?: string;
      status?: string;
      targetConnectionId?: string;
      stageId?: string | null;
      entityType?: unknown;
      sourceId?: string | null;
      duplicateCheck?: boolean;
      fieldMapping?: unknown;
      hiddenFields?: unknown;
    };

    await connectDB();
    const integration = await Integration.findOne({ _id: id, user: userId });
    if (!integration) {
      return localizedJson({ message: "Integratsiya topilmadi" }, { status: 404 });
    }

    if (body.name !== undefined) {
      const name = body.name.trim();
      if (!name) return localizedJson({ message: "Nom bo'sh bo'lmasligi kerak" }, { status: 400 });
      integration.name = name.slice(0, 120);
    }
    if (body.status !== undefined) {
      if (body.status !== "active" && body.status !== "paused") {
        return localizedJson({ message: "Holat noto'g'ri" }, { status: 400 });
      }
      integration.status = body.status;
    }
    if (body.targetConnectionId !== undefined) {
      const target = await Connection.findOne({
        _id: body.targetConnectionId,
        user: userId,
        platform: { $in: ["bitrix24", "amocrm"] },
      });
      if (!target) return localizedJson({ message: "CRM ulanishi topilmadi" }, { status: 404 });
      // A mapping, a source and hidden fields all name things of one specific
      // CRM, so they cannot follow a change of CRM.
      if (target._id.toString() !== integration.targetConnection.toString()) {
        integration.fieldMapping = undefined;
        integration.sourceId = undefined;
        integration.hiddenFields = undefined;
      }
      integration.targetConnection = target._id;
      // Only Bitrix24 has deals; another CRM's card is always its "lead".
      if (target.platform !== "bitrix24") integration.entityType = "lead";
    }
    if (body.entityType !== undefined) {
      const entity = parseCrmEntity(body.entityType);
      if (entity === "deal") {
        const current = await Connection.findOne({ _id: integration.targetConnection, user: userId }).select("platform");
        if (current?.platform !== "bitrix24") {
          return localizedJson({ message: "Sdelka faqat Bitrix24 uchun" }, { status: 400 });
        }
      }
      // A stage, a field mapping and hidden fields all name things of one kind of card (a lead has statuses and
      // PHONE, a deal has pipeline stages and a contact), so they cannot follow a switch between the two.
      if (entity !== (integration.entityType ?? "lead")) {
        integration.entityType = entity;
        integration.stageId = undefined;
        integration.fieldMapping = undefined;
        integration.hiddenFields = undefined;
      }
    }
    if (body.fieldMapping !== undefined) {
      const target = await Connection.findOne({ _id: integration.targetConnection, user: userId }).select(
        "+webhookUrl +jwtToken",
      );
      if (body.fieldMapping === null || !Array.isArray(body.fieldMapping) || !target) {
        integration.fieldMapping = undefined;
      } else {
        try {
          integration.fieldMapping = await normalizeFieldMapping(target, body.fieldMapping, integration.entityType);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Maydonlar tekshirilmadi";
          return NextResponse.json({ message }, { status: error instanceof FieldMappingError ? 400 : 502 });
        }
      }
    }
    if (body.sourceId !== undefined || body.hiddenFields !== undefined) {
      const target = await Connection.findOne({ _id: integration.targetConnection, user: userId }).select(
        "+webhookUrl +jwtToken",
      );
      const isBitrix = target?.platform === "bitrix24";
      try {
        if (body.sourceId !== undefined) {
          integration.sourceId = isBitrix ? await normalizeSourceId(target.webhookUrl!, body.sourceId) : undefined;
        }
        if (body.hiddenFields !== undefined) {
          integration.hiddenFields =
            target && Array.isArray(body.hiddenFields) && body.hiddenFields.length > 0
              ? await normalizeHiddenFields(target, body.hiddenFields, integration.entityType)
              : undefined;
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Maydonlar tekshirilmadi";
        return NextResponse.json({ message }, { status: error instanceof FieldMappingError ? 400 : 502 });
      }
    }
    if (body.stageId !== undefined) integration.stageId = body.stageId || undefined;
    if (body.duplicateCheck !== undefined) integration.duplicateCheck = body.duplicateCheck;

    await integration.save();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const { message, status } = toErrorResponseBody(err);
    return localizedJson({ message }, { status });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) {
    return localizedJson({ message: "Avtorizatsiya talab qilinadi" }, { status: 401 });
  }

  try {
    await connectDB();
    const integration = await Integration.findOne({ _id: id, user: userId });
    if (!integration) {
      return localizedJson({ message: "Integratsiya topilmadi" }, { status: 404 });
    }
    await integration.deleteOne();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const { message, status } = toErrorResponseBody(err);
    return localizedJson({ message }, { status });
  }
}
