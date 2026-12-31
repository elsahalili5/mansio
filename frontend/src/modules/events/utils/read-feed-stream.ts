import type { EventFeed } from '@mansio/shared'

const MESSAGE_END = '\n\n'
const DATA_PREFIX = 'data: '

interface ReadFeedStreamParams {
  stream: ReadableStream<Uint8Array>
  onFeed: (feed: EventFeed) => void
}

/** Reads server-sent events until the stream closes. A message can arrive in pieces. */
export const readFeedStream = async ({
  stream,
  onFeed,
}: ReadFeedStreamParams) => {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  for (;;) {
    const { done, value } = await reader.read()
    if (done) return

    buffer += decoder.decode(value, { stream: true })
    const messages = buffer.split(MESSAGE_END)
    buffer = messages.pop() ?? ''
    messages
      .filter((message) => message.startsWith(DATA_PREFIX))
      .forEach((message) =>
        onFeed(JSON.parse(message.slice(DATA_PREFIX.length))),
      )
  }
}
