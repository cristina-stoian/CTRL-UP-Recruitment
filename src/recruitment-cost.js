export const quickCostGroups = [
  {
    title: 'Technical interviews',
    fields: [
      {key: 'firstRoundInterviews', label: 'First-round interviews', initial: 12, min: 1, max: 40},
      {key: 'finalRoundInterviews', label: 'Final-round interviews', initial: 4, min: 0, max: 40},
      {key: 'interviewDurationMinutes', label: 'Average interview duration', initial: 60, min: 15, max: 180, unit: 'min'},
      {key: 'interviewersPerSession', label: 'Interviewers per session', initial: 2, min: 1, max: 10},
      {key: 'interviewerHourlyCost', label: 'Fully loaded hourly cost per interviewer', initial: 50, min: 5, max: 250, unit: '€', step: .01},
      {key: 'preparationMinutes', label: 'Preparation and feedback per interviewer', initial: 15, min: 0, max: 120, unit: 'min'},
    ],
  },
  {
    title: 'HR screening',
    fields: [
      {key: 'candidatesScreened', label: 'Candidates screened by HR', initial: 12, min: 1, max: 500},
      {key: 'screeningMinutes', label: 'HR screening time per candidate', initial: 20, min: 0, max: 120, unit: 'min'},
      {key: 'hrHourlyCost', label: 'Fully loaded HR hourly cost', initial: 30, min: 5, max: 150, unit: '€', step: .01},
    ],
  },
  {
    title: 'Annual hiring',
    fields: [
      {key: 'positionsFilledPerYear', label: 'Positions filled per year', initial: 10, min: 1, max: 200},
    ],
  },
];

export const advancedCostFields = [
  {key: 'additionalCvsReviewed', label: 'CVs reviewed beyond HR screening'},
  {key: 'cvReviewMinutes', label: 'Average CV review time', unit: 'min', step: .01},
  {key: 'sourcingHours', label: 'Sourcing hours', unit: 'h', step: .01},
  {key: 'administrationHours', label: 'Recruitment administration hours', unit: 'h', step: .01},
  {key: 'additionalHourlyCost', label: 'Hourly cost for additional recruitment work', unit: '€', step: .01},
  {key: 'jobAdvertising', label: 'Job advertising expenditure', unit: '€', step: .01},
  {key: 'otherDirectExpenses', label: 'Other direct recruitment expenses', unit: '€', step: .01},
  {key: 'vacancyDays', label: 'Estimated vacancy days', unit: 'days'},
  {key: 'vacancyImpactPerDay', label: 'Estimated business impact per vacancy day', unit: '€', step: .01},
].map(field => ({...field, initial: 0, min: 0}));

export const workloadField = {
  key: 'reductionPercentage', label: 'Hypothetical workload reduction', initial: 30, min: 0, max: 50, unit: '%',
};

const fields = [...quickCostGroups.flatMap(group => group.fields), ...advancedCostFields, workloadField];
const fieldsByKey = new Map(fields.map(field => [field.key, field]));
export const defaultRecruitmentInputs = Object.freeze(Object.fromEntries(fields.map(field => [field.key, field.initial])));

export function getRecruitmentBounds(field, inputs) {
  return {
    min: field.key === 'candidatesScreened' ? inputs.firstRoundInterviews : field.min,
    max: field.key === 'finalRoundInterviews' ? inputs.firstRoundInterviews : field.max,
  };
}

export function updateRecruitmentInput(inputs, key, value) {
  const field = fieldsByKey.get(key);
  if (!field || !Number.isFinite(value)) return inputs;

  const {min, max} = getRecruitmentBounds(field, inputs);
  const bounded = Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, value));
  const precision = field.step ? 1 / field.step : 1;
  const next = {...inputs, [key]: Math.round(bounded * precision) / precision};

  if (key === 'firstRoundInterviews') {
    next.finalRoundInterviews = Math.min(next.finalRoundInterviews, next.firstRoundInterviews);
    next.candidatesScreened = Math.max(next.candidatesScreened, next.firstRoundInterviews);
  }

  return next;
}

export function calculateRecruitmentCost(inputs, advancedEnabled = false) {
  const totalInterviews = inputs.firstRoundInterviews + inputs.finalRoundInterviews;
  const interviewHours = totalInterviews * inputs.interviewDurationMinutes / 60 * inputs.interviewersPerSession;
  const preparationHours = totalInterviews * inputs.preparationMinutes / 60 * inputs.interviewersPerSession;
  const screeningHours = inputs.candidatesScreened * inputs.screeningMinutes / 60;
  const technicalHours = interviewHours + preparationHours;
  const technicalCost = technicalHours * inputs.interviewerHourlyCost;
  const hrCost = screeningHours * inputs.hrHourlyCost;
  const additionalHours = advancedEnabled
    ? inputs.additionalCvsReviewed * inputs.cvReviewMinutes / 60 + inputs.sourcingHours + inputs.administrationHours
    : 0;
  const additionalCost = advancedEnabled
    ? additionalHours * inputs.additionalHourlyCost + inputs.jobAdvertising + inputs.otherDirectExpenses
    : 0;
  const vacancyImpact = advancedEnabled ? inputs.vacancyDays * inputs.vacancyImpactPerDay : 0;
  const totalHours = technicalHours + screeningHours + additionalHours;
  const totalCost = technicalCost + hrCost + additionalCost;
  const hires = inputs.positionsFilledPerYear;
  const potentialHoursSaved = technicalHours * inputs.reductionPercentage / 100;
  const potentialCostReduction = potentialHoursSaved * inputs.interviewerHourlyCost;

  return {
    totalInterviews,
    interviewHours,
    preparationHours,
    screeningHours,
    totalHours,
    technicalCost,
    hrCost,
    totalCost,
    workingDays: totalHours / 8,
    annualCost: totalCost * hires,
    annualHours: totalHours * hires,
    additionalHours,
    additionalCost,
    vacancyImpact,
    potentialHoursSaved,
    potentialCostReduction,
    potentialAnnualHoursSaved: potentialHoursSaved * hires,
    potentialAnnualCostReduction: potentialCostReduction * hires,
  };
}
