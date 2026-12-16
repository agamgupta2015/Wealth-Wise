import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { lumpsumCalculatorSchema } from "@/lib/validations";
import { calculateLumpsum } from "@/services/calculators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = lumpsumCalculatorSchema.parse(body);
    return NextResponse.json(calculateLumpsum(parsed));
  } catch (err) {
    return handleApiError(err);
  }
}
