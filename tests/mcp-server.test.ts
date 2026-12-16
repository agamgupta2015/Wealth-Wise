import { describe, it, expect } from "vitest";
import { ensureDemoUserExists } from "../src/lib/seed-data";
import { callMcpTool, MCP_RESOURCES, MCP_TOOLS, readMcpResource } from "../src/services/mcp-server";

describe("Paytm WealthWise MCP Server & Agent Workflows", () => {
  it("exposes all 5 MCP tools and 4 MCP resources with valid schemas", () => {
    expect(MCP_TOOLS).toHaveLength(5);
    expect(MCP_RESOURCES).toHaveLength(4);
    for (const tool of MCP_TOOLS) {
      expect(tool.inputSchema.type).toBe("object");
      expect(tool.connector).toContain("MCP");
    }
  });

  it("executes all 5 MCP financial pain-point tools deterministically on the demo user", async () => {
    const demoUser = await ensureDemoUserExists();

    const portfolio = await callMcpTool(demoUser._id, "paytm_audit_sip_portfolio");
    expect(portfolio.estimatedBenefitInr).toBeGreaterThan(0);
    expect(portfolio.proposedAction.safetyChecks.length).toBeGreaterThanOrEqual(2);

    const idleCash = await callMcpTool(demoUser._id, "paytm_scan_idle_cash_leak");
    expect(idleCash.metrics).toHaveLength(4);
    expect(idleCash.proposedAction.actionType).toBe("sweep_idle_cash_to_goal");

    const loanOpt = await callMcpTool(demoUser._id, "paytm_optimize_loan_vs_sip");
    expect(loanOpt.findings.length).toBeGreaterThan(0);

    const salary = await callMcpTool(demoUser._id, "paytm_build_salary_autopilot");
    expect(salary.estimatedBenefitInr).toBeGreaterThan(0);
    expect(salary.proposedAction.actionType).toBe("execute_salary_autopilot");

    const leaks = await callMcpTool(demoUser._id, "paytm_detect_spending_leaks");
    expect(leaks.estimatedBenefitInr).toBeGreaterThan(0);
    expect(leaks.disclaimer.toLowerCase()).toContain("not guaranteed");
  });

  it("reads MCP resources cleanly", async () => {
    const demoUser = await ensureDemoUserExists();
    const res = await readMcpResource(demoUser._id, "wealthwise://profile/summary");
    expect(res.uri).toBe("wealthwise://profile/summary");
    expect(res.mimeType).toBe("application/json");
    expect(res.data).toBeTruthy();
  });
});
