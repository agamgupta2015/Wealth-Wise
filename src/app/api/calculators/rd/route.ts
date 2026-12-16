import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { rdCalculatorSchema } from "@/lib/validations";
import { calculateRD } from "@/services/calculators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = rdCalculatorSchema.parse(body);
    return NextResponse.json(calculateRD(parsed));
  } catch (err) {
    return handleApiError(err);
  }
}
