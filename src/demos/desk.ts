/** The requests and rules of "Work the access desk". */
export type Answer = "approve" | "back" | "reject";
export type Visitor = { who: string; robot?: boolean; asks: { role: string; where: string; hours: number; reason: string }; register: { role: string; status: string }; answer: Answer; why: string; later: string };
export const ANSWERS: { id: Answer; name: string; stamp: string }[] = [
  { id: "approve", name: "Approve", stamp: "Approved" }, { id: "back", name: "Send back", stamp: "Sent back" }, { id: "reject", name: "Reject", stamp: "Rejected" },
];
/** `from` is the request at which a rule joins the book. */
export const RULEBOOK: { from: number; text: string; answer: Answer }[] = [
  { from: 0, text: "Role on the request differs from the register", answer: "reject" }, { from: 0, text: "Person is no longer active", answer: "reject" }, { from: 0, text: "No reason given", answer: "back" },
  { from: 4, text: "Longer than 8 hours", answer: "back" }, { from: 7, text: "Owner of the whole subscription", answer: "reject" },
];
export const VISITORS: Visitor[] = [
  { who: "Support engineer", asks: { role: "Reader", where: "Pipeline group", hours: 2, reason: "Check a failed run" }, register: { role: "Reader", status: "Active" }, answer: "approve", why: "Same role, active, short and with a reason.", later: "The failed run waited until morning." },
  { who: "Contractor", asks: { role: "Owner", where: "Pipeline group", hours: 4, reason: "Need full access" }, register: { role: "Reader", status: "Active" }, answer: "reject", why: "The register says Reader, and the request says Owner.", later: "The contractor deleted a resource group by mistake." },
  { who: "Data engineer", asks: { role: "Contributor", where: "Storage group", hours: 3, reason: "" }, register: { role: "Contributor", status: "Active" }, answer: "back", why: "There is no reason, and the audit log needs one.", later: "The auditor found an access with no reason." },
  { who: "Former analyst", asks: { role: "Reader", where: "Reports group", hours: 6, reason: "Same as last year" }, register: { role: "Reader", status: "Left in March" }, answer: "reject", why: "They left the team in March.", later: "Someone outside the team read the reports." },
  { who: "Database admin", asks: { role: "Contributor", where: "SQL group", hours: 72, reason: "Weekend upgrade" }, register: { role: "Contributor", status: "Active" }, answer: "back", why: "72 hours is over the limit of 8. They can ask again for each day.", later: "The access stayed open for two days after the upgrade." },
  { who: "Platform engineer", asks: { role: "Contributor", where: "Network group", hours: 8, reason: "Replace a firewall rule" }, register: { role: "Contributor", status: "Active" }, answer: "approve", why: "8 hours is within the limit, and everything matches.", later: "The firewall rule could not be replaced in time." },
  { who: "Report automation", robot: true, asks: { role: "Contributor", where: "Reports group", hours: 1, reason: "Read usage" }, register: { role: "Reader", status: "Active" }, answer: "reject", why: "It is registered as a Reader and asks for more.", later: "An automation overwrote last month's report." },
  { who: "Team lead", asks: { role: "Owner", where: "Whole subscription", hours: 2, reason: "Quick check" }, register: { role: "Owner", status: "Active" }, answer: "reject", why: "The new rule: nobody gets Owner of everything here.", later: "One wrong click reached every resource." },
  { who: "Security analyst", asks: { role: "Reader", where: "Whole subscription", hours: 4, reason: "Quarterly review" }, register: { role: "Reader", status: "Active" }, answer: "approve", why: "Only Owner is ruled out for the whole subscription. Reading is fine.", later: "The quarterly review started late." },
  { who: "On-call engineer", asks: { role: "Contributor", where: "Pipeline group", hours: 12, reason: "Night incident" }, register: { role: "Contributor", status: "Active" }, answer: "back", why: "12 hours is over the limit, even at night. A shorter request takes a minute.", later: "The access was still open the next morning." },
];
/** Seconds a visitor waits at the desk. */
export const patience = (index: number) => 26 - index;
