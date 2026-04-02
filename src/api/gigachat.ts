import type { MessageRole } from '../types/chat'

export interface ApiMessage {
  role: MessageRole
  content: string
}

interface CompletionRequest {
  messages: ApiMessage[]
  onChunk: (value: string) => void
}

function extractContentFromSseChunk(chunk: string): string {
  const lines = chunk.split('\n')
  let content = ''

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) {
      continue
    }

    const payload = trimmed.replace(/^data:\s*/, '')
    if (payload === '[DONE]') {
      continue
    }

    try {
      const parsed = JSON.parse(payload) as {
        choices?: Array<{ delta?: { content?: string } }>
      }
      content += parsed.choices?.[0]?.delta?.content ?? ''
    } catch {
    }
  }

  return content
}

function extractContentFromResponse(json: unknown): string {
  const data = json as {
    choices?: Array<{ message?: { content?: string } }>
  }

  return data.choices?.[0]?.message?.content ?? ''
}

export async function requestGigaChatCompletion({
  messages,
  onChunk,
}: CompletionRequest): Promise<string> {
  const model = (import.meta.env.VITE_GIGACHAT_MODEL as string | undefined) ?? 'GigaChat'
  const useMockApi = (import.meta.env.VITE_USE_MOCK_API as string | undefined) === 'true'

  if (useMockApi) {
    const content = 'Mock-режим активен. Установите VITE_USE_MOCK_API=false и укажите реальный токен GigaChat.'
    onChunk(content)
    return content
  }

  const payload = {
    model,
    messages,
    stream: true,
  }

  const response = await fetch('/api/gigachat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream, application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || `Ошибка API: ${response.status}`)
  }

  if (!response.body) {
    const json = (await response.json()) as unknown
    const content = extractContentFromResponse(json)
    onChunk(content)
    return content
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let fullContent = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split('\n\n')
    buffer = events.pop() ?? ''

    for (const event of events) {
      const delta = extractContentFromSseChunk(event)
      if (!delta) {
        continue
      }
      fullContent += delta
      onChunk(fullContent)
    }
  }

  if (!fullContent.trim()) {
    const fallbackResponse = await fetch('/api/gigachat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ model, messages, stream: false }),
    })

    if (!fallbackResponse.ok) {
      const text = await fallbackResponse.text()
      throw new Error(text || `Ошибка API: ${fallbackResponse.status}`)
    }

    const json = (await fallbackResponse.json()) as unknown
    fullContent = extractContentFromResponse(json)
    onChunk(fullContent)
  }

  return fullContent
}
