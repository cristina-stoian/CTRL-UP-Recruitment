import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateRecruitmentCost, defaultRecruitmentInputs, quickCostGroups, updateRecruitmentInput,
} from '../src/recruitment-cost.js';

function estimateInputs(overrides) {
  return Object.entries(overrides).reduce(
    (inputs, [key, value]) => updateRecruitmentInput(inputs, key, value), defaultRecruitmentInputs,
  );
}

test('default inputs match the brief and simulate 30% of technical workload', () => {
  assert.deepEqual(calculateRecruitmentCost(defaultRecruitmentInputs), {
    totalInterviews: 16,
    interviewHours: 32,
    preparationHours: 8,
    screeningHours: 4,
    totalHours: 44,
    technicalCost: 2000,
    hrCost: 120,
    totalCost: 2120,
    workingDays: 5.5,
    annualCost: 21200,
    annualHours: 440,
    additionalHours: 0,
    additionalCost: 0,
    vacancyImpact: 0,
    potentialHoursSaved: 12,
    potentialCostReduction: 600,
    potentialAnnualHoursSaved: 120,
    potentialAnnualCostReduction: 6000,
  });
});

test('advanced labour and expenses affect direct costs while vacancy impact stays separate', () => {
  const inputs = estimateInputs({
    additionalCvsReviewed: 18, cvReviewMinutes: 10, sourcingHours: 6, administrationHours: 2,
    additionalHourlyCost: 40, jobAdvertising: 300, otherDirectExpenses: 25,
    vacancyDays: 10, vacancyImpactPerDay: 1200,
  });
  const advanced = calculateRecruitmentCost(inputs, true);
  assert.equal(advanced.additionalHours, 11);
  assert.equal(advanced.additionalCost, 765);
  assert.equal(advanced.vacancyImpact, 12000);
  assert.equal(advanced.totalCost, 2885);
  assert.equal(advanced.totalHours, 55);
  assert.equal(advanced.annualCost, 28850);
  assert.equal(advanced.annualHours, 550);
  assert.equal(advanced.potentialCostReduction, 600);
  assert.deepEqual(calculateRecruitmentCost(inputs), calculateRecruitmentCost(defaultRecruitmentInputs));
});

test('screening and final-round bounds follow the first round without reducing independent screening volume', () => {
  const inputs = estimateInputs({firstRoundInterviews: 40, finalRoundInterviews: 41, candidatesScreened: 200});
  assert.equal(inputs.finalRoundInterviews, 40);
  const fewerInterviews = updateRecruitmentInput(inputs, 'firstRoundInterviews', 6);
  assert.equal(fewerInterviews.finalRoundInterviews, 6);
  assert.equal(fewerInterviews.candidatesScreened, 200);
  assert.equal(updateRecruitmentInput(fewerInterviews, 'candidatesScreened', 0).candidatesScreened, 6);
  assert.equal(estimateInputs({firstRoundInterviews: 40}).candidatesScreened, 40);
});

test('zero, negative and invalid inputs produce valid estimates', () => {
  const inputs = estimateInputs({
    firstRoundInterviews: 1, finalRoundInterviews: 0, interviewDurationMinutes: 15, interviewersPerSession: 1,
    interviewerHourlyCost: 5, preparationMinutes: -3, candidatesScreened: 1, screeningMinutes: 0,
    hrHourlyCost: 5, positionsFilledPerYear: 1, reductionPercentage: 0,
  });
  assert.equal(inputs.preparationMinutes, 0);
  assert.equal(updateRecruitmentInput(inputs, 'interviewDurationMinutes', NaN), inputs);
  assert.equal(updateRecruitmentInput(inputs, 'jobAdvertising', Infinity), inputs);
  assert.equal(estimateInputs({interviewerHourlyCost: 50.55}).interviewerHourlyCost, 50.55);
  const results = calculateRecruitmentCost(inputs, true);
  assert.equal(results.totalCost, 1.25);
  assert.equal(results.totalHours, .25);
  assert.equal(results.vacancyImpact, 0);
  assert.equal(results.potentialCostReduction, 0);
});

test('maximum quick inputs and maximum hypothetical reduction stay finite', () => {
  const maximums = Object.fromEntries(quickCostGroups.flatMap(group => group.fields.map(field => [field.key, field.max])));
  const inputs = estimateInputs({...maximums, reductionPercentage: 50});
  const results = calculateRecruitmentCost(inputs);
  assert.equal(results.totalInterviews, 80);
  assert.equal(results.totalHours, 5000);
  assert.equal(results.totalCost, 1150000);
  assert.equal(results.annualCost, 230000000);
  assert.equal(results.annualHours, 1000000);
  assert.equal(results.potentialAnnualCostReduction, 100000000);
  assert.ok(Object.values(results).every(Number.isFinite));
});
