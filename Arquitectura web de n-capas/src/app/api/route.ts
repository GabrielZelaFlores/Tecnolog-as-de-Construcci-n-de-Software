import { NextRequest, NextResponse } from "next/server";
import { requireBearerToken } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const unauthorized = await requireBearerToken(req);
  if (unauthorized) return unauthorized;
  return NextResponse.json({ message: "Hello, world!" });
}
