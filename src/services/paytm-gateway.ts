import { db } from "@/lib/db";
import { InvestmentCategory } from "@/types";

/**
 * The single seam between WealthWise and Paytm.
 *
 * Every money-moving step of the Trust Ladder goes through this interface. Today only the
 * sandbox adapter exists: it records the order in WealthWise's own ledger and moves no real
 * money. Connecting real Paytm Money / UPI AutoPay means adding one more adapter here that
 * implements the same interface with Paytm partner credentials; nothing else in the app
 * needs to change.
 */
export interface PaytmInvestmentOrder {
  userId: string;
  name: string;
  category: InvestmentCategory;
  amount: number;
  monthlySip: number;
  expectedReturnRate: number;
  note: string;
}

export interface PaytmOrderReceipt {
  orderId: string;
  mode: "sandbox" | "live";
  investmentId: string;
  amount: number;
}

export interface PaytmGateway {
  mode: "sandbox" | "live";
  placeInvestmentOrder(order: PaytmInvestmentOrder): Promise<PaytmOrderReceipt>;
}

class SandboxPaytmGateway implements PaytmGateway {
  mode = "sandbox" as const;

  async placeInvestmentOrder(order: PaytmInvestmentOrder): Promise<PaytmOrderReceipt> {
    const today = new Date().toISOString().split("T")[0];
    const investment = await db.createInvestment(order.userId, {
      name: order.name,
      category: order.category,
      investedAmount: order.amount,
      currentValue: order.amount,
      monthlySip: order.monthlySip,
      expectedReturnRate: order.expectedReturnRate,
      notes: order.note,
    });
    await db.createTransaction(order.userId, {
      title: `Trust Ladder: ${order.name}`,
      amount: order.amount,
      type: "investment",
      category: order.monthlySip > 0 ? "SIP" : "Mutual Fund",
      date: today,
      paymentMethod: order.monthlySip > 0 ? "Auto-Debit" : "UPI",
      notes: `${order.note} (Paytm sandbox order, no real money moved)`,
    });
    return {
      orderId: `SBX-${investment._id.slice(-10).toUpperCase()}`,
      mode: this.mode,
      investmentId: investment._id,
      amount: order.amount,
    };
  }
}

export function getPaytmGatewayMode(): "sandbox" | "live" {
  return process.env.PAYTM_GATEWAY_MODE?.trim().toLowerCase() === "live" ? "live" : "sandbox";
}

export function getPaytmGateway(): PaytmGateway {
  if (getPaytmGatewayMode() === "live") {
    throw new Error(
      "PAYTM_GATEWAY_MODE=live is set, but no live Paytm adapter is implemented yet. Add one in src/services/paytm-gateway.ts or unset the variable to use the sandbox."
    );
  }
  return new SandboxPaytmGateway();
}
