const stamp = (t) =>
  new Date(t * 1000).toISOString().slice(0, 16).replace("T", " ");
const day = (t) => stamp(t).slice(0, 10);
const today = () => day(Date.now() / 1000);
const duration = (t) => {
  const minutes = Math.max(0, Math.floor((Date.now() / 1000 - t) / 60));
  return minutes >= 1440
    ? Math.floor(minutes / 1440) + "d"
    : minutes >= 60
      ? Math.floor(minutes / 60) + "h"
      : minutes + "m";
};
const name = (r) => r.name || r.email || "Candidate " + r.id.slice(0, 8);
const title = (r) => r.title + " · " + r.company;
const errors = {
  DUPLICATE:
    "Email, phone or LinkedIn matches another profile. Review existing and archived candidates.",
  DUPLICATE_APPLICATION:
    "This candidate already has an application for this job.",
  SOURCE_RESTRICTED:
    "No current permission for future recruitment could be verified.",
  ALREADY_LINKED: "This submission is already linked.",
  PRIVACY_REQUIRED: "Candidate privacy configuration requires approval.",
  RETENTION_REQUIRED:
    "Record the recruitment basis and a valid retention date. Existing retention cannot be extended.",
  NOT_AVAILABLE: "Record unavailable, archived or expired. Refresh the list.",
  STALE: "This record changed. Close and refresh before editing.",
  OPEN_JOB_REQUIRED: "Choose an open internal job.",
  REASON_REQUIRED: "Enter a reason for this stage.",
  IDENTITY_REQUIRED: "Add a name, phone or email.",
  INVALID_FIELDS: "Check the fields, dates, links and salary range.",
};
const message = (e) =>
  errors[e.code] || "Operations could not complete this request. Please retry.";
const warning =
  "Some profiles are unavailable because their source or privacy approval could not be verified.";

const labels = {
  name: "Full name",
  email: "Email",
  phone: "Phone",
  location: "Location",
  role: "Current role",
  specialization: "Technical specializations",
  skills: "Technical skills",
  additionalSkills: "Additional skills",
  years: "Years of experience",
  seniority: "Seniority",
  availability: "Availability",
  notice: "Notice period",
  employment: "Employment type",
  work: "Work arrangement",
  salary: "Salary expectations",
  currency: "Currency",
  basis: "Compensation basis",
  period: "Pay period",
  linkedin: "LinkedIn URL",
  portfolio: "Portfolio URL",
  source: "Candidate source",
  basisRecord: "Consent or recruitment basis",
  retainThrough: "Retain through (UTC)",
  title: "Job title",
  company: "Client company",
  preferred: "Nice-to-have skills",
  description: "Job description",
  minimum: "Minimum salary",
  maximum: "Maximum salary",
  openings: "Openings",
  priority: "Priority",
  recruiter: "Assigned recruiter",
  opened: "Opening date",
  target: "Target close",
  status: "Status",
  candidate: "Candidate",
  job: "Job order",
  stage: "Recruitment stage",
  applied: "Application date",
  nextAction: "Next action",
  reason: "Decision reason",
  note: "Add internal note",
};
const groups = {
  candidate: {
    Contact: "name email phone location linkedin portfolio",
    Experience: "role specialization skills additionalSkills years seniority",
    Preferences:
      "availability notice employment work salary currency basis period",
    "Source & retention": "source basisRecord retainThrough",
  },
  job: {
    Position:
      "title company status recruiter priority openings location employment work seniority",
    Requirements: "skills preferred description",
    "Compensation & dates": "minimum maximum currency opened target",
  },
  application: {
    Application: "candidate job stage recruiter applied nextAction reason",
  },
};
const kinds = {
  candidate: "candidate",
  job: "job order",
  application: "application",
};
const values = (object) => Object.values(object || {});

export {
  stamp,
  day,
  today,
  duration,
  name,
  title,
  message,
  warning,
  labels,
  groups,
  kinds,
  values,
};
