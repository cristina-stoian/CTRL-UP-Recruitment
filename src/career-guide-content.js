/** @typedef {[title: string, detail: string]} GuidePoint */
/** @typedef {[name: string, value: 'Useful' | 'Optional' | 'Experience-dependent', detail: string, href: string]} Certification */
/**
 * @typedef {{
 *   tone: string,
 *   intro: string,
 *   reality: string,
 *   roles: GuidePoint[],
 *   skills: {technical: string[], interpersonal: string[], additional: string[], advanced: string[]},
 *   enjoyment: string[],
 *   hardTruth: string[],
 *   knowledge: {essential: string[], optional: string[]},
 *   roadmap: GuidePoint[],
 *   certifications: Certification[],
 *   certificationNote: string,
 *   interviews: GuidePoint[],
 *   progression: {from: string, paths: GuidePoint[]},
 *   misconceptions: GuidePoint[],
 *   future: {assisted: string, judgement: string}
 * }} CareerGuide
 */

/** @type {Record<string, CareerGuide>} */
export const careerGuideContent = {
  'software-engineering': {
    tone: 'peach',
    intro: 'Build software people can rely on, then keep it working as requirements, users and systems change. Explore where frontend, backend, full-stack and integration work differ.',
    reality: 'Engineers spend much of their time reading existing code, tracing bugs and deciding how to change a system safely. Shipping a feature includes tests, review, deployment and an explanation of how another person can maintain it.',
    roles: [
      ['Frontend engineer', 'Owns what users experience in the browser. Work includes accessible forms, component behaviour, performance, and clear states for slow or failed requests.'],
      ['Backend engineer', 'Owns application rules, data and interfaces. Typical decisions involve API contracts, permissions, database changes and recovery when a dependency fails.'],
      ['Full-stack engineer', 'Delivers changes across the interface and the service behind it. The balance between browser, API and data work depends on the team.'],
      ['Integration engineer', 'Connects independently changing systems. Mapping data, handling retries and investigating partial failures matter alongside writing the integration itself.'],
    ],
    skills: {
      technical: ['One language in depth', 'Git and code review', 'Debugging and tests', 'HTTP and API basics'],
      interpersonal: ['Explain trade-offs', 'Give specific feedback', 'Ask for examples', 'Write clear handovers'],
      additional: ['SQL and data modelling', 'Accessibility testing', 'CI pipelines', 'Production observability'],
      advanced: ['System design', 'Safe migrations', 'Performance diagnosis', 'Technical mentoring'],
    },
    enjoyment: [
      'You like narrowing down an unclear failure, testing a theory and finding evidence that changes your mind.',
      'You enjoy shaping behaviour within constraints and can revisit a design after reviewing it with other people.',
      'You can stay curious when most of the code you touch already exists and belongs to a shared system.',
    ],
    hardTruth: [
      'Legacy code, unclear requirements and slow test suites can take more time than building the feature itself.',
      'Production ownership may involve incident response or an on-call rotation. Ask how often it happens, what support is available and who owns recovery.',
      'Junior hiring can be competitive. A small project you can debug and explain gives reviewers concrete evidence of how you work.',
    ],
    knowledge: {
      essential: ['Read a stack trace and follow a request from input to output.', 'Use Git, validate inputs and write tests for a changed behaviour.', 'Know HTML, CSS and JavaScript for frontend roles, or HTTP and relational data basics for backend roles.'],
      optional: ['A second framework or language once your first stack is comfortable.', 'Containers and cloud deployment for teams that run their own services.', 'Queues and message contracts for integration work.'],
    },
    roadmap: [
      ['Learn one stack', 'Build a form or small API with version control. Explain validation, errors and how the code runs locally.'],
      ['Work through failures', 'Add tests and use browser developer tools or a debugger to reproduce a fault. Record the steps and the fix.'],
      ['Build a vertical slice', 'Ship a small app that handles loading, bad inputs and unavailable data. Write a README with setup steps and one trade-off.'],
      ['Prepare for review', 'Practise extending your project in a short session. Walk someone through a code review and explain what you would change with more time.'],
    ],
    certifications: [
      ['AWS Certified Developer – Associate', 'Optional', 'Relevant for backend or full-stack teams that deploy and troubleshoot applications on AWS.', 'https://aws.amazon.com/certification/certified-developer-associate/'],
      ['IAAP Certified Professional in Accessibility Core Competencies', 'Useful', 'Worth considering for frontend specialists who handle accessibility work. Pair it with examples you have tested using a keyboard and assistive technology.', 'https://www.accessibilityassociation.org/cpacc'],
    ],
    certificationNote: 'For general engineering roles, prioritise a readable code sample, testing evidence and a clear discussion of your decisions.',
    interviews: [
      ['Frontend exercise', 'Build or review a form with accessible labels, validation and a failed request. Explain how you would verify keyboard use and recovery.'],
      ['Backend exercise', 'Add an API endpoint or trace a data bug. Discuss permissions, input boundaries and what happens when two requests arrive together.'],
      ['Engineering judgement', 'Describe a change you reviewed or rolled back. Explain the evidence you gathered, what you communicated and how you reduced recurrence.'],
    ],
    progression: {
      from: 'Software engineer',
      paths: [
        ['Technical depth', 'Grow into a senior or staff engineer through complex changes, design reviews and ownership across services.'],
        ['Specialist practice', 'Develop depth in accessibility, performance, integrations or developer tooling, depending on the problems your teams face.'],
        ['People leadership', 'Move towards technical lead or engineering manager work when mentoring, team health and prioritisation become central to your contribution.'],
      ],
    },
    misconceptions: [
      ['“Most of the work is writing new code.”', 'Maintaining existing behaviour, reviewing changes and understanding production failures are part of shipping.'],
      ['“A long framework list means stronger fundamentals.”', 'Show how you trace a problem, choose a solution and verify that it works in a stack you know.'],
    ],
    future: {
      assisted: 'AI tools can draft tests, outline code changes and summarise unfamiliar modules. Use them with data and code your team has approved for the tool.',
      judgement: 'Engineers still need to decide what behaviour is correct, review security and accessibility, and verify performance and failure cases before release.',
    },
  },
  networking: {
    tone: 'green',
    intro: 'Keep services reachable and recoverable. This path covers enterprise networks and the systems people rely on to access, run and restore their work.',
    reality: 'A slow application may be a DNS issue, a routing change, a saturated link or a problem on the host. Infrastructure work starts with evidence from several layers, then follows a safe change, validation and a recovery plan.',
    roles: [
      ['Network engineer', 'Designs and operates connectivity. The work includes routing, segmentation, secure access and investigating why a connection works from one location and fails from another.'],
      ['Systems engineer', 'Owns how workloads run on servers or virtual machines. Typical responsibilities include identity, patching, backups, service health and recovery testing.'],
      ['Infrastructure operations specialist', 'Monitors shared systems, handles escalations and coordinates changes. Repeated incidents become candidates for automation, clearer ownership or a better runbook.'],
    ],
    skills: {
      technical: ['TCP/IP and subnetting', 'DNS and DHCP', 'Routing and switching', 'Linux or Windows administration'],
      interpersonal: ['Clear incident updates', 'Change handovers', 'Vendor coordination', 'Document decisions'],
      additional: ['Packet analysis', 'Virtualisation', 'PowerShell or Python', 'Backup verification'],
      advanced: ['Network architecture', 'Resiliency design', 'Automated configuration', 'Recovery planning'],
    },
    enjoyment: [
      'You enjoy ruling out causes with measurements and can stay methodical when several teams are waiting for an answer.',
      'You like having a visible plan for what changes, how to check it and how to roll it back.',
      'You are comfortable splitting time between technical detail and concise updates for people affected by an outage.',
    ],
    hardTruth: [
      'Some changes happen during maintenance windows. On-call and out-of-hours expectations vary by employer, so ask how the rotation and escalation work.',
      'Old devices, incomplete diagrams and delayed vendor fixes can restrict the technically cleanest solution.',
      'A small change to a shared service can affect many users. Preparation and careful verification are part of the responsibility.',
    ],
    knowledge: {
      essential: ['Trace DNS, addressing and routing between two network segments.', 'Read service logs, check permissions and verify a backup can be restored.', 'Explain the change, impact, verification and rollback before applying it.'],
      optional: ['BGP, WAN design or wireless planning for roles that use them.', 'Infrastructure as code and configuration management once you can explain the manual steps.', 'Storage and identity integrations for systems-heavy roles.'],
    },
    roadmap: [
      ['Trace the basics', 'Use a simulator or home lab to connect two subnets. Explain how addressing, DNS and a route affect the path.'],
      ['Operate a service', 'Run a Linux or Windows service in a virtual machine. Set access, log checks, monitoring and a backup.'],
      ['Practise recovery', 'Introduce a safe failure in your lab, restore service and record a change plan with evidence before and after the fix.'],
      ['Present your reasoning', 'Bring a small network diagram and recovery notes to an interview. Explain how you isolated a fault and when you would escalate.'],
    ],
    certifications: [
      ['Cisco CCNA', 'Useful', 'A practical syllabus for early networking roles that expect routing, switching and basic network services.', 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html'],
      ['Red Hat Certified System Administrator', 'Useful', 'Relevant for hands-on Linux administration, particularly at teams using Red Hat Enterprise Linux.', 'https://www.redhat.com/en/services/certification/rhcsa'],
      ['Cisco CCNP Enterprise', 'Experience-dependent', 'Consider it when enterprise routing and troubleshooting already form part of your responsibilities.', 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html'],
    ],
    certificationNote: 'Demonstrate the process as well as the syllabus. A lab walkthrough, a restore and a rollback explanation show how you handle live responsibilities.',
    interviews: [
      ['Connectivity scenario', 'A service works from the office but fails from another subnet. Explain your checks for name resolution, route, policy and the application listener.'],
      ['Systems exercise', 'A host runs out of disk space. Describe how you would find the cause, protect service data and verify the service after recovery.'],
      ['Change discussion', 'Walk through a maintenance change that affects users. Describe your rollback trigger, success checks and how you would notify others.'],
    ],
    progression: {
      from: 'Operations or network support',
      paths: [
        ['Network specialisation', 'Progress towards senior network engineer or network architect through design, migration and reliability ownership.'],
        ['Systems and platforms', 'Build depth in server, storage or identity operations, then take on automation and infrastructure platform design.'],
        ['Service leadership', 'Lead an operations team or service function through incident reviews, staffing, change quality and recovery planning.'],
      ],
    },
    misconceptions: [
      ['“Networking is mainly installing hardware.”', 'Operating networks also means understanding policies, traffic flows and how changes affect services.'],
      ['“Good operations teams fix everything manually.”', 'Repeatable checks, documented runbooks and small automation changes make recovery easier to share and verify.'],
    ],
    future: {
      assisted: 'AI can help summarise alerts, draft runbooks and propose configuration edits for a human to review in a lab.',
      judgement: 'The operator still verifies topology, access boundaries and rollback. Local context determines whether an apparently small change is safe.',
    },
  },
  'cloud-security': {
    tone: 'lilac',
    intro: 'Build and operate systems that teams can release safely, observe in production and protect. Cloud engineering, DevOps and cybersecurity each own different parts of that work.',
    reality: 'These teams manage change and risk in shared systems. Work includes reviewing access, improving deployment and monitoring, paying attention to cost, testing recovery and investigating signals with incomplete information.',
    roles: [
      ['Cloud engineer', 'Builds and operates cloud foundations such as accounts, network boundaries, identity, managed services and backups. Costs and ownership are part of the design.'],
      ['DevOps or platform engineer', 'Keeps builds and deployments reliable and helps teams ship consistently. The scope can include pipeline security, observability and shared deployment tooling.'],
      ['Cybersecurity analyst or engineer', 'Analysts triage alerts and investigate evidence. Engineers design controls, improve detection and help owners reduce exposure while keeping services usable.'],
    ],
    skills: {
      technical: ['Linux and networking', 'Identity and least privilege', 'Logging and alert triage', 'Change and recovery basics'],
      interpersonal: ['Clear risk explanations', 'Incident communication', 'Pair with service owners', 'Write usable runbooks'],
      additional: ['Terraform', 'CI/CD pipelines', 'Containers', 'Cloud cost monitoring'],
      advanced: ['Reliability objectives', 'Threat modelling', 'Detection engineering', 'Secure platform design'],
    },
    enjoyment: [
      'You enjoy understanding why a system failed and reducing the chance of a repeat through a small, measurable change.',
      'You can make a cautious decision with partial information and revisit it when logs, users or owners provide more evidence.',
      'You like learning across application, infrastructure and security boundaries and sharing what others can verify.',
    ],
    hardTruth: [
      'Alert queues can contain a lot of noise. Useful triage requires patience, good evidence and a clear escalation threshold.',
      'Some roles include on-call or scheduled releases. Ask who owns incidents, how disruption is handled and what can be improved after recovery.',
      'Cloud tools and security practices change continuously. A list of services is easier to learn than the habits needed to operate them safely.',
    ],
    knowledge: {
      essential: ['Understand HTTP, networking and operating-system basics before relying on a cloud console.', 'Explain least privilege, secrets handling and why access needs to be audited.', 'Interpret a log, distinguish an alert from evidence and describe a safe recovery.'],
      optional: ['Use infrastructure as code and container orchestration for platform-heavy roles.', 'Learn one cloud provider in depth when the target role relies on it.', 'Explore identity governance, endpoint telemetry or compliance for relevant security specialisms.'],
    },
    roadmap: [
      ['Build a foundation', 'Create an isolated lab with a small service, separate accounts and basic network rules. Document what each identity can access.'],
      ['Deploy and observe', 'Automate a test deployment, collect logs and set a meaningful alert. Track cost and clean up unused resources.'],
      ['Practise a safe incident', 'Simulate a failed release or triage a benign sample alert. Write down evidence, impact, response and one improvement.'],
      ['Show your chosen track', 'Present a cloud design, a repeatable pipeline or a defensive incident report. Explain permissions, rollback and how you tested your claims.'],
    ],
    certifications: [
      ['AWS Certified Solutions Architect – Associate', 'Useful', 'A structured way to cover AWS architecture concepts if the roles you want use AWS.', 'https://aws.amazon.com/certification/certified-solutions-architect-associate/'],
      ['ISC2 Certified in Cybersecurity', 'Optional', 'Useful vocabulary for early security work, alongside practice with logs, access reviews and incident scenarios.', 'https://www.isc2.org/certifications/cc'],
      ['Certified Kubernetes Administrator', 'Experience-dependent', 'Worth considering when you can already deploy, observe and troubleshoot workloads in a practice cluster.', 'https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/'],
      ['ISC2 CISSP', 'Experience-dependent', 'Relevant for experienced practitioners working on security design or programme responsibility. Review the issuer’s experience requirements.', 'https://www.isc2.org/certifications/cissp'],
    ],
    certificationNote: 'Combine study with hands-on evidence. A reviewer can assess a safe deployment, an access decision or a well-written incident summary.',
    interviews: [
      ['Cloud design', 'Design a small service with restricted access and recovery. Explain the boundaries, failure modes, ownership and cost trade-offs.'],
      ['Pipeline incident', 'A release fails after deployment. Describe how you would use signals to decide whether to roll back, then verify the recovery.'],
      ['Defensive triage', 'Review a sample suspicious-login alert. Identify evidence to request, who to involve and how to avoid locking out legitimate users.'],
    ],
    progression: {
      from: 'Cloud, platform or security practitioner',
      paths: [
        ['Cloud and reliability', 'Move towards senior cloud engineer, platform architect or site reliability engineering by owning services and their failure modes.'],
        ['Security specialisation', 'Build depth in detection, cloud security, identity or incident response through evidence handling and control design.'],
        ['Team leadership', 'Lead platform or security teams when prioritising risk, developing people and coordinating incident response become the core work.'],
      ],
    },
    misconceptions: [
      ['“Cybersecurity is mostly breaking into systems.”', 'Many security roles focus on defensive evidence, access controls, coordination and communicating risk.'],
      ['“DevOps is a set of tools.”', 'A pipeline is a tool. The work is helping teams change systems safely, observe what happened and recover when necessary.'],
    ],
    future: {
      assisted: 'AI can suggest pipeline changes, group alerts and draft incident notes from approved inputs. Treat summaries as leads to verify against evidence.',
      judgement: 'Designing access boundaries, weighing containment against impact and deciding how to recover still require service context and accountability.',
    },
  },
  'project-management': {
    tone: 'yellow',
    intro: 'Help teams make realistic commitments, work through dependencies and explain what changed. Project delivery, programme coordination and Scrum facilitation each require a different scope of responsibility.',
    reality: 'Delivery work involves finding out which decisions are blocked, who owns them and what happens if a plan slips. Evidence comes from the work and the teams doing it. A useful update makes the next decision clear.',
    roles: [
      ['Project manager', 'Coordinates a defined delivery outcome, dates, risks and constraints. Examples include planning a rollout, flagging a budget change and getting acceptance from the people using the result.'],
      ['Programme manager', 'Coordinates related projects and their shared outcomes. The role deals with cross-team dependencies, priorities, funding decisions and benefits beyond one delivery plan.'],
      ['Scrum Master', 'Helps a Scrum team improve its effectiveness. The work includes facilitating useful conversations, helping remove impediments and coaching the team and its organisation.'],
    ],
    skills: {
      technical: ['Dependency mapping', 'Risk and issue logs', 'Planning and sequencing', 'Delivery metrics'],
      interpersonal: ['Facilitation', 'Negotiation', 'Clear escalation', 'Handle disagreement'],
      additional: ['Budget tracking', 'Change management', 'Jira or Azure DevOps', 'Workshop design'],
      advanced: ['Programme governance', 'Benefits tracking', 'Portfolio decisions', 'Cross-team trade-offs'],
    },
    enjoyment: [
      'You enjoy turning a vague problem into a decision with an owner, evidence and a workable next step.',
      'You can hear conflicting stakeholder priorities and help people agree on what to protect if plans move.',
      'You like improving how groups work and can make progress without directly controlling everyone involved.',
    ],
    hardTruth: [
      'You may carry delivery accountability while teams, budgets and suppliers report to other people.',
      'Plans change. A late dependency, staffing loss or unclear scope can force an unpopular conversation before you have complete information.',
      'Calendar load is real. Protecting focused work and replacing recurring status meetings with useful written updates takes persistence.',
    ],
    knowledge: {
      essential: ['Write a clear outcome, set constraints and identify owners for decisions and risks.', 'Distinguish a project issue from a risk and identify the dependencies that change the schedule.', 'Understand iterative delivery and the Scrum accountabilities if applying for a Scrum Master role.'],
      optional: ['Portfolio reporting, financial tracking or vendor management where the scope needs it.', 'Flow metrics and workshop techniques for facilitation-heavy roles.', 'Benefits mapping and governance for programme roles.'],
    },
    roadmap: [
      ['Coordinate a small outcome', 'Take a bounded change or volunteer project. Define success, people involved, dependencies and the decisions you need.'],
      ['Keep the plan useful', 'Use a decision log and a short status update. Practise changing one plan after new evidence and explaining the impact.'],
      ['Practise facilitation', 'Run a retrospective or planning conversation. Ask for feedback and follow up on one improvement with an owner.'],
      ['Bring a delivery case', 'Anonymise a plan, risk or timeline change. Explain what you would do differently and how you verified the outcome.'],
    ],
    certifications: [
      ['PMI Certified Associate in Project Management', 'Optional', 'A starting syllabus for project methods if you are moving into a coordinator role.', 'https://www.pmi.org/certifications/certified-associate-capm'],
      ['Scrum.org Professional Scrum Master I', 'Useful', 'Relevant when you want to understand Scrum accountabilities and facilitation in a Scrum team.', 'https://www.scrum.org/assessments/professional-scrum-master-i-certification'],
      ['PMI Project Management Professional', 'Experience-dependent', 'Consider it for organisations that request formal project management experience and credentials.', 'https://www.pmi.org/certifications/project-management-pmp'],
      ['PMI Program Management Professional', 'Experience-dependent', 'Best matched to a record of leading related projects and managing programme outcomes.', 'https://www.pmi.org/certifications/program-management-pgmp'],
    ],
    certificationNote: 'Use an example of a delivery decision, a dependency you managed or a workshop outcome to show how the methods work in context.',
    interviews: [
      ['Project case', 'A supplier will miss a date two teams depend on. Identify options, explain the impact and draft a short escalation with a decision request.'],
      ['Scrum facilitation', 'A retrospective keeps surfacing the same issue. Explain how you would support the team in agreeing on a testable improvement.'],
      ['Programme scenario', 'Two projects need the same specialists at once. Explain which decision belongs to the programme and how you would present the trade-offs.'],
    ],
    progression: {
      from: 'Project coordination or team facilitation',
      paths: [
        ['Project delivery', 'Take on a broader project scope and advance through more complex releases, vendors and stakeholder groups.'],
        ['Programme and portfolio', 'Coordinate interdependent projects, then take responsibility for programme benefits or portfolio prioritisation.'],
        ['Agile facilitation', 'Build experience as a Scrum Master and extend into multi-team facilitation or coaching where the work calls for it.'],
      ],
    },
    misconceptions: [
      ['“Delivery management is keeping the board up to date.”', 'A board makes work visible. Delivery relies on resolving dependencies, getting decisions and following through.'],
      ['“The Scrum Master assigns the team its tasks.”', 'Scrum teams manage their own work. The Scrum Master helps the team improve how it works.'],
    ],
    future: {
      assisted: 'AI can draft status summaries, organise meeting notes and suggest dependencies worth checking against the actual plan.',
      judgement: 'The role still requires deciding which risk to escalate, gaining agreement from people with different incentives and owning the situation when plans change.',
    },
  },
  'business-product': {
    tone: 'pink',
    intro: 'Work out which problem is worth solving, what a useful solution would change and how the team will tell. Business analysis, product ownership and product management approach those questions from different positions.',
    reality: 'The work starts with competing requests, incomplete data and people who use different words for the same process. Product and analysis practitioners make those differences explicit, test assumptions and give a team enough clarity to make a decision.',
    roles: [
      ['Business analyst', 'Investigates business processes, data and rules. Outputs may include process maps, decision rules, acceptance examples and options for stakeholders to compare.'],
      ['Product owner', 'Makes backlog ordering and product goals clear to the team. In Scrum, the product owner is accountable for maximising the value that comes from the team’s work.'],
      ['Product manager', 'Decides which user or business outcomes to pursue, often through discovery, prioritisation and measurement. Scope can span several teams or markets.'],
    ],
    skills: {
      technical: ['Process modelling', 'Requirements discovery', 'Acceptance criteria', 'Basic data interpretation'],
      interpersonal: ['Interview and listen', 'Facilitate trade-offs', 'Write clear decisions', 'Present evidence'],
      additional: ['SQL', 'Prototyping', 'Experiment design', 'Product analytics'],
      advanced: ['Outcome strategy', 'Complex domain modelling', 'Portfolio prioritisation', 'Measure product effects'],
    },
    enjoyment: [
      'You like asking for a concrete example when people give different accounts of how the same process works.',
      'You can live with ambiguity long enough to learn and still decide when further research stops paying off.',
      'You enjoy balancing user needs, technical constraints and business costs, including saying which idea should wait.',
    ],
    hardTruth: [
      'Stakeholders may want contradictory outcomes. Resolving those differences can take longer than writing the requirements.',
      'Access to users and reliable metrics varies. Sometimes you must make a limited decision and set a sensible way to verify it later.',
      'Your title can hide the actual scope. Ask who controls priorities, what data is available and which outcomes you can influence.',
    ],
    knowledge: {
      essential: ['Describe a workflow with examples, exceptions and a clear success condition.', 'Separate a desired outcome from one suggested feature and document assumptions.', 'Understand backlog ordering, acceptance criteria and elementary product metrics.'],
      optional: ['Learn SQL, event instrumentation or prototyping when the team uses them.', 'Use process notation or domain modelling for complex business rules.', 'Study experimentation, pricing or market discovery for product strategy roles.'],
    },
    roadmap: [
      ['Investigate one workflow', 'Pick a real process you can observe with permission. Interview a user, map the steps and log where you still lack evidence.'],
      ['Make a choice explicit', 'Compare two improvements. Write a product goal, an outcome measure and acceptance examples for the chosen change.'],
      ['Try an artefact', 'Use a prototype, process simulation or sample data to test an assumption. Document what changed after feedback.'],
      ['Prepare a decision story', 'Show the evidence, the option you dropped and an outcome you would monitor. Practise explaining your reasoning to an engineer and a stakeholder.'],
    ],
    certifications: [
      ['IIBA Entry Certificate in Business Analysis', 'Optional', 'A structured starting point for analysis techniques when you are learning the discipline.', 'https://www.iiba.org/business-analysis-certifications/ecba/'],
      ['Scrum.org Professional Scrum Product Owner I', 'Useful', 'Relevant to product ownership in Scrum, particularly backlog ordering and the product owner’s accountabilities.', 'https://www.scrum.org/assessments/professional-scrum-product-owner-i-certification'],
      ['IIBA Certified Business Analysis Professional', 'Experience-dependent', 'A credential for experienced business analysts. Review the requirements and match it to the roles you are pursuing.', 'https://www.iiba.org/business-analysis-certifications/cbap/'],
    ],
    certificationNote: 'For product roles, a clear account of discovery, a hard prioritisation choice and what you learned from an outcome helps show your practice.',
    interviews: [
      ['Analysis case', 'Two teams calculate the same metric differently. Explain how you would trace its definition, find exceptions and agree on testable rules.'],
      ['Product prioritisation', 'One large customer wants a feature that delays a reliability improvement. Explain how you would compare impact and make a decision visible.'],
      ['Evidence discussion', 'Describe an assumption that changed after a user interview or data review. Explain your next action and how you checked it.'],
    ],
    progression: {
      from: 'Analysis or product delivery',
      paths: [
        ['Analysis specialism', 'Progress into senior business analysis, domain analysis or solution design by owning complex rules and change across teams.'],
        ['Product ownership', 'Take responsibility for ordering work and product goals, then expand towards multi-team product management where scope allows.'],
        ['Product strategy', 'Move into senior or group product management through discovery, outcome ownership and decisions across a broader portfolio.'],
      ],
    },
    misconceptions: [
      ['“A business analyst writes down requests.”', 'Analysis includes testing assumptions, mapping exceptions and clarifying what a useful change would achieve.'],
      ['“Product work is mainly making roadmap slides.”', 'The roadmap reflects decisions about user problems, sequencing, evidence and which work the team can take on.'],
    ],
    future: {
      assisted: 'AI can group research notes, draft acceptance examples and suggest useful follow-up questions from material approved for the tool.',
      judgement: 'Interpreting messy evidence, checking which users are missing from the data and choosing where to spend scarce team capacity still call for human judgement.',
    },
  },
  'technical-leadership': {
    tone: 'orange',
    intro: 'Take responsibility for the way teams deliver technical work, make decisions and handle trade-offs. Delivery management, engineering management and technical leadership carry different kinds of accountability.',
    reality: 'A leader needs to make risks visible early, explain choices in terms other teams can use and follow through after a decision. Teams also need time to fix recurring problems in the way they build, deliver and support systems.',
    roles: [
      ['Technical delivery manager', 'Coordinates releases, dependencies and commitments across engineering teams. A good delivery plan names the decision owner, the risk and the capacity available.'],
      ['Engineering manager', 'Owns team capability and health through hiring, feedback, development and planning. Technical judgement still matters when prioritising reliability or managing capacity.'],
      ['Technical lead', 'Sets engineering direction through design decisions, reviews, mentorship and guidance during incidents. Formal line-management responsibility varies by team.'],
    ],
    skills: {
      technical: ['System design literacy', 'Release and dependency planning', 'Reliability trade-offs', 'Risk and capacity tracking'],
      interpersonal: ['Coaching and feedback', 'Delegate decisions', 'Resolve disagreements', 'Communicate uncertainty'],
      additional: ['Service reporting', 'Hiring and onboarding', 'Financial planning', 'Architecture decision records'],
      advanced: ['Organisational design', 'Multi-team ownership', 'Technical strategy', 'Portfolio trade-offs'],
    },
    enjoyment: [
      'You like helping several people make a decision together, even when your own contribution is less visible.',
      'You can take responsibility for a difficult call, explain the trade-off and invite feedback when the outcome is uncertain.',
      'You find satisfaction in people growing, teams working through incidents together and recurring problems becoming easier to handle.',
    ],
    hardTruth: [
      'Leadership comes with more coordination, feedback and accountability. Time available for hands-on technical work varies by role.',
      'You may be responsible for delivery when priorities, staffing or timing changed outside your control. Naming the constraint early matters.',
      'People management means handling disagreements, performance concerns and difficult hiring choices with care and consistency.',
    ],
    knowledge: {
      essential: ['Provide an example of technical or delivery work you owned end to end.', 'Explain how you made a risk visible and how a team validated a release or recovery.', 'Understand delegation and feedback for management roles, and design review and operational ownership for technical leads.'],
      optional: ['Service management, budget planning or portfolio governance for delivery roles.', 'Formal coaching and interviewing practice for people managers.', 'Architecture and wider systems design for senior individual contributors.'],
    },
    roadmap: [
      ['Own a bounded change', 'Lead a small release, incident review or cross-team decision. Agree what success looks like and record the constraints.'],
      ['Make your work reusable', 'Write a decision record, release plan or recovery checklist that another person can follow. Ask where the handoff breaks down.'],
      ['Support someone else', 'Coach a teammate through a review or delegate a decision with clear boundaries. Follow up on feedback and what changed.'],
      ['Prepare scope examples', 'Bring anonymised examples of a difficult call, how you supported a team and the evidence you used to assess the outcome.'],
    ],
    certifications: [
      ['ITIL Foundation (Version 5)', 'Optional', 'Relevant when a delivery or operations role uses structured service management practices.', 'https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-5-foundation-version-50-4154'],
      ['PMI Project Management Professional', 'Experience-dependent', 'Relevant to technical delivery roles with formal project governance and appropriate prior delivery experience.', 'https://www.pmi.org/certifications/project-management-pmp'],
      ['AWS Certified Solutions Architect – Professional', 'Experience-dependent', 'Useful for technical leads responsible for AWS architecture who already have experience designing and operating those systems.', 'https://aws.amazon.com/certification/certified-solutions-architect-professional/'],
    ],
    certificationNote: 'Leadership interviews rely on examples of real decisions, follow-through and how you supported other people. Choose a credential that fits the responsibility.',
    interviews: [
      ['Technical decision', 'Two services need an integration and a team is near capacity. Describe design options, how you would decide and how you would manage rollout risk.'],
      ['Delivery scenario', 'A major release is slipping across three teams. Explain what you need to verify, which trade-offs to surface and who owns the decision.'],
      ['People scenario', 'Describe feedback you gave or received in a difficult situation. Explain what changed and how you checked that the person or team was supported.'],
    ],
    progression: {
      from: 'Experienced engineer or delivery practitioner',
      paths: [
        ['Technical leadership', 'Grow from technical lead into staff engineer, principal engineer or architect through decisions that improve multiple teams’ systems.'],
        ['Engineering management', 'Progress into engineering manager or head of engineering through coaching, team design, hiring and responsibility for delivery health.'],
        ['Delivery leadership', 'Grow into senior delivery or programme leadership by coordinating larger changes, funding decisions and cross-team commitments.'],
      ],
    },
    misconceptions: [
      ['“Management is the next step for every senior engineer.”', 'Staff, principal and architecture paths give experienced engineers room to lead through technical work.'],
      ['“The tech lead should make every technical decision.”', 'A strong lead shares decision-making, clarifies boundaries and helps teammates take ownership.'],
    ],
    future: {
      assisted: 'AI can draft status notes, summarise risk registers and outline design alternatives for review with the people who own the work.',
      judgement: 'Prioritising people and capacity, coaching, making uncomfortable trade-offs and taking responsibility for outcomes still depend on context and trust.',
    },
  },
};
