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
    title: "Find the owner of an unexplained cost",
    task: "Part of this month's bill belongs to nobody. Open the bill until you find the resource, read the evidence, and assign it to the right team.",
    lesson: "The total did not change. A cost that has been traced is explained, not saved, and the reports I automated keep those two things apart.",
  },
  "incident-intelligence": {
    title: "Check the AI's answer",
    task: "A nightly load failed and an AI assistant suggests a cause. Compare it with the log and decide whether the evidence supports it.",
    lesson: "Two things that happen together are not always cause and effect. The assistant shortens the search, and an engineer still decides, using the log.",
  },
  "storage-modernization": {
    title: "Move a storage account without breaking anything",
    task: "Nobody has a list of what uses this old account. Find out, switch each user to the new account, then move it. You can move it at any time, and see what happens.",
    lesson: "What an account is matters less than what depends on it. Tracing those links across pipelines, workspaces and notebooks was the main part of the assessment.",
  },
  "copilot-mcp-integration": {
    title: "Send a request through the checks",
    task: "An assistant wants to use company tools. Send requests until you have seen all three results: stopped at sign-in, stopped at permissions, and answered.",
    lesson: "Reaching an API is the easy part. Each call has to prove who is asking and then that this tool is allowed, and the key stays on the server the whole time.",
  },
  "azure-data-platform": {
    title: "Put each service in its place",
    task: "Five jobs, five Azure services. Choose a service for each job, then run the data through.",
    lesson: "Each service has one main job, and the platform stays dependable when each one does its own. This is a simplified pattern. Real platforms combine services in more than one way.",
  },
};
