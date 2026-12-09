import React, {useId, useRef, useState} from 'react';
import {
  advancedCostFields, calculateRecruitmentCost, defaultRecruitmentInputs, getRecruitmentBounds,
  quickCostGroups, updateRecruitmentInput, workloadField,
} from '../recruitment-cost';

import {track} from '../analytics';

const euro = new Intl.NumberFormat('en-IE', {
  style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat('en-IE', {maximumFractionDigits: 2});
const unitNames = {'€': 'euros', min: 'minutes', h: 'hours', days: 'days', '%': 'percent'};

function CostField({field, inputs, draft, onNumberChange, onRangeChange, onNumberBlur, slider = false}) {
  const id = useId();
  const value = inputs[field.key];
  const {min, max} = getRecruitmentBounds(field, inputs);
  const activeDraft = draft?.key === field.key ? draft.text : undefined;
  const pastBounds = activeDraft && (Number(activeDraft) < min || (max !== undefined && Number(activeDraft) > max));
  const currency = field.unit === '€';
  const unitId = field.unit ? `${id}-unit` : undefined;
  const unit = field.unit && <span className="cost-field-unit" id={unitId} aria-label={unitNames[field.unit]}>{field.unit}</span>;

  return (
    <div className="cost-field">
      <div className="cost-field-heading">
        <label htmlFor={id}>{field.label}</label>
        <span className="cost-field-number">
          {currency && unit}
          <input
            id={id}
            name={field.key}
            type="number"
            inputMode={field.step ? 'decimal' : 'numeric'}
            min={min}
            max={max}
            step={field.step ?? 1}
            value={activeDraft ?? value}
            aria-describedby={unitId}
            aria-invalid={pastBounds || undefined}
            onChange={event => onNumberChange(field.key, event.currentTarget.value, event.currentTarget.valueAsNumber)}
            onBlur={onNumberBlur}
          />
          {!currency && unit}
        </span>
      </div>
      {slider && (
        <input
          className="cost-range"
          type="range"
          aria-label={`${field.label} slider`}
          aria-describedby={unitId}
          min={min}
          max={max}
          step={field.step ?? 1}
          value={value}
          style={{'--range-progress': `${(value - min) / (max - min) * 100}%`}}
          onChange={event => onRangeChange(field.key, event.currentTarget.valueAsNumber)}
        />
      )}
    </div>
  );
}

function CostMetrics({items, className = ''}) {
  return (
    <dl className={`cost-metrics ${className}`}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function CostOrb({total}) {
  const labelId = useId();
  const amount = euro.format(total);

  return (
    <div className="cost-orb">
      <span className="home-glass company-satellite cost-satellite--peach company-float" aria-hidden="true"/>
      <span className="home-glass company-satellite cost-satellite--pink company-float" aria-hidden="true"/>
      <span className="home-glass company-satellite cost-satellite--lilac company-float" aria-hidden="true"/>
      <div className="home-glass cost-orb-surface company-float" aria-hidden="true"/>
      <div className="cost-orb-content">
        <span className="cost-orb-label" id={labelId}>Estimated internal cost</span>
        <output className="cost-orb-amount" aria-labelledby={labelId} style={{'--amount-length': amount.length}}>
          <span key={amount}>{amount}</span>
        </output>
        <span className="cost-orb-caption">per hiring process</span>
      </div>
    </div>
  );
}

export function RecruitmentCostCalculator() {
  const [inputs, setInputs] = useState(defaultRecruitmentInputs);
  const [advancedEnabled, setAdvancedEnabled] = useState(false);
  const [draft, setDraft] = useState(null);
  const measured = useRef(false);
  const simulatorId = useId();
  const results = calculateRecruitmentCost(inputs, advancedEnabled);

  function measureCalculation(key, value) {
    if (!measured.current && Number.isFinite(value) && updateRecruitmentInput(inputs, key, value)[key] !== inputs[key]) {
      measured.current = true;
      track('calculator_completed');
    }
  }

  function onNumberChange(key, text, value) {
    measureCalculation(key, value);
    setDraft({key, text});
    setInputs(current => updateRecruitmentInput(current, key, value));
  }

  function onRangeChange(key, value) {
    measureCalculation(key, value);
    setDraft(null);
    setInputs(current => updateRecruitmentInput(current, key, value));
  }

  function reset() {
    setDraft(null);
    setInputs(defaultRecruitmentInputs);
    setAdvancedEnabled(false);
  }

  const fieldProps = {inputs, draft, onNumberChange, onRangeChange, onNumberBlur: () => setDraft(null)};

  return (
    <>
      <div className="cost-calculator">
        <div className="cost-settings">
          <div className="cost-settings-heading">
            <h3>Quick estimate</h3>
            <button type="button" className="cost-reset" onClick={reset}>Reset calculator</button>
          </div>
          {quickCostGroups.map(({title, fields}) => (
            <fieldset className="cost-fieldset" key={title}>
              <legend>{title}</legend>
              <div className="cost-fields">
                {fields.map(field => <CostField key={field.key} field={field} {...fieldProps} slider/>)}
              </div>
            </fieldset>
          ))}
          <details className="cost-advanced" open={advancedEnabled} onToggle={event => setAdvancedEnabled(event.currentTarget.open)}>
            <summary><span aria-hidden="true"/>Advanced cost analysis</summary>
            <p className="cost-advanced-note">Enter costs per hire. Include only CV reviews, sourcing and administration outside the interview and HR screening work above.</p>
            <div className="cost-fields cost-advanced-fields">
              {advancedCostFields.map(field => <CostField key={field.key} field={field} {...fieldProps}/>)}
            </div>
            <CostMetrics className="cost-advanced-metrics" items={[
              ['Additional recruitment cost', euro.format(results.additionalCost)],
              ['Estimated vacancy impact', euro.format(results.vacancyImpact)],
            ]}/>
            <p className="cost-advanced-note">Additional costs apply while this section is open. Vacancy impact is shown separately from direct recruitment costs.</p>
          </details>
        </div>
        <div className="cost-results">
          <CostOrb total={results.totalCost}/>
          <CostMetrics items={[
            ['Team hours invested', `${number.format(results.totalHours)} h`],
            ['Equivalent working days', number.format(results.workingDays)],
            ['Technical team cost', euro.format(results.technicalCost)],
            ['HR screening cost', euro.format(results.hrCost)],
            ['Estimated annual recruitment cost', euro.format(results.annualCost)],
            ['Estimated annual team hours', `${number.format(results.annualHours)} h`],
          ]}/>
        </div>
      </div>
      <section className="workload-simulator" aria-labelledby={simulatorId}>
        <div>
          <h3 id={simulatorId}>What if you could reduce your interview workload?</h3>
          <CostField field={workloadField} {...fieldProps} slider/>
        </div>
        <div>
          <p className="workload-caption">Hypothetical workload reductions</p>
          <CostMetrics items={[
            ['Potential technical hours saved', `${number.format(results.potentialHoursSaved)} h`],
            ['Potential internal cost reduction', euro.format(results.potentialCostReduction)],
            ['Potential annual hours saved', `${number.format(results.potentialAnnualHoursSaved)} h`],
            ['Potential annual cost reduction', euro.format(results.potentialAnnualCostReduction)],
          ]}/>
        </div>
      </section>
      <p className="cost-disclaimer">Estimates are based on your inputs and represent illustrative internal recruitment resource costs. Actual costs and outcomes may vary. Potential workload reductions are hypothetical and do not represent guaranteed savings. Agency fees are excluded. Vacancy impact is calculated separately.</p>
    </>
  );
}
