/** What each demo is about. The key is the slug of its case study. GymFlow AI has none: it needs a recording of the real app. */
export type DemoInfo = { title: string; task: string; lesson: string };
export const DEMOS: Record<string, DemoInfo> = {
  "metrics-platform": {
    title: "Find where the number goes wrong",
    task: "The new dashboard should show the same daily totals as the accepted one, and two days don't match. Select the first cell in a row where the number goes wrong, then fix it there.",
    lesson: "A wrong total on a dashboard usually starts further back. Fixing the layer where it starts repairs everything after it. On the real platform, 3,499 date and metric pairs were compared this way until all of them matched.",
  },
  "dataset-onboarding": {
    title: "Load a source that has changed",
    task: "The source had 45 columns and now sends 51. Set how the load should behave, run CHECK, and DEPLOY once it passes.",
    lesson: "CHECK shows what a load would do before it touches production. New columns, reruns and dates are the places where a large load goes wrong quietly, so each one is a setting that can be tested first.",
  },
  "pim-access-review": {
    title: "Review five access requests",
    task: "Decide on each request. Give people the access the work needs and no more. Every decision goes into the audit log.",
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
