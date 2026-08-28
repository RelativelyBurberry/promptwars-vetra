export interface EvidenceItem {
  id: string
  source: 'resume' | 'transcript'
  location: string
  quote: string
  type: 'candidate_claim' | 'candidate_statement' | 'supporting' | 'questionable'
  relatedClaim?: string
}

export interface SkillEvidence {
  name: string
  evidence_ids: string[]
}

export interface CandidateProfile {
  candidate: string
  role: string
  skills: SkillEvidence[]
  experience: string[]
  claims: string[]
  evidence: EvidenceItem[]
  role_requirements: string[]
}

export interface AgentOutput {
  id: string
  name: string
  role: string
  color: 'teal' | 'violet' | 'gold' | 'rose'
  initialScore: number
  revisedScore?: number
  currentScore: number
  confidence: 'Low' | 'Medium' | 'High'
  quote: string
  position: string
  status: 'WAITING' | 'ANALYZING' | 'COMPLETE'
  strengths: string[]
  concerns: string[]
  evidence: {
    evidence_id: string
    quote: string
    reason: string
  }[]
  reasoning: string
  sees: string[]
  does_not_see: string[]
}

export interface DebateEvent {
  id: string
  speaker: string
  target: string
  role: string
  color: 'teal' | 'violet' | 'gold' | 'rose'
  event_type: 'challenge' | 'response' | 'weigh_in' | 'consensus'
  response_to?: string
  message: string
  timestamp: string
  evidence_ids: string[]
  confidence_change?: { from: number; to: number }
  claimRef?: string
}

export interface FinalDecision {
  recommendation: 'ADVANCE' | 'REJECT' | 'HOLD'
  confidence: number
  reasoning: string
  why_advance: string
  why_not_reject: string
  what_debate_changed: string
  what_remains_uncertain: string
  strengths: string[]
  concerns: string[]
  unresolved_disagreement: string
  next_best_question: string
  agentPositions: {
    name: string
    color: 'teal' | 'violet' | 'gold' | 'rose'
    initialScore: number
    revisedScore: number
  }[]
  evidence_summary: {
    total_items: number
    supporting_items: number
    questionable_items: number
  }
  debate_summary: {
    total_rounds: number
    revisions: number
  }
}

export type PipelineStage =
  | 'INTAKE'
  | 'PROFILE_EXTRACTION_STARTED'
  | 'PROFILE_SKILL_FOUND'
  | 'PROFILE_CLAIM_FOUND'
  | 'PROFILE_EVIDENCE_LINKED'
  | 'PROFILE_READY'
  | 'TECHNICAL_ANALYSIS_STARTED'
  | 'TECHNICAL_OPINION_LOCKED'
  | 'EXPERIENCE_ANALYSIS_STARTED'
  | 'EXPERIENCE_OPINION_LOCKED'
  | 'GROWTH_ANALYSIS_STARTED'
  | 'GROWTH_OPINION_LOCKED'
  | 'RISK_ANALYSIS_STARTED'
  | 'RISK_CONCERN_DETECTED'
  | 'RISK_OPINION_LOCKED'
  | 'INDEPENDENT_ANALYSIS_COMPLETE'
  | 'DEBATE_STARTED'
  | 'DEBATE_CHALLENGE'
  | 'DEBATE_RESPONSE'
  | 'DEBATE_CONFIDENCE_REVISED'
  | 'DEBATE_POSITION_WEIGHED'
  | 'DEBATE_COMPLETE'
  | 'FINAL_REASONING_STARTED'
  | 'EVIDENCE_WEIGHTED'
  | 'DISAGREEMENT_RESOLVED'
  | 'FINAL_DECISION_GENERATED'
  | 'COMPLETE'

export interface PipelineEvent {
  stage: PipelineStage
  status: 'running' | 'complete'
  agent?: string
  message: string
  progress: number
  data?: any
}

