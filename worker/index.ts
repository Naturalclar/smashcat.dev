/**
 * smashcat.dev のルーティング。
 *
 * ルート直下は Vite のビルド成果物 (dist/) を配信し、特定のパス接頭辞だけを
 * 外部のデプロイ先にプロキシする。上流はホスト名で配信サイトを決めるため、
 * 単に転送するのではなく上流のURLを組み直す必要がある。
 *
 * 接頭辞ごとに上流の作法が違うので、振る舞いは PROXY_TARGETS に持たせている。
 * GitHub Pages 上の Vite アプリと Vercel 上の Next アプリでは、末尾スラッシュも
 * Location の扱いも逆になる。
 */

type Env = {
  ASSETS: Fetcher
}

type ProxyTarget = {
  /** 配信側の vite base / basePath と一致させること。ズレると 404 になる。 */
  prefix: string

  /** 公開側と配信元でパス接頭辞が異なる場合の変換先。 */
  upstreamPrefix?: string

  origin: string

  /**
   * `/prefix` を `/prefix/` に寄せるか。
   *
   * Vite のビルド成果物はアセットを相対で解決するため、末尾スラッシュが無いと
   * 一つ上の階層を見に行ってしまう。Next は basePath 込みの絶対URLを吐くので
   * 不要で、むしろ `/prefix/` → `/prefix` の 308 を自分で返す。有効にすると
   * 双方が逆向きのリダイレクトを出してループする。
   */
  normalizeTrailingSlash: boolean

  /**
   * 上流が返した Location を落とすか。
   *
   * 落とすのは、ブラウザが上流のURLへ出ていって smashcat.dev のまま見せる目的が
   * 崩れるのを防ぐため。ただし上流自身の正当なリダイレクト (Next の basePath
   * 正規化など) まで消すと、行き先の無い 308 になってページが出なくなる。
   * 上流ホストへ逃げるリダイレクトを返しうる配信元でだけ有効にする。
   */
  dropLocation: boolean
}

/**
 * medley-generator、prism-river、bass-tabs は GitHub Pages。いずれもリポジトリ名が
 * そのままパスになるので、同じオリジンを共有する。
 *
 * naturalclar.github.io は Naturalclar/naturalclar.github.io に残っている CNAME
 * (naturalclar.dev) の影響でリダイレクトを返す可能性がある。下の fetch は
 * redirect: 'follow' なので追従するが、実際に 200 を返すオリジンを直接
 * 指定した方が一手減る。
 *
 *   curl -i https://naturalclar.github.io/medley-generator/ | head -20
 *   curl -i https://naturalclar.github.io/prism-river/ | head -20
 *   curl -i https://naturalclar.github.io/bass-tabs/ | head -20
 */
const PAGES_ORIGIN = 'https://naturalclar.github.io'

/**
 * avvy-deco は Vercel。
 *
 * Vercel 側の本番エイリアスを指すこと。プレビュー用のURLはデプロイごとに
 * 変わるので使えない。
 *
 *   curl -i https://avvy-deco.vercel.app/avvy-deco | head -20
 *
 * 200 と、`/avvy-deco/_next/` で始まるアセットURLが返れば正しい。
 */
const AVVY_ORIGIN = 'https://avvy-deco.vercel.app'

