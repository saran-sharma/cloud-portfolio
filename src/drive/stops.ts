/** The nine buildings to stop at, one for each case study. `name` is short enough for a road sign. */
export type StopId = "port" | "storage" | "access" | "incident" | "health" | "gym" | "lake" | "metrics" | "cable";
export const STOPS: { id: StopId; name: string; projectId: string; accent: string }[] = [
  { id: "metrics", name: "Metrics Platform", projectId: "fmcp-dashboard", accent: "#ffc94d" },
  { id: "port", name: "Data Onboarding", projectId: "ideas", accent: "#22e6ff" },
  { id: "access", name: "Access Review", projectId: "access-review", accent: "#ff9a3c" },
  { id: "health", name: "Health & Cost", projectId: "operational-health", accent: "#2af5d0" },
  { id: "incident", name: "AI Incidents", projectId: "incident-intelligence", accent: "#ff6fb1" },
  { id: "storage", name: "Azure Storage", projectId: "storage-modernization", accent: "#6f96ff" },
  { id: "lake", name: "Data Platform", projectId: "data-platform", accent: "#7ed957" },
  { id: "cable", name: "Copilot & MCP", projectId: "copilot-mcp", accent: "#c79bff" },
  { id: "gym", name: "GymFlow AI", projectId: "gymflow-ai", accent: "#ff8080" },
];