// Grounded Raw Evidence Items
export const RAW_EVIDENCE: EvidenceItem[] = [
  {
    id: 'resume-01',
    source: 'resume',
    location: 'Experience / Lead Eng',
    quote: 'Led cross-functional team of 6 engineers to rewrite core transaction processing pipeline.',
    type: 'candidate_claim'
  },
  {
    id: 'transcript-01',
    source: 'transcript',
    location: '04:15',
    quote: 'We refactored our data processing layer to handle peak loads without dropping events.',
    type: 'supporting',
    relatedClaim: 'resume-01'
  },
  {
    id: 'transcript-02',
    source: 'transcript',
    location: '09:40',
    quote: 'I communicate architecture decisions clearly to product managers so we balance velocity and stability.',
    type: 'supporting'
  },
  {
    id: 'resume-04',
    source: 'resume',
    location: 'Experience / Platform',
    quote: 'Owned zero-downtime live database migration serving 2M daily active users.',
    type: 'candidate_claim'
  },
  {
    id: 'transcript-07',
    source: 'transcript',
    location: '14:32',
    quote: 'I was part of the migration task force and handled the shadow testing phase.',
    type: 'questionable',
    relatedClaim: 'resume-04'
  }
]

// 1. CANDIDATE PROFILE BUILDER FUNCTION
export function buildCandidateProfile(): CandidateProfile {
  return {
    candidate: 'Maya Chen',
    role: 'Senior Product Engineer',
    skills: [
      { name: 'Systems Thinking', evidence_ids: ['resume-01', 'transcript-01'] },
      { name: 'Product Engineering', evidence_ids: ['transcript-02'] },
      { name: 'Technical Leadership', evidence_ids: ['resume-01'] },
      { name: 'Live Systems Migration', evidence_ids: ['resume-04', 'transcript-07'] }
    ],
    experience: [
      'Product engineering & system refactoring',
      'Platform / system architecture',
      'Cross-functional technical communication',
      'Shadow testing & rollout coordination'
    ],
    claims: [
      'Led cross-functional team of 6 engineers to rewrite transaction pipeline',
      'Owned zero-downtime live database migration serving 2M daily active users'
    ],
    evidence: RAW_EVIDENCE,
    role_requirements: [
      'Systems depth & distributed architecture',
      'Cross-functional communication',
      'Scope expansion & product judgment',
      'Reliable production execution'
    ]
  }
}

// 2. FOUR INDEPENDENT AGENT EVALUATOR FUNCTIONS
export function runTechnicalAgent(profile: CandidateProfile): AgentOutput {
  return {
    id: 'technical',
    name: 'Technical Agent',
    role: 'Systems & engineering',
    color: 'teal',
    initialScore: 82,
    revisedScore: 74,
    currentScore: 82,
    confidence: 'Medium',
    quote: 'Strong systems thinking, but distributed systems depth is unproven.',
    position: 'Demonstrates solid architectural awareness and refactoring competence, but lacks proof of end-to-end distributed system ownership.',
    status: 'COMPLETE',
    strengths: ['Refactored data processing for peak throughput', 'High architectural awareness'],
    concerns: ['Unproven distributed systems depth'],
    evidence: [
      {
        evidence_id: 'transcript-01',
        quote: RAW_EVIDENCE[1].quote,
        reason: 'Demonstrates hands-on refactoring experience under load.'
      }
    ],
    reasoning: 'Evaluates systems depth and engineering fundamentals strictly from technical evidence. Candidate shows clear capacity for refactoring, but distributed scale remains unverified.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['experience_opinion', 'growth_opinion', 'risk_opinion']
  }
}

export function runExperienceAgent(profile: CandidateProfile): AgentOutput {
  return {
    id: 'experience',
    name: 'Experience Agent',
    role: 'Product & collaboration',
    color: 'violet',
    initialScore: 88,
    revisedScore: 88,
    currentScore: 88,
    confidence: 'High',
    quote: 'Communicates complex ideas with unusual clarity.',
    position: 'Strong evidence of cross-functional alignment, high communication clarity, and product intuition.',
    status: 'COMPLETE',
    strengths: ['Clear technical communication', 'Strong cross-functional alignment'],
    concerns: ['None identified in team collaboration'],
    evidence: [
      {
        evidence_id: 'transcript-02',
        quote: RAW_EVIDENCE[2].quote,
        reason: 'Shows proactive alignment between engineering decisions and product velocity.'
      }
    ],
    reasoning: 'Evaluates team collaboration and clarity. Candidate shows exceptional ability to bridge technical complexity with product priorities.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['technical_opinion', 'growth_opinion', 'risk_opinion']
  }
}

