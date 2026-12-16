// Service Worker を配信パス（BASE_URL）ごとに登録する。PR プレビューも自分の SW を持ち、本番と混ざらない。
// iPhone のホーム画面のアプリは、切り替えて戻っても読み込み直さない。画面に戻るたびに新しい版を確かめる。
// 新しい版はすぐ引き継ぐが、開いている画面は読み込み直さない（入力中の内容を失わせない）。次に開いたときから新しい版になる
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  const base = import.meta.env.BASE_URL
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .then((registration) => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') registration.update().catch(() => {})
        })
      })
      .catch(() => {
        // 登録できなくてもアプリは使える（オフラインで開けないだけ）
      })
  })
}
