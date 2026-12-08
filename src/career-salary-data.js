const haysGuide = 'https://image.email.hays.com/lib/fe4515707564057c751477/m/1/03c1943f-5817-4f9f-96cb-0d9e58683058.pdf';

export const salarySources = {
  net: {
    title: 'Reported net pay',
    unit: 'RON net / month',
    source: 'eJobs Salary Guide 2026',
    date: '27 July 2026',
    href: 'https://cariera.ejobs.ro/salarii-romania-ghidul-salarial-ejobs-2026/',
    method: 'Averages of reported take-home pay across experience levels. The published figures have no contract-type split.',
  },
  gross: {
    title: 'Employment contract',
    unit: 'RON gross / month',
    source: 'Hays Romania Salary Guide 2026',
    date: '2026 edition, based on 2025 market data',
    href: `${haysGuide}#page=40`,
    method: 'Base salary ranges for full-time employment. Bonuses and benefits sit outside these figures.',
  },
  b2b: {
    title: 'B2B contracting',
    unit: 'RON / billable hour',
    source: 'Hays Romania Salary Guide 2026',
    date: '2026 edition, based on 2025 market data',
    href: `${haysGuide}#page=43`,
    method: 'Billing rates before contractor taxes and costs. The source groups experience levels and notes that VAT may apply. Compare rates alongside billable time, leave and contract terms.',
  },
};

/** @typedef {[role: string, level: string, low: number, high?: number]} SalaryRow */
/** @typedef {{rows: SalaryRow[], href?: string}} SalarySeries */

/** @type {Record<string, Partial<Record<'net' | 'gross' | 'b2b', SalarySeries>>>} */
export const salaryBenchmarks = {
  'software-engineering': {
    net: {rows: [
      ['Frontend developer', 'All levels', 7850],
      ['Backend developer', 'All levels', 9000],
      ['Full-stack developer', 'All levels', 8800],
    ]},
    gross: {rows: [
      ['Java developer', 'Junior', 8400, 21500],
      ['Java developer', 'Mid-level', 17700, 32200],
      ['Java developer', 'Senior', 31300, 46900],
      ['.NET developer', 'Junior', 8400, 17600],
      ['.NET developer', 'Mid-level', 16600, 27500],
      ['.NET developer', 'Senior', 26900, 37300],
    ]},
    b2b: {rows: [
      ['Java developer', 'Level unspecified', 220, 300],
      ['Full-stack developer', 'Level unspecified', 230, 320],
      ['.NET developer', 'Level unspecified', 200, 270],
    ]},
  },
  networking: {
    net: {rows: [
      ['Network engineer', 'All levels', 9000],
      ['Systems engineer', 'All levels', 11000],
      ['IT administrator', 'All levels', 10000],
    ]},
    gross: {
      href: `${haysGuide}#page=41`,
      rows: [
        ['Systems administrator', 'Junior', 8400, 14000],
        ['Systems administrator', 'Mid-level', 12500, 16400],
        ['Systems administrator', 'Senior', 16100, 28000],
        ['Systems engineer', 'Junior', 10600, 16800],
        ['Systems engineer', 'Mid-level', 13100, 18700],
        ['Systems engineer', 'Senior', 18000, 31700],
      ],
    },
    b2b: {rows: [
      ['Network engineer', 'Level unspecified', 150, 220],
      ['Systems engineer', 'Level unspecified', 150, 190],
    ]},
  },
  'cloud-security': {
    net: {rows: [['DevOps engineer', 'All levels', 9300]]},
    gross: {rows: [
      ['DevOps engineer', 'Junior', 14700, 23000],
      ['DevOps engineer', 'Mid-level', 21900, 34800],
      ['DevOps engineer', 'Senior', 34100, 47800],
      ['Cloud engineer', 'Junior', 16300, 25400],
      ['Cloud engineer', 'Mid-level', 24600, 33200],
      ['Cloud engineer', 'Senior', 32200, 46200],
    ]},
    b2b: {rows: [
      ['DevOps engineer', 'Level unspecified', 220, 300],
      ['Security engineer', 'Level unspecified', 180, 250],
      ['IAM consultant', 'Level unspecified', 210, 250],
    ]},
  },
  'project-management': {
    net: {rows: [['Software project manager', 'All levels', 9500]]},
    gross: {rows: [
      ['Project manager', 'Junior', 17200, 31600],
      ['Project manager', 'Mid-level', 23900, 33300],
      ['Project manager', 'Senior', 29000, 39900],
      ['Scrum Master', 'Junior', 7500, 15300],
      ['Scrum Master', 'Mid-level', 14200, 31000],
      ['Scrum Master', 'Senior', 24500, 30400],
    ]},
    b2b: {rows: [
      ['Project manager', 'Level unspecified', 200, 260],
      ['Scrum Master', 'Level unspecified', 200, 260],
      ['PMO', 'Level unspecified', 160, 210],
    ]},
  },
  'business-product': {
    net: {rows: [['Product owner', 'All levels', 10300]]},
    gross: {rows: [
      ['Business analyst', 'Junior', 10800, 19900],
      ['Business analyst', 'Mid-level', 16000, 26100],
      ['Business analyst', 'Senior', 22000, 33500],
    ]},
    b2b: {rows: [
      ['Technical & business analyst', 'Level unspecified', 200, 250],
      ['Product owner', 'Level unspecified', 230, 270],
    ]},
  },
  'technical-leadership': {
    b2b: {rows: [
      ['Delivery manager', 'Level unspecified', 270, 330],
      ['Solution architect', 'Level unspecified', 200, 280],
    ]},
  },
};
