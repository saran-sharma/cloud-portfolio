/** What each demo is about. The key is the slug of its case study. GymFlow AI has none: it needs a recording of the real app. */
export type DemoInfo = { title: string; task: string; lesson: string };
export const DEMOS: Record<string, DemoInfo> = {
  "metrics-platform": {
    title: "Keep the dashboard true",
    task: "Rows are on their way to your dashboard, and some are copies, empty or lost on the way. After a minute, your total has to match the accepted one.",
    lesson: "Catching bad rows by hand stops working as soon as the data grows. Rules in the pipeline keep the total right, and running them again repairs the past too. On the real platform, 3,499 date and metric pairs were compared this way until all of them matched.",
  },
  "dataset-onboarding": {
    title: "Load a source that keeps changing",
    task: "The source starts with 45 columns and ends with 51. Get 13 of the 16 batches into the table without damage.",
    lesson: "New columns, reruns and missing dates are where a large load goes wrong quietly. The real framework decides them in its configuration and checks them before each deployment, so nobody has to be this quick.",
  },
  "pim-access-review": {
    title: "Work the access desk",
    task: "Ten people want access to the platform. Give them what the rules allow, and keep the audit log clean.",
    lesson: "The right answer depends on the role, how far it reaches, how long it lasts and the reason given. Recording all of that automatically is what turns an access review into audit evidence.",
  },
  "operational-health-cost": {
    title: "Wire the bill to its owners",
    task: "Five resources spend money and three teams share them. Get 75% of the bill to the team that caused it.",
    lesson: "The total never changed, only how much of it was explained. A cost that has been traced is not a saving, and the mapping has to follow every replacement, which is why it belongs in automation.",
  },
  "incident-intelligence": {
    title: "Find where it started",
    task: "Six times the dashboard fails, and an AI suggests the cause. Fix five of them at the source before customers notice.",
    lesson: "Two things that happen together are not always cause and effect. The assistant shortens the search, and an engineer still checks the evidence before anything gets changed.",
  },
  "storage-modernization": {
    title: "Retire the old accounts",
    task: "Three old storage accounts have to go, and nobody has a list of what uses them. Break no more than two things.",
    lesson: "What an account is matters less than what depends on it. Finding the rare users, across pipelines, workspaces and notebooks, was the main part of the assessment.",
  },
  "copilot-mcp-integration": {
    title: "Get the request through",
    task: "An assistant wants to use company tools. Handle six of its seven requests the right way.",
    lesson: "Reaching an API is the easy part. Each call has to prove who is asking and that this tool is allowed, and the key stays on the server the whole time.",
  },
  "azure-data-platform": {
    title: "Run the data floor",
    task: "Twelve loads, five Azure services. Get nine of the loads ready in time.",
    lesson: "Each service has one main job, and the platform stays dependable when each one does its own. This is a simplified pattern. Real platforms combine services in more than one way.",
  },
};
