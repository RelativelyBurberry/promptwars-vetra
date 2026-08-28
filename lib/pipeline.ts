export interface EvidenceItem {
  id: string
  source: 'resume' | 'transcript'
  quote: string
  timestamp?: string
  type: 'claim' | 'supporting' | 'questionable'
}

export interface CandidateProfile {
  candidate: string
  role: string
  skills: string[]
  experience: string[]
  claims: string[]
  evidence: EvidenceItem[]
}

export interface AgentOutput {
  id: string
  name: string
  role: string
  color: 'teal' | 'violet' | 'gold' | 'rose'
  initialScore: number
  currentScore: number
  confidence: 'Low' | 'Medium' | 'High'
  quote: string
  status: 'WAITING' | 'ANALYZING' | 'COMPLETE'
  evidence: EvidenceItem[]
  reasoning: string
  sees: string[]
  does_not_see: string[]
}

export interface DebateEvent {
  id: string
  agent: string
  role: string
  color: 'teal' | 'violet' | 'gold' | 'rose'
  message: string
  timestamp: string
  revisedScore?: { from: number; to: number }
  claimRef?: string
}

export interface FinalDecision {
  recommendation: 'ADVANCE' | 'REJECT' | 'HOLD'
  confidence: number
  reasoning: string
  strengths: string[]
  concerns: string[]
  unresolved_disagreement: string
  next_best_question: string
  agentPositions: { name: string; score: number; color: 'teal' | 'violet' | 'gold' | 'rose' }[]
}

export type PipelineStage =
  | 'INTAKE'
  | 'PROFILE_BUILDING'
  | 'PROFILE_READY'
  | 'TECHNICAL_ANALYZING'
  | 'HR_ANALYZING'
  | 'HIRING_MANAGER_ANALYZING'
  | 'SKEPTIC_ANALYZING'
  | 'INDEPENDENT_ANALYSIS_COMPLETE'
  | 'DEBATE_STARTED'
  | 'DEBATE_ROUND_1'
  | 'DEBATE_ROUND_2'
  | 'DEBATE_COMPLETE'
  | 'FINAL_REASONING'
  | 'FINAL_DECISION'
  | 'COMPLETE'

export interface PipelineEvent {
  stage: PipelineStage
  status: 'running' | 'complete'
  agent?: string
  message: string
  progress: number
  data?: any
}

export const MOCK_CANDIDATE: CandidateProfile = {
  candidate: 'Maya Chen',
  role: 'Senior Product Engineer',
  skills: [
    'Systems thinking',
    'Product engineering',
    'Technical leadership',
    'Distributed systems',
    'Product judgment'
  ],
  experience: [
    'Product engineering',
    'Platform / system architecture',
    'Cross-functional collaboration',
    'Migration & project ownership'
  ],
  claims: [
    'Owned zero-downtime live database migration serving 2M daily active users',
    'Led cross-functional team of 6 engineers to rewrite transaction pipeline',
    'Refactored data processing layer for high throughput peak loads'
  ],
  evidence: [
    {
      id: 'evidence-01',
      source: 'resume',
      quote: 'Led cross-functional team of 6 engineers to rewrite key transaction pipeline.',
      type: 'supporting'
    },
    {
      id: 'evidence-02',
      source: 'transcript',
      timestamp: '04:15',
      quote: 'We refactored our data processing layer to handle peak loads without dropping events.',
      type: 'supporting'
    },
    {
      id: 'evidence-03',
      source: 'transcript',
      timestamp: '09:40',
      quote: 'I communicate architecture decisions clearly to product managers so we balance velocity and stability.',
      type: 'supporting'
    },
    {
      id: 'evidence-04',
      source: 'resume',
      quote: 'Owned zero-downtime live database migration serving 2M daily active users.',
      type: 'claim'
    },
    {
      id: 'evidence-05',
      source: 'transcript',
      timestamp: '14:32',
      quote: 'I was part of the migration task force and handled the shadow testing phase.',
      type: 'questionable'
    }
  ]
}

