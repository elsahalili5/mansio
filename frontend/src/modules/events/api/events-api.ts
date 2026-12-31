import { axiosClient } from '#/api/client'

export const eventsApi = {
  // Through axios and not EventSource, which can't send the login token.
  openStream: (signal: AbortSignal) =>
    axiosClient
      .get<ReadableStream<Uint8Array>>('/events/stream', {
        adapter: 'fetch',
        responseType: 'stream',
        signal,
      })
      .then((response) => response.data),
}