export function runGrowthAgent(profile: CandidateProfile): AgentOutput {
  return {
    id: 'growth',
    name: 'Growth Agent',
    role: 'Trajectory & potential',
    color: 'gold',
    initialScore: 91,
    revisedScore: 89,
    currentScore: 91,
    confidence: 'High',
    quote: 'The candidate has compounded scope every 18 months.',
    position: 'Consistent vertical trajectory, expanding project ownership, and strong potential for technical leadership.',
    status: 'COMPLETE',
    strengths: ['Rapid scope expansion', 'Strong product judgment'],
    concerns: ['Needs mentoring on high-risk production rollouts'],
    evidence: [
      {
        evidence_id: 'resume-01',
        quote: RAW_EVIDENCE[0].quote,
        reason: 'Shows clear leadership trajectory managing 6 engineers.'
      }
    ],
    reasoning: 'Evaluates role fit and potential. Candidate consistently expands project scope and demonstrates high agency.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['technical_opinion', 'experience_opinion', 'risk_opinion']
  }
}

export function runRiskAgent(profile: CandidateProfile): AgentOutput {
  return {
    id: 'risk',
    name: 'Risk Agent',
    role: 'Unknowns & red flags',
    color: 'rose',
    initialScore: 68,
    revisedScore: 71,
    currentScore: 68,
    confidence: 'Medium',
    quote: 'One material gap: no evidence of owning a live migration.',
    position: 'Discrepancy detected between resume claim of live migration ownership and transcript statement indicating shadow testing involvement.',
    status: 'COMPLETE',
    strengths: ['Participated in shadow testing phase'],
    concerns: ['Resume claim exaggerates production migration ownership'],
    evidence: [
      {
        evidence_id: 'resume-04',
        quote: RAW_EVIDENCE[3].quote,
        reason: 'Resume claims full ownership of live DB migration.'
      },
      {
        evidence_id: 'transcript-07',
        quote: RAW_EVIDENCE[4].quote,
        reason: 'Transcript reveals candidate only handled shadow testing phase.'
      }
    ],
    reasoning: 'Evaluates risk and unsupported claims. Candidate claims full ownership of a live DB migration, but transcript confirms participation in shadow testing only.',
    sees: ['candidate_profile', 'role_requirements'],
    does_not_see: ['technical_opinion', 'experience_opinion', 'growth_opinion']
  }
}

// 3. STRUCTURED DEBATE ENGINE FUNCTION
export function runDebate(profile: CandidateProfile, initialAgents: AgentOutput[]): DebateEvent[] {
  return [
    {
      id: 'deb-01',
      speaker: 'Technical Agent',
      target: 'System',
      role: 'Systems & engineering',
      color: 'teal',
      event_type: 'challenge',
      message: 'Strong systems thinking, but distributed systems depth is unproven based on refactoring alone.',
      timestamp: '00:01',
      evidence_ids: ['transcript-01']
    },
    {
      id: 'deb-02',
      speaker: 'Risk Agent',
      target: 'Technical Agent',
      role: 'Unknowns & red flags',
      color: 'rose',
      event_type: 'challenge',
      response_to: 'deb-01',
      message: 'I challenge that assessment slightly. The candidate claims ownership of a 2M DAU live migration [resume-04], but in transcript @ 14:32 [transcript-07] admits to handling only shadow testing.',
      timestamp: '00:03',
      evidence_ids: ['resume-04', 'transcript-07'],
      claimRef: 'resume-04'
    },
    {
      id: 'deb-03',
      speaker: 'Technical Agent',
      target: 'Risk Agent',
      role: 'Systems & engineering',
      color: 'teal',
      event_type: 'response',
      response_to: 'deb-02',
      message: 'That is a fair distinction. The evidence supports migration exposure during shadow testing [14:32], but not direct production ownership. I am revising my confidence score down.',
      timestamp: '00:05',
      evidence_ids: ['transcript-07'],
      confidence_change: { from: 82, to: 74 }
    },
    {
      id: 'deb-04',
      speaker: 'Growth Agent',
      target: 'Risk Agent',
      role: 'Trajectory & potential',
      color: 'gold',
      event_type: 'weigh_in',
      response_to: 'deb-03',
      message: "I agree with the Risk Agent on the evidence gap, but I don't believe it outweighs the candidate's demonstrated product judgment and rapid scope expansion.",
      timestamp: '00:07',
      evidence_ids: ['resume-01']
    },
    {
      id: 'deb-05',
      speaker: 'Experience Agent',
      target: 'Group',
      role: 'Product & collaboration',
      color: 'violet',
      event_type: 'consensus',
      response_to: 'deb-04',
      message: 'The communication evidence remains strong across cross-functional leadership signals [transcript-02]. This gap is specific and easily probeable in a live interview.',
      timestamp: '00:09',
      evidence_ids: ['transcript-02']
    }
  ]
}

