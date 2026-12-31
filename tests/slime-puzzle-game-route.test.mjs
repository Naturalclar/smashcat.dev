import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.ts'

test('slime-puzzle-game を naturalclar.dev の Pages へ振り分ける', async () => {
  const originalFetch = globalThis.fetch
  const requests = []
  globalThis.fetch = async (url) => {
    requests.push(String(url))
    return new Response('game asset')
  }
  try {
    const env = { ASSETS: { fetch: async () => new Response('profile') } }
    for (const path of ['/', '/main.js', '/style.css?v=1']) {
      const response = await worker.fetch(
        new Request(`https://smashcat.dev/slime-puzzle-game${path}`),
        env,
      )
      assert.equal(await response.text(), 'game asset')
      assert.equal(requests.at(-1), `https://naturalclar.dev/slime-puzzle-game${path}`)
    }

    // アセットが相対パスなので、末尾スラッシュ無しは必ず寄せる。
    const redirect = await worker.fetch(
      new Request('https://smashcat.dev/slime-puzzle-game'),
      env,
    )
    assert.equal(redirect.status, 301)
    assert.equal(redirect.headers.get('location'), 'https://smashcat.dev/slime-puzzle-game/')

    const unrelated = await worker.fetch(
      new Request('https://smashcat.dev/slime-puzzle-game-other'),
      env,
    )
    assert.equal(await unrelated.text(), 'profile')
    assert.equal(requests.length, 3)
  } finally {
    globalThis.fetch = originalFetch
  }
})
