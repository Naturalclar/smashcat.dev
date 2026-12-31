/**
 * サイトの内容はすべてここにある。表示側 (components/) は触らずに、
 * このファイルを編集すれば更新できる。
 */

export type Link = {
  platform: string
  handle: string
  url: string
}

export type FanArt = {
  /** public/images/fanart/ からの相対パス */
  src: string
  /** 作者名。画像が出ない環境でも誰の作品か分かるよう alt にも使う */
  artist: string
  /** 作者のプロフィールURL */
  artistUrl: string
  /** 任意。作品の一言説明 */
  caption?: string
}

export type Tool = {
  name: string
  description: string
  href: string
  /**
   * 任意。カード上部に出す画像のパス。各ツールが自分で配っている OGP 画像
   * (1200x630) をそのまま指す。
   *
   * ツールは Worker のプロキシ越しに同じドメインで配信されているので、
   * ルート相対パスで書ける。そのぶん `pnpm dev` (Vite 単体) では 404 になる。
   * 表示を確かめるときは `pnpm worker:dev` を使うこと。
   *
   * 省略すると、画像の代わりにツール名を置いた面が出る。
   */
  image?: string
}

export const name = 'Smashcat/すまきゃ'

export const tagline = 'Avvy で配信しています。弾き語り中心。'

/**
 * プロフィール本文。段落ごとに配列の要素にする。
 *
 * 空にしておくと About のセクションごと出ない。本文が用意できるまでは
 * プレースホルダを出すより何も出さない方がよいので空のままにしてある。
 */
export const about: string[] = []

/** public/images/avatar.jpg に画像を置く。正方形・256px 以上を推奨 */
export const avatar = '/images/avatar.jpg'

export const links: Link[] = [
  { platform: 'X', handle: '@Smashcat_Clar', url: 'https://x.com/Smashcat_Clar' },
  {
    platform: 'Avvy',
    handle: 'smashcat',
    url: 'https://s.avvy.live/u/01jqvd06tqevaqdkrkwt810vjp?lang=ja',
  },
]

/**
 * いただいたファンアート。1件につき1エントリ足す。
 *
 * 画像は public/images/fanart/ に置く。表示は正方形にトリミングされるため
 * (object-fit: cover)、元画像の縦横比は問わない。
 *
 * 掲載は作者の許諾を得たものに限ること。作者名とリンクは必須にしてある。
 */
export const fanArt: FanArt[] = []

export const tools: Tool[] = [
  {
    // ツール側の名義 (title / OGP) に合わせる。何をするツールかは description で伝える。
    name: 'まきゃりく',
    description:
      '配信で演奏するメドレーの曲目を自動で組み、YouTube で連続再生できるツール。',
    href: '/medley-generator/',
    image: '/medley-generator/ogp.png',
  },
  {
    name: 'Avvy Deco',
    description: 'Avvy で撮った写真に素材を重ねて、タイムライン用に書き出せるツール。',
    // medley と違い末尾スラッシュを付けない。上流の Next が `/avvy-deco/` を
    // `/avvy-deco` へ 308 で正規化するので、付けると一手余計に挟まる。
    href: '/avvy-deco',
    image: '/avvy-deco/ogp.jpg',
  },
  {
    name: 'Prism River',
    description: 'ブラウザだけで完結するマルチトラック音声エディタ。',
    href: '/prism-river/',
    image: '/prism-river/ogp.png',
  },
  {
    name: 'ぬるり',
    description: 'とけて、ちぎれて、泉の底へ。流体でできたスライムが主人公のパズルゲーム。',
    href: '/slime-puzzle-game/',
    image: '/slime-puzzle-game/ogp.jpg',
  },
  {
    name: 'ミルの帰り道',
    description: 'とんで、もぐって、灯りの下で眠って。ねこが夜の商店街を家まで帰るパズルゲーム。',
    href: '/cat-puzzle-game/',
    image: '/cat-puzzle-game/ogp.jpg',
  },
  // 以下の 2 つはツール側に OGP 画像がまだ無いので image を付けていない。
  // 用意できたら image を足すだけでカードが画像つきに切り替わる。
  {
    name: 'Setli Collage',
    description:
      '配信のスクリーンショットやファンアートから、X ヘッダーや投稿用のコラージュを作れるツール。',
    href: '/collage/',
  },
  {
    name: 'ことばのアトリエ',
    description: '縁取りやグラデーションを付けた、文字スタンプの画像を作れるツール。',
    href: '/moji-atelier/',
  },
]