// 4. SEPARATE FINAL REASONING STAGE FUNCTION (NOT SCORING AVERAGE)
export function runFinalReasoning(
  profile: CandidateProfile,
  initialAgents: AgentOutput[],
  debateEvents: DebateEvent[]
): FinalDecision {
  return {
    recommendation: 'ADVANCE',
    confidence: 81,
    reasoning: 'Across independent evaluations, Maya demonstrates strong product judgment, expanding scope, and clear cross-functional communication. The Risk Agent identified a material evidence gap around live migration ownership. During debate, the Technical Agent accepted the distinction and reduced confidence from 82% to 74%. However, the gap is specific and testable rather than disqualifying.',
    why_advance: 'Maya shows exceptional product sense, architectural refactoring experience, and consistent 18-month scope expansion.',
    why_not_reject: 'The migration gap reflects shadow testing exposure rather than a total lack of technical competence. It is a specific, testable skill gap rather than a systemic red flag.',
    what_debate_changed: 'The debate forced the Technical Agent to revise confidence down (82% → 74%) after acknowledging that shadow testing does not equal production ownership.',
    what_remains_uncertain: 'Unverified direct ownership of zero-downtime database migrations serving multi-million active users under live load.',
    strengths: [
      'Clear cross-functional technical communication (transcript @ 09:40)',
      'Demonstrated product judgment and platform refactoring (transcript @ 04:15)',
      'Consistent scope expansion managing 6 engineers (resume)'
    ],
    concerns: [
      'Unproven direct ownership of live database migration (shadow testing exposure only @ 14:32)'
    ],
    unresolved_disagreement: 'Risk Agent maintains concern (68% → 71%) on production execution risks, while Growth Agent prioritizes high agency and leadership trajectory.',
    next_best_question: "Tell us about the hardest system you've had to migrate while it was live.",
    agentPositions: [
      { name: 'Technical Agent', color: 'teal', initialScore: 82, revisedScore: 74 },
      { name: 'Experience Agent', color: 'violet', initialScore: 88, revisedScore: 88 },
      { name: 'Growth Agent', color: 'gold', initialScore: 91, revisedScore: 89 },
      { name: 'Risk Agent', color: 'rose', initialScore: 68, revisedScore: 71 }
    ],
    evidence_summary: {
      total_items: 5,
      supporting_items: 3,
      questionable_items: 1
    },
    debate_summary: {
      total_rounds: 5,
      revisions: 1
    }
  }
}

