export const groups = {
  company: {
    "Company information":
      "name legal website linkedin tax industry size country city",
    Recruitment: "specialties needs",
    Relationship: "relationship source owner last follow",
  },
  contact: {
    "Business contact":
      "company name title department role primary email phone linkedin country",
    "Purpose and preferences":
      "source purpose preferences optOut retainThrough",
    Relationship: "owner last follow",
  },
  opportunity: {
    Opportunity: "company name contact owner service positions source priority",
    "Commercial estimate": "estimate currency fee probability closing",
    "Sales progress": "stage reason nextAction follow",
  },
  activity: { "Log an interaction": "activity body" },
};
export const labels = {
  companyName: "Company",
  name: "Name",
  legal: "Legal name",
  website: "Website",
  linkedin: "LinkedIn URL",
  tax: "Registration or tax ID",
  industry: "Industry",
  size: "Company size",
  country: "Country",
  city: "City",
  specialties: "Technical specializations",
  needs: "Recruitment needs",
  relationship: "Relationship status",
  source: "Source",
  owner: "Account owner",
  last: "Last contact",
  follow: "Next follow-up",
  company: "Company",
  title: "Job title",
  department: "Department",
  role: "Contact role",
  primary: "Primary contact",
  email: "Business email",
  phone: "Phone",
  purpose: "Documented contact purpose",
  preferences: "Contact preferences",
  optOut: "Opted out",
  retainThrough: "Retain through (UTC)",
  contact: "Primary contact",
  service: "Service or requirement",
  positions: "Expected positions",
  priority: "Priority",
  estimate: "Estimated value",
  currency: "Currency (3 letters)",
  fee: "Fee model",
  probability: "Closing probability (%)",
  closing: "Expected closing date",
  stage: "Sales stage",
  reason: "Decision reason",
  nextAction: "Next action",
  activity: "Activity type",
  body: "Activity details",
  note: "Add internal note",
  location: "Location",
};
export const rows = (map) => Object.values(map || {});
export const closed = (s) => s === "Won" || s === "Lost";
export const amount = (value, currency) =>
  value === ""
    ? ""
    : currency +
      " " +
      Number(value).toLocaleString("en-GB", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
export const totals = (amounts) =>
  Object.entries(amounts)
    .map(([k, v]) => amount(v / 100, k))
    .join(" · ") || "No estimates";
export const companyName = (data, r) => data.company[r.company]?.name;
export const available = (data, r) =>
  !r.archived && !data.company[r.company]?.archived;
export const optedOut = (data, r) =>
  r.optOut || data.contact[r.contact]?.optOut;
export const message = (e) =>
  ({
    DUPLICATE:
      "An identifier matches an existing record. Review the existing profiles.",
    SIMILAR_NAME:
      "A company with this name exists. Verify its identity before proceeding.",
    INVALID_SOURCE: "This enquiry is no longer available.",
    ALREADY_LINKED: "Already linked. Refresh to see the current relationship.",
    PRIMARY_EXISTS: "Clear the existing primary designation first.",
    RETENTION:
      "Choose a valid retention date. Existing retention cannot be extended.",
    DECISION_REQUIRED: "Confirm the decision and record a reason.",
    INVALID_FIELDS: "Check required fields, dates, links and numbers.",
    INVALID_VALUE:
      "Enter a positive estimate or zero with a three-letter currency.",
    INVALID_CONTACT: "Select a contact from this company.",
    STALE: "The record has changed. Close and refresh before retrying.",
    NOT_AVAILABLE: "Record unavailable or archived.",
    CONFIRM_REQUIRED: "Explicit confirmation required.",
  })[e.code] || "Request failed. Please retry.";
