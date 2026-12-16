import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { emiCalculatorSchema } from "@/lib/validations";
import { calculateEMI, calculateLoanPrepayment } from "@/services/calculators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = emiCalculatorSchema.parse(body);
    const emi = calculateEMI(parsed);
    const prepayment =
      parsed.extraMonthlyPayment > 0 || parsed.annualLumpsumPrepayment > 0
        ? calculateLoanPrepayment(parsed)
        : null;
    return NextResponse.json({ ...emi, prepayment });
  } catch (err) {
    return handleApiError(err);
  }
}
