// 統計の画面(/stats)

export const title = "統計";

export const css = `
#page-title { margin: 1rem 0; }
#stats-error { margin: 0 0 1rem; }
`;

export const html = `
<header>
  <a id="back-link" class="button icon-only" href="/quick-summary.html" aria-label="戻る" title="戻る"><i class="ti ti-arrow-back" aria-hidden="true"></i></a>
</header>
<main>
  <h1 id="page-title">統計</h1>
  <p class="error" id="stats-error"></p>
  <p id="cooked-recipes" hidden></p>
</main>
`;

// 一覧・献立・集計・クイックサマリ・在庫から来たときだけブラウザの戻るで戻る(絞り込み条件や期間、スクロール位置を残すため)
const MAIN_PAGES = ["/recipes.html", "/plans.html", "/summary.html", "/quick-summary.html", "/inventory.html"];

export function mount(ctx) {
  const cameFromMainPage = MAIN_PAGES.includes(ctx.from);

  $("back-link").addEventListener("click", (e) => {
    if (!cameFromMainPage) return; // 直接開いたときは href のクイックサマリへ移る
    e.preventDefault();
    history.back();
  });

  // レシピ一覧を読み、作った回数が1以上のレシピを数えて出す
  async function loadStats() {
    $("stats-error").textContent = "";
    try {
      const recipes = await api("GET", "/api/recipes");
      if (ctx.signal.aborted) return;
      const count = recipes.filter((r) => r.cooked_count >= 1).length;
      $("cooked-recipes").textContent = "作ったことのあるレシピ：" + count + "件";
      $("cooked-recipes").hidden = false;
    } catch (err) {
      if (ctx.signal.aborted) return;
      $("cooked-recipes").hidden = true;
      $("stats-error").textContent = "統計を読み込めませんでした: " + err.message;
    }
  }

  loadStats();
  ctx.listen(window, "pageshow", (e) => {
    if (e.persisted) loadStats();
  });
}
