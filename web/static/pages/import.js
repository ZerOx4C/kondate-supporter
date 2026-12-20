// レシピの取り込みの画面(/import)

export const title = "取り込み";

export const css = `
#page-title { margin: 1rem 0; }
#import-error { margin: 0 0 1rem; white-space: pre-line; }
#import-result { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin: 0 0 1rem; }
#import-json, #format-example { font-family: monospace; }
.format h2 { font-size: 1.1rem; margin: 1.5rem 0 0.5rem; }
.format ul { margin: 0; padding-left: 1.5rem; }
#format-example { margin: 0.5rem 0 0; padding: 0.5rem; background: #f6f6f6; border: 1px solid #999; border-radius: 8px; overflow-x: auto; -webkit-user-select: text; user-select: text; }
`;

export const html = `
<header>
  <a id="back-link" class="button icon-only" href="/recipes.html" aria-label="一覧へ戻る" title="一覧へ戻る"><i class="ti ti-arrow-back" aria-hidden="true"></i></a>
  <div class="actions">
    <button type="submit" id="import-button" class="primary" form="import-form"><i class="ti ti-file-import" aria-hidden="true"></i>取り込む</button>
  </div>
</header>
<main>
  <h1 id="page-title">レシピの取り込み</h1>
  <form id="import-form">
    <p class="error" id="import-error"></p>
    <p id="import-result" hidden></p>
    <textarea id="import-json" rows="15" spellcheck="false" autocomplete="off" aria-label="取り込むJSON"></textarea>
  </form>
  <section class="format">
    <h2>受け付けるJSONの形</h2>
    <ul>
      <li>レシピの配列(<code>[...]</code>)で書く</li>
      <li><code>title</code>: 名前(必須)</li>
      <li><code>body</code>: 本文(省略すると空)</li>
      <li><code>tags</code>: タグ名の配列(省略すると無し)</li>
      <li><code>cooked_count</code>: 作った回数(0以上の整数、省略すると0)</li>
      <li>画像は取り込めない(取り込んだあと詳細ページで付ける)</li>
      <li>同じ名前のレシピがあっても別のレシピとして登録される</li>
      <li>1件でも不正があれば1件も登録しない</li>
      <li>一度に送れるのは5MBまで</li>
    </ul>
<pre id="format-example">[
  {
    "title": "肉じゃが",
    "body": "じゃがいも 3個\\n玉ねぎ 1個\\n牛肉 200g\\n\\n1. 材料を切る\\n2. 炒めてから煮る",
    "tags": ["和食", "煮物"],
    "cooked_count": 2
  },
  {
    "title": "味噌汁"
  }
]</pre>
  </section>
</main>

<button type="button" id="scroll-top-button" class="icon-only scroll-top" aria-label="先頭へ戻る" title="先頭へ戻る" hidden><i class="ti ti-arrow-up" aria-hidden="true"></i></button>
`;

export function mount(ctx) {
  // 一覧から来たときだけブラウザの戻るで一覧へ戻る(一覧の絞り込み条件などをURLごと残すため)
  const cameFromList = ctx.from === "/recipes.html";

  function backToList(e) {
    if (!cameFromList) return;
    e.preventDefault();
    history.back();
  }

  function showResult(count) {
    const link = document.createElement("a");
    link.className = "button";
    link.href = "/recipes.html";
    const icon = document.createElement("i");
    icon.className = "ti ti-arrow-back";
    icon.setAttribute("aria-hidden", "true");
    link.append(icon, "一覧へ戻る");
    link.addEventListener("click", backToList);
    const result = $("import-result");
    result.replaceChildren(count + "件のレシピを取り込みました", link);
    result.hidden = false;
  }

  $("back-link").addEventListener("click", backToList);

  $("import-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = $("import-button");
    button.disabled = true;
    $("import-error").textContent = "";
    $("import-result").hidden = true;
    try {
      const res = await api("POST", "/api/recipes/import", $("import-json").value);
      if (ctx.signal.aborted) return;
      $("import-json").value = "";
      showResult(res.count);
    } catch (err) {
      if (ctx.signal.aborted) return;
      $("import-error").textContent = err.message;
    } finally {
      button.disabled = false;
    }
  });

  setupScrollTop($("scroll-top-button"), ctx.signal);
}
