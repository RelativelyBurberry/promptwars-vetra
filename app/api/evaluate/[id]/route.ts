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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const profile = buildCandidateProfile()
  const initialAgents = [
    runTechnicalAgent(profile),
    runExperienceAgent(profile),
    runGrowthAgent(profile),
    runRiskAgent(profile)
  ]
  const debateEvents = runDebate(profile, initialAgents)
  const finalDecision = runFinalReasoning(profile, initialAgents, debateEvents)

  return NextResponse.json({
    evaluation_id: id,
    status: 'COMPLETE',
    profile,
    agents: initialAgents,
    debate: debateEvents,
    decision: finalDecision
  })
}
