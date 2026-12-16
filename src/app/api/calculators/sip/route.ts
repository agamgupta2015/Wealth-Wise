import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { sipCalculatorSchema } from "@/lib/validations";
import { calculateSIP } from "@/services/calculators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = sipCalculatorSchema.parse(body);
    const result = calculateSIP(parsed);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
