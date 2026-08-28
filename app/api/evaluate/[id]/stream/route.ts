import { PIPELINE_SEQUENCE } from '@/lib/pipeline'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { searchParams } = new URL(request.url)
  const isFast = searchParams.get('fast') === 'true'

  const encoder = new TextEncoder()
  const delay = isFast ? 100 : 750

  const stream = new ReadableStream({
    async start(controller) {
      for (const event of PIPELINE_SEQUENCE) {
        const payload = JSON.stringify({ ...event, evaluation_id: id })
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`))
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
      controller.close()
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    }
  })
}
