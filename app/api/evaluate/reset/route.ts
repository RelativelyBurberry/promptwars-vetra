import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({
    status: 'reset',
    message: 'Evaluation pipeline reset to initial state.'
  })
}
