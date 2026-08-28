import { NextResponse } from 'next/server'
import {
  buildCandidateProfile,
  runTechnicalAgent,
  runExperienceAgent,
  runGrowthAgent,
  runRiskAgent,
  runDebate,
  runFinalReasoning
} from '@/lib/pipeline'

export async function POST() {
  const evaluationId = `eval-${Date.now()}`
  
  // Explicit pipeline execution steps
  const profile = buildCandidateProfile()
  
  // Independent agent executions (receiving profile ONLY)
  const techAgent = runTechnicalAgent(profile)
  const expAgent = runExperienceAgent(profile)
  const growthAgent = runGrowthAgent(profile)
  const riskAgent = runRiskAgent(profile)
  const initialAgents = [techAgent, expAgent, growthAgent, riskAgent]
  
  // Debate execution
  const debateEvents = runDebate(profile, initialAgents)
  
  // Final reasoning execution (non-averaging synthesis)
  const finalDecision = runFinalReasoning(profile, initialAgents, debateEvents)

  return NextResponse.json({
    evaluation_id: evaluationId,
    status: 'initialized',
    profile,
    agents: initialAgents,
    debate: debateEvents,
    decision: finalDecision,
    created_at: new Date().toISOString()
  })
}