export const INITIAL_AGENTS: AgentOutput[] = [
  {
    id: 'technical',
    name: 'Technical Agent',
    role: 'Systems & engineering',
    color: 'teal',
    initialScore: 82,
    currentScore: 74,
    confidence: 'Medium',
    quote: 'Strong systems thinking, but distributed systems depth is unproven.',
    status: 'WAITING',
    evidence: [MOCK_CANDIDATE.evidence[0], MOCK_CANDIDATE.evidence[1]],
    reasoning: 'Demonstrates solid architectural awareness and refactoring competence, but lacks proof of end-to-end distributed system ownership.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['hr_opinion', 'hiring_opinion', 'skeptic_opinion']
  },
  {
    id: 'experience',
    name: 'Experience Agent',
    role: 'Product & collaboration',
    color: 'violet',
    initialScore: 88,
    currentScore: 88,
    confidence: 'High',
    quote: 'Communicates complex ideas with unusual clarity.',
    status: 'WAITING',
    evidence: [MOCK_CANDIDATE.evidence[2]],
    reasoning: 'Strong evidence of cross-functional alignment, high communication clarity, and product intuition.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['technical_opinion', 'hiring_opinion', 'skeptic_opinion']
  },
  {
    id: 'growth',
    name: 'Growth Agent',
    role: 'Trajectory & potential',
    color: 'gold',
    initialScore: 91,
    currentScore: 91,
    confidence: 'High',
    quote: 'The candidate has compounded scope every 18 months.',
    status: 'WAITING',
    evidence: [MOCK_CANDIDATE.evidence[0]],
    reasoning: 'Consistent vertical trajectory, expanding project ownership, and strong potential for technical leadership.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['technical_opinion', 'hr_opinion', 'skeptic_opinion']
  },
  {
    id: 'risk',
    name: 'Risk Agent',
    role: 'Unknowns & red flags',
    color: 'rose',
    initialScore: 68,
    currentScore: 68,
    confidence: 'Medium',
    quote: 'One material gap: no evidence of owning a live migration.',
    status: 'WAITING',
    evidence: [MOCK_CANDIDATE.evidence[3], MOCK_CANDIDATE.evidence[4]],
    reasoning: 'Discrepancy detected between resume claim of live migration ownership and transcript statement indicating shadow testing involvement.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['technical_opinion', 'hr_opinion', 'hiring_opinion']
  }
]

export const DEBATE_EVENTS: DebateEvent[] = [
  {
    id: 'deb-01',
    agent: 'Technical Agent',
    role: 'Systems & engineering',
    color: 'teal',
    message: 'Strong systems thinking, but distributed systems depth is unproven.',
    timestamp: '00:01'
  },
  {
    id: 'deb-02',
    agent: 'Risk Agent',
    role: 'Unknowns & red flags',
    color: 'rose',
    message: 'I challenge that assessment slightly. The candidate claims ownership of a live migration, but neither the resume nor transcript provides evidence of operating that migration directly.',
    timestamp: '00:03',
    claimRef: 'evidence-04'
  },
  {
    id: 'deb-03',
    agent: 'Technical Agent',
    role: 'Systems & engineering',
    color: 'teal',
    message: 'That is a fair distinction. The evidence supports migration exposure during shadow testing [14:32], but not direct production ownership.',
    timestamp: '00:05',
    revisedScore: { from: 82, to: 74 }
  },
  {
    id: 'deb-04',
    agent: 'Growth Agent',
    role: 'Trajectory & potential',
    color: 'gold',
    message: "I agree with the Risk Agent on the evidence gap, but I don't believe it outweighs the candidate's demonstrated product judgment and rapid scope expansion.",
    timestamp: '00:07'
  },
  {
    id: 'deb-05',
    agent: 'Experience Agent',
    role: 'Product & collaboration',
    color: 'violet',
    message: 'The communication evidence remains strong across cross-functional leadership signals.',
    timestamp: '00:09'
  }
]

