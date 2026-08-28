import { NextResponse } from 'next/server'
import { MOCK_CANDIDATE, INITIAL_AGENTS, DEBATE_EVENTS, MOCK_FINAL_DECISION } from '@/lib/pipeline'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return NextResponse.json({
    evaluation_id: id,
    status: 'COMPLETE',
    candidate: MOCK_CANDIDATE,
    agents: INITIAL_AGENTS,
    debate: DEBATE_EVENTS,
    decision: MOCK_FINAL_DECISION
  })
}
