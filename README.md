# Image Editor

A simple Next.js app for quick image edits using Cloudinary. Authentication is via Clerk and data is stored in MongoDB Atlas. Stripe keys can also be used for payment services

## Features

- Enhance (image restore / denoise)
- Recolor specific objects
- Background remover
- Object remove
- Social crop presets (Instagram square/portrait, LinkedIn banner)
- Brand (Add watermark) — upload a logo once and apply it as a corner watermark
- Token balance (credits)

## Tech

- Next.js (App Router) with TypeScript and Tailwind CSS
- Clerk (authentication)
- MongoDB Atlas (Mongoose)
- Cloudinary (image transformations)
- Stripe (optional, for payments)

## Getting Started

### 1) Clone and install

```bash
git clone https://github.com/khush-l/Image_Editor.git
cd Image_Editor
npm install
```

### 2) Environment variables

Create a file named `.env.local` in the project root and fill in your own values:

```
# App
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# MongoDB
MONGODB_URL=YOUR_MONGODB_ATLAS_URI

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
WEBHOOK_SECRET=whsec_xxx

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=1234567890
CLOUDINARY_API_SECRET=abcDEFghiJKL

# Stripe (optional)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

### 3) Run the app

```bash
npm run dev
```

Open http://localhost:3000 in your browser.
