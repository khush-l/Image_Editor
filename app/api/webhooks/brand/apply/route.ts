import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { v2 as cloudinary } from "cloudinary";
import { connectToDatabase } from "@/lib/database/mongoose";
import User from "@/lib/database/models/user.model";

type WatermarkOnly = { watermarkPublicId?: string };

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  const { publicId } = await req.json();
  if (!publicId) return new NextResponse("Missing publicId", { status: 400 });

  cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  await connectToDatabase();

  // 👇 force TS to know it’s a single doc with watermarkPublicId
  const user = await User.findOne({ clerkId: userId })
    .select("watermarkPublicId")
    .lean<WatermarkOnly>();

  if (!user?.watermarkPublicId) {
    return new NextResponse("No watermark uploaded", { status: 400 });
  }

  const url = cloudinary.url(publicId, {
    transformation: [
      { quality: "auto", fetch_format: "auto" },
      { overlay: user.watermarkPublicId, opacity: 60, gravity: "south_east", x: 30, y: 30 },
    ],
    secure: true,
  });

  return NextResponse.json({ ok: true, url });
}
