import { createContext, useContext } from "react";
export const Context = createContext(null);
export const useWork = () => useContext(Context);
export const labels = {
  task: "Task",
  interview: "Interview",
  meeting: "Commercial meeting",
  booking: "Website booking",
  follow: "CRM follow-up",
  document: "Document",
  candidate: "Candidate",
  application: "Application",
  job: "Job order",
  company: "Company",
  contact: "Contact",
  opportunity: "Opportunity",
};
export const all = (o) => Object.values(o || {});
export const title = (r, data) =>
  r.kind === "interview"
    ? r.title + " · " + data.targets[r.link]?.name
    : r.title;
export const openTask = (r) => r.kind === "task" && r.status !== "Completed";
export const scheduled = (r) =>
  ["Scheduled", "Rescheduled", "confirmed"].includes(r.status);
export const timing = (r) => r.calendar || r.due || "";
export const byTime = (a, b) => timing(a).localeCompare(timing(b));
export const internal = (r) => ["meeting", "interview"].includes(r.kind);
export const sync = (r) =>
  r.kind === "booking"
    ? {
        confirmed: "Google Calendar · confirmed at last sync",
        cancelled: "Google Calendar · cancellation recorded",
        moving: "Google Calendar · change pending",
        creating: "Google Calendar · creation pending",
        cancelling: "Google Calendar · cancellation pending",
      }[r.status] || "Google Calendar · status unknown"
    : internal(r)
      ? "Internal only · no invitations sent"
      : r.kind === "follow"
        ? "Managed in CRM"
        : r.status;
export const errors = {
  INVALID_TIME: "Choose a valid, unambiguous time in the selected timezone.",
  RETENTION: "Check the retention deadline and linked record expiry.",
  OPT_OUT: "This contact has opted out.",
  STALE: "The record changed. Reopen it before saving.",
  NOT_AVAILABLE: "Record unavailable or expired.",
  INVALID_LINK: "Choose an eligible linked record.",
  INVALID_FIELDS: "Check all fields, including the schedule and location.",
  METADATA_ONLY: "Only document metadata is accepted.",
};
