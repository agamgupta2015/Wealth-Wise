import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { inflationCalculatorSchema } from "@/lib/validations";
import { calculateInflation } from "@/services/calculators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = inflationCalculatorSchema.parse(body);
    const result = calculateInflation(parsed);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