const PROXY_TARGETS: ProxyTarget[] = [
  {
    prefix: '/collage',
    upstreamPrefix: '/setli-collage',
    origin: PAGES_ORIGIN,
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  {
    prefix: '/moji-atelier',
    origin: 'https://naturalclar.dev',
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  /* slime-puzzle-game (ぬるり) はビルド無しの静的ファイルを GitHub Pages で配信。
     アセットは相対パスなので末尾スラッシュを寄せる。オリジンは moji-atelier と
     同じく、リダイレクトを挟まず 200 を返す naturalclar.dev を直接指す。 */
  {
    prefix: '/slime-puzzle-game',
    origin: 'https://naturalclar.dev',
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  /* cat-puzzle-game (ミルの帰り道) も slime-puzzle-game と同じ構成。 */
  {
    prefix: '/cat-puzzle-game',
    origin: 'https://naturalclar.dev',
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  {
    prefix: '/medley-generator',
    origin: PAGES_ORIGIN,
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  /* prism-river も Vite + GitHub Pages なので medley-generator と同じ設定。
     vite.config.ts の base は './' （相対）のままなので、末尾スラッシュを
     寄せないとアセットが一つ上の階層に解決されて 404 になる。 */
  {
    prefix: '/prism-river',
    origin: PAGES_ORIGIN,
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  /* bass-tabs も Vite + GitHub Pages。base が '/bass-tabs/' と接頭辞に
     一致しているので、アセットは medley-generator と同じく絶対で解決する
     (prism-river のような相対ビルドではない)。

     それでも normalizeTrailingSlash を立てるのは、アセットのためではなく
     上流のリダイレクトを避けるため。GitHub Pages はディレクトリを指す
     `/bass-tabs` に対して自分で `/bass-tabs/` への 301 を返すので、
     dropLocation がその Location を消してしまうと行き先の無い 301 になる。
     こちらで先に寄せておけば、上流にその判断をさせずに済む。 */
  {
    prefix: '/bass-tabs',
    origin: PAGES_ORIGIN,
    normalizeTrailingSlash: true,
    dropLocation: true,
  },
  {
    prefix: '/avvy-deco',
    origin: AVVY_ORIGIN,
    normalizeTrailingSlash: false,
    dropLocation: false,
  },
]

/**
 * 共有リンク用の短いパスと、その行き先。**プロキシより先に**引く。
 *
 * `/avvy-deco/s` は `/avvy-deco` の接頭辞に先にマッチするので、PROXY_TARGETS に
 * 並べても届かない。上流の Next にそのまま渡って 404 になるだけ。
 *
 * 引き方は完全一致。前方一致にすると、将来 `/avvy-deco/settings` のような
 * 実在するパスまでこのリダイレクトに吸われる。
 *
 * 302 (恒久ではない) なのは UTM の中身が変わりうるため。308 だとブラウザが古い
 * 行き先をキャッシュし、こちらから直す手段がなくなる。
 *
 * 元のクエリは引き継がない。行き先が自分のクエリを持っているので、混ぜると
 * どちらが勝つかがURL次第になる。共有シートが投稿するのは素のURLなので、
 * 実際にクエリが付いて来ることもない。
 *
 * 短いパスにしているのは、共有本文に UTM 付きの長いURLがそのまま出るのを
 * 避けるため (avvy-deco#327)。流入を数える側の都合をユーザーに見せない。
 */
const SHARE_REDIRECTS = new Map<string, string>([
  ['/avvy-deco/s', '/avvy-deco?utm_source=share&utm_medium=social&utm_campaign=share_sheet'],
])

/** 上流に引き継ぐと壊れる、あるいは引き継ぐ意味がないヘッダ。 */
const STRIPPED_REQUEST_HEADERS = ['host', 'cf-connecting-ip', 'cf-ray']

function matchTarget(pathname: string): ProxyTarget | undefined {
  return PROXY_TARGETS.find(
    (target) => pathname === target.prefix || pathname.startsWith(`${target.prefix}/`),
  )
}

async function proxy(request: Request, url: URL, target: ProxyTarget): Promise<Response> {
  const pathname = target.upstreamPrefix
    ? target.upstreamPrefix + url.pathname.slice(target.prefix.length)
    : url.pathname
  const upstream = new URL(pathname + url.search, target.origin)

  // 元のリクエストヘッダをそのまま渡すと Host が smashcat.dev のままになり、
  // 上流が配信サイトを特定できずに 404 を返す。
  const headers = new Headers(request.headers)
  for (const name of STRIPPED_REQUEST_HEADERS) {
    headers.delete(name)
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  const response = await fetch(upstream, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: 'follow',
  })

  const outHeaders = new Headers(response.headers)
  // コラージュは解析スクリプトを使わないため、HTML への自動挿入も防ぐ。
  if (target.prefix === '/collage' && outHeaders.get('content-type')?.includes('text/html')) {
    const cacheControl = outHeaders.get('cache-control')
    outHeaders.set('cache-control', cacheControl ? `${cacheControl}, no-transform` : 'public, no-transform')
  }
  if (target.dropLocation) {
    outHeaders.delete('location')
  } else {
    // 残す場合でも、上流オリジンを指す絶対URLはこちらのホストに書き換える。
    // 相対 Location (Next の 308 はこれ) はそのままで問題ない。
    const location = outHeaders.get('location')
    if (location?.startsWith(target.origin)) {
      outHeaders.set('location', location.slice(target.origin.length) || '/')
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: outHeaders,
  })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // プロキシの振り分けより先。接頭辞に食われるので、後ろには置けない。
    const share = SHARE_REDIRECTS.get(url.pathname)
    if (share) {
      // url.origin から組むので、wrangler dev (localhost) でも自分のホストに
      // 戻る。ホスト名を直書きすると、ローカルで踏んだ瞬間に本番へ飛ぶ。
      return Response.redirect(new URL(share, url.origin).toString(), 302)
    }

    const target = matchTarget(url.pathname)

    if (!target) {
      return env.ASSETS.fetch(request)
    }

    if (target.normalizeTrailingSlash && url.pathname === target.prefix) {
      url.pathname = `${target.prefix}/`
      return Response.redirect(url.toString(), 301)
    }

    return proxy(request, url, target)
  },
}