// Pipeline sequence for SSE streaming
export const PIPELINE_SEQUENCE: PipelineEvent[] = [
  { stage: 'INTAKE', status: 'running', message: 'Receiving candidate packet for Maya Chen...', progress: 5 },
  { stage: 'PROFILE_EXTRACTION_STARTED', status: 'running', message: 'Extracting candidate claims and evidence references...', progress: 12 },
  { stage: 'PROFILE_SKILL_FOUND', status: 'running', message: 'Mapped skill: Systems Thinking → linked [resume-01, transcript-01]', progress: 20 },
  { stage: 'PROFILE_CLAIM_FOUND', status: 'running', message: 'Claim detected: Live DB Migration 2M DAU → linked [resume-04, transcript-07]', progress: 28 },
  { stage: 'PROFILE_EVIDENCE_LINKED', status: 'running', message: 'Neutral shared evidence context compiled. 5 evidence items linked.', progress: 35 },
  { stage: 'PROFILE_READY', status: 'complete', message: 'Candidate profile context ready for isolated agent dispatch.', progress: 40, data: buildCandidateProfile() },
  { stage: 'TECHNICAL_ANALYSIS_STARTED', status: 'running', agent: 'technical', message: 'Technical Agent (Isolated): Evaluating systems depth...', progress: 48 },
  { stage: 'TECHNICAL_OPINION_LOCKED', status: 'complete', agent: 'technical', message: 'Technical Agent: Opinion locked at 82% initial confidence.', progress: 55 },
  { stage: 'EXPERIENCE_ANALYSIS_STARTED', status: 'running', agent: 'experience', message: 'Experience Agent (Isolated): Evaluating communication & team alignment...', progress: 62 },
  { stage: 'EXPERIENCE_OPINION_LOCKED', status: 'complete', agent: 'experience', message: 'Experience Agent: Opinion locked at 88% confidence.', progress: 68 },
  { stage: 'GROWTH_ANALYSIS_STARTED', status: 'running', agent: 'growth', message: 'Growth Agent (Isolated): Evaluating trajectory & role fit...', progress: 74 },
  { stage: 'GROWTH_OPINION_LOCKED', status: 'complete', agent: 'growth', message: 'Growth Agent: Opinion locked at 91% confidence.', progress: 79 },
  { stage: 'RISK_ANALYSIS_STARTED', status: 'running', agent: 'risk', message: 'Risk Agent (Isolated): Auditing unsupported claims...', progress: 83 },
  { stage: 'RISK_CONCERN_DETECTED', status: 'running', agent: 'risk', message: 'Risk Agent: Discrepancy found between [resume-04] and [transcript-07]!', progress: 87 },
  { stage: 'RISK_OPINION_LOCKED', status: 'complete', agent: 'risk', message: 'Risk Agent: Opinion locked at 68% confidence.', progress: 90 },
  { stage: 'INDEPENDENT_ANALYSIS_COMPLETE', status: 'complete', message: 'All 4 independent opinions locked in isolation.', progress: 91, data: [runTechnicalAgent(buildCandidateProfile()), runExperienceAgent(buildCandidateProfile()), runGrowthAgent(buildCandidateProfile()), runRiskAgent(buildCandidateProfile())] },
  { stage: 'DEBATE_STARTED', status: 'running', message: 'Opening structured inter-agent debate protocol...', progress: 93 },
  { stage: 'DEBATE_CHALLENGE', status: 'running', message: 'Risk Agent challenges Technical Agent on migration claim [transcript-07]...', progress: 95 },
  { stage: 'DEBATE_CONFIDENCE_REVISED', status: 'running', message: 'Technical Agent acknowledges evidence gap: Confidence revised 82% → 74%.', progress: 97 },
  { stage: 'DEBATE_COMPLETE', status: 'complete', message: 'Debate protocol complete. 1 score revised.', progress: 98, data: runDebate(buildCandidateProfile(), []) },
  { stage: 'FINAL_REASONING_STARTED', status: 'running', message: 'Synthesizing evidence quality and weighing debate outcomes (non-averaging)...', progress: 99 },
  { stage: 'FINAL_DECISION_GENERATED', status: 'complete', message: 'Final reasoning report generated: ADVANCE (81% confidence).', progress: 100, data: runFinalReasoning(buildCandidateProfile(), [], []) },
  { stage: 'COMPLETE', status: 'complete', message: 'Pipeline evaluation complete.', progress: 100 }
]
