// app/api/webhooks/clerk/route.ts
/* eslint-disable camelcase */
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import type { WebhookEvent } from "@clerk/nextjs/server";
import { clerkClient as getClerkClient } from "@clerk/nextjs/server";
import { createUser, updateUser, deleteUser } from "@/lib/actions/user.actions";

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;
export const runtime = "nodejs"; // just to be explicit

export async function POST(req: Request) {
  if (!WEBHOOK_SECRET) return new NextResponse("WEBHOOK_SECRET not set", { status: 500 });

  // IMPORTANT: verify against the RAW body
  const payload = await req.text();
  const h = headers();
  const svixId = h.get("svix-id");
  const svixTimestamp = h.get("svix-timestamp");
  const svixSignature = h.get("svix-signature");
  if (!svixId || !svixTimestamp || !svixSignature) {
    return new NextResponse("Missing svix headers", { status: 400 });
  }

  let evt: WebhookEvent;
  try {
    evt = new Webhook(WEBHOOK_SECRET).verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch (e) {
    console.error("Invalid signature", e);
    return new NextResponse("Invalid signature", { status: 400 });
  }

  const type = evt.type;

  try {
    if (type === "user.created") {
      const { id, email_addresses, image_url, first_name, last_name, username } = evt.data;

      const newUser = await createUser({
        clerkId: id,
        email: email_addresses?.[0]?.email_address || "",
        username: username || first_name || `user-${id.slice(-6)}`,
        firstName: first_name || "",
        lastName: last_name || "",
        photo: image_url || "",
      });

      // Optional metadata write-back to Clerk
      try {
        const client = await getClerkClient();
        await client.users.updateUserMetadata(id, {
          publicMetadata: { userId: String(newUser._id) },
        });
      } catch (e) {
        console.warn("Skipping metadata update:", e);
      }

      return NextResponse.json({ ok: true });
    }

    if (type === "user.updated") {
      const { id, image_url, first_name, last_name, username } = evt.data;

      await updateUser(id, {
        firstName: first_name || "",
        lastName: last_name || "",
        username: username || first_name || `user-${id.slice(-6)}`,
        photo: image_url || "",
      });

      return NextResponse.json({ ok: true });
    }

    if (type === "user.deleted") {
      const delId = (evt.data?.id as string | undefined) || "";
      if (delId) await deleteUser(delId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Webhook handler error:", e);
    return new NextResponse("Server error", { status: 500 });
  }
}
