import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { v2 as cloudinary } from "cloudinary";
import { connectToDatabase } from "@/lib/database/mongoose";
import User from "@/lib/database/models/user.model";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return new NextResponse("No file", { status: 400 });

  cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  const bytes = Buffer.from(await file.arrayBuffer());
  await connectToDatabase();

  const upload = await new Promise<{ public_id: string }>((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      { folder: `imaginify/brand/${userId}`, resource_type: "image" },
      (err, res) => (err ? reject(err) : resolve(res as any))
    );
    s.end(bytes);
  });

  await User.findOneAndUpdate(
    { clerkId: userId },
    { $set: { watermarkPublicId: upload.public_id } },
    { new: true }
  );

  return NextResponse.json({ ok: true, watermarkPublicId: upload.public_id });
}
