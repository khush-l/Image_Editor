"use server";

import { v2 as cloudinary } from "cloudinary";

const PRESETS = {
  square:         { width: 1080, height: 1080 },
  portrait:       { width: 1080, height: 1350 },
  linkedinBanner: { width: 1584, height: 396  },
} as const;

export async function socialCropAction(opts: { publicId: string; preset: keyof typeof PRESETS }) {
  const { publicId, preset } = opts;
  const { width, height } = PRESETS[preset];
  const url = cloudinary.url(publicId, {
    transformation: [{ crop: "fill", gravity: "auto", width, height }],
    secure: true,
  });
  return { url };
}
