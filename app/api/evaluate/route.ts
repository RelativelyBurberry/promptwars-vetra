import { NextResponse } from 'next/server'
import { MOCK_CANDIDATE, INITIAL_AGENTS, DEBATE_EVENTS, MOCK_FINAL_DECISION } from '@/lib/pipeline'

export async function POST() {
  const evaluationId = `eval-${Date.now()}`
  return NextResponse.json({
    evaluation_id: evaluationId,
    status: 'initialized',
    candidate: MOCK_CANDIDATE.candidate,
    role: MOCK_CANDIDATE.role,
    created_at: new Date().toISOString()
  })
}
