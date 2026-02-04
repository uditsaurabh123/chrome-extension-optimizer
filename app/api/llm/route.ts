import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { provider, apiKey, prompt, model } = await request.json()

    if (!apiKey || !prompt) {
      return NextResponse.json(
        { error: 'Missing API key or prompt' },
        { status: 400 }
      )
    }

    let response: string

    switch (provider) {
      case 'groq':
        response = await callGroq(apiKey, prompt, model)
        break
      case 'google':
        response = await callGoogle(apiKey, prompt, model)
        break
      case 'openai':
        response = await callOpenAI(apiKey, prompt, model)
        break
      case 'anthropic':
        response = await callAnthropic(apiKey, prompt, model)
        break
      default:
        return NextResponse.json(
          { error: 'Invalid provider' },
          { status: 400 }
        )
    }

    return NextResponse.json({ response })
  } catch (error: any) {
    console.error('LLM API Error:', error)
    return NextResponse.json(
      { error: error.message || 'Analysis failed' },
      { status: 500 }
    )
  }
}

async function callGroq(apiKey: string, prompt: string, model: string = 'llama-3.3-70b-versatile'): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Groq API request failed')
  }

  const data = await response.json()
  return data.choices[0]?.message?.content || 'No response generated'
}

async function callGoogle(apiKey: string, prompt: string, model: string = 'gemini-pro'): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4000,
        },
      }),
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Google API request failed')
  }

  const data = await response.json()
  return data.candidates[0]?.content?.parts[0]?.text || 'No response generated'
}

async function callOpenAI(apiKey: string, prompt: string, model: string = 'gpt-3.5-turbo'): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'OpenAI API request failed')
  }

  const data = await response.json()
  return data.choices[0]?.message?.content || 'No response generated'
}

async function callAnthropic(apiKey: string, prompt: string, model: string = 'claude-3-sonnet-20240229'): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4000,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Anthropic API request failed')
  }

  const data = await response.json()
  return data.content[0]?.text || 'No response generated'
}