export const MOCK_FINAL_DECISION: FinalDecision = {
  recommendation: 'ADVANCE',
  confidence: 81,
  reasoning: 'Across independent evaluations, Maya demonstrates strong product judgment, communication, and expanding scope. The Risk Agent identified a material evidence gap around live migration ownership. During debate, the Technical Agent agreed that the claim was not fully verified in production and revised confidence from 82% to 74%. However, the gap is specific and testable rather than disqualifying. The evidence supports advancing the candidate to a structured technical interview focusing on live systems migration.',
  strengths: [
    'Clear cross-functional technical communication',
    'Demonstrated product judgment and platform refactoring',
    'Consistent scope expansion over 18-month cycles'
  ],
  concerns: [
    'Unproven direct ownership of live database migration (shadow testing exposure only)'
  ],
  unresolved_disagreement: 'Risk Agent maintains lower confidence (68%) on live production execution, while Growth Agent prioritizes high trajectory.',
  next_best_question: "Tell us about the hardest system you've had to migrate while it was live.",
  agentPositions: [
    { name: 'Technical Agent', score: 74, color: 'teal' },
    { name: 'Experience Agent', score: 88, color: 'violet' },
    { name: 'Growth Agent', score: 91, color: 'gold' },
    { name: 'Risk Agent', score: 68, color: 'rose' }
  ]
}

export const PIPELINE_SEQUENCE: PipelineEvent[] = [
  {
    stage: 'INTAKE',
    status: 'running',
    message: 'Receiving candidate packet for Maya Chen...',
    progress: 5
  },
  {
    stage: 'PROFILE_BUILDING',
    status: 'running',
    message: 'Extracting candidate claims from resume...',
    progress: 15
  },
  {
    stage: 'PROFILE_BUILDING',
    status: 'running',
    message: 'Cross-referencing interview transcript & timestamps...',
    progress: 25
  },
  {
    stage: 'PROFILE_BUILDING',
    status: 'running',
    message: 'Building evidence map and grounding references...',
    progress: 35
  },
  {
    stage: 'PROFILE_READY',
    status: 'complete',
    message: 'Candidate profile context ready for agent dispatch.',
    progress: 40,
    data: MOCK_CANDIDATE
  },
  {
    stage: 'TECHNICAL_ANALYZING',
    status: 'running',
    agent: 'technical',
    message: 'Technical Agent: Reviewing systems depth and architecture experience...',
    progress: 50
  },
  {
    stage: 'HR_ANALYZING',
    status: 'running',
    agent: 'experience',
    message: 'Experience Agent: Evaluating communication clarity and product sense...',
    progress: 60
  },
  {
    stage: 'HIRING_MANAGER_ANALYZING',
    status: 'running',
    agent: 'growth',
    message: 'Growth Agent: Assessing trajectory, potential, and scope expansion...',
    progress: 70
  },
  {
    stage: 'SKEPTIC_ANALYZING',
    status: 'running',
    agent: 'risk',
    message: 'Risk Agent: Searching for unsupported claims and evidence gaps...',
    progress: 80
  },
  {
    stage: 'INDEPENDENT_ANALYSIS_COMPLETE',
    status: 'complete',
    message: 'All 4 independent agent evaluations finished.',
    progress: 85,
    data: INITIAL_AGENTS
  },
  {
    stage: 'DEBATE_STARTED',
    status: 'running',
    message: 'Opening inter-agent debate protocol...',
    progress: 88
  },
  {
    stage: 'DEBATE_ROUND_1',
    status: 'running',
    message: 'Risk Agent challenging Technical Agent on migration claim [14:32]...',
    progress: 90
  },
  {
    stage: 'DEBATE_ROUND_2',
    status: 'running',
    message: 'Technical Agent agreeing and revising confidence: 82% → 74%.',
    progress: 94
  },
  {
    stage: 'DEBATE_COMPLETE',
    status: 'complete',
    message: 'Debate protocol finished. 3 claims surfaced, 1 score revised.',
    progress: 96,
    data: DEBATE_EVENTS
  },
  {
    stage: 'FINAL_REASONING',
    status: 'running',
    message: 'Synthesizing evidence quality and resolving agent disagreements...',
    progress: 98
  },
  {
    stage: 'FINAL_DECISION',
    status: 'complete',
    message: 'Final non-averaged hiring report generated.',
    progress: 100,
    data: MOCK_FINAL_DECISION
  },
  {
    stage: 'COMPLETE',
    status: 'complete',
    message: 'Evaluation pipeline complete.',
    progress: 100
  }
]
