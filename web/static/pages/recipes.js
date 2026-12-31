// レシピの一覧の画面(/recipes)

import { loadRange, collectIngredients, surplusNamesOf } from "/summary-calc.js";

export const title = "レシピ";

export const css = `
#recipe-list, #recipes-skeleton-tiles { list-style: none; margin: 1rem 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.5rem; }
#recipe-list li { min-width: 0; position: relative; }
#recipe-list .tile-candidate { position: absolute; top: 0; right: 0; align-items: flex-start; justify-content: flex-end; padding: calc(0.3rem + 1px) calc(0.3rem + 1px) 0 0; border: none; background: transparent; }
.tile-candidate-mark { display: inline-flex; padding: 0.1rem 0.4rem; border: 1px solid #999; border-radius: 6px; background: rgba(255, 255, 255, 0.85); line-height: 1rem; }
.tile-candidate-mark .ti { font-size: 1rem; }
@media (hover: hover) { #recipe-list .tile-candidate:not(:disabled):hover .tile-candidate-mark { background: #f0f0f0; } }
#recipe-list .tile-candidate:not(:disabled):active .tile-candidate-mark { background: #f0f0f0; }
.tile { display: block; color: inherit; text-decoration: none; }
.tile-visual { position: relative; aspect-ratio: 1 / 1; box-sizing: border-box; border: 1px solid #ccc; border-radius: 8px; overflow: hidden; }
.tile-visual.popular::after { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: 7px; box-shadow: inset 0 0 1px 4px #ff8000; mix-blend-mode: plus-lighter; animation: popular-pulse 2s ease-in-out infinite; }
@keyframes popular-pulse { 0%, 100% { opacity: 0; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .tile-visual.popular::after { animation: none; opacity: 1; } }
.tile-popular-label { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.tile-image { display: block; width: 100%; height: 100%; object-fit: cover; }
.tile-placeholder { display: flex; align-items: center; justify-content: center; height: 100%; background: #eee; color: #bbb; }
.tile-placeholder .ti { font-size: 3rem; }
.tile-footer { position: absolute; left: 0; right: 0; bottom: 0; }
.tile-tags { display: flex; flex-wrap: nowrap; gap: 0.2rem; overflow: hidden; margin: 0; padding: 0 0.3rem 0.3rem; list-style: none; }
.tile-tags .tag { display: block; flex-shrink: 0; font-size: 0.7rem; padding: 0 0.3rem; background: rgba(255, 255, 255, 0.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tile-tags .tag.shrink { flex-shrink: 1; min-width: 0; }
@media (hover: hover) { .tile-tags .tag[data-tag]:hover { background: #f0f0f0; } }
.tile-tags .tag[data-tag]:active { background: #f0f0f0; }
.tile-name { display: block; padding: 0.3rem 0.5rem; background: rgba(0, 0, 0, 0.55); color: #fff; font-size: 0.7rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tile-cooked { position: absolute; top: 0.3rem; left: 0.3rem; padding: 0.1rem 0.4rem; border: 1px solid #999; border-radius: 6px; font-size: 0.9rem; line-height: 1rem; }
.tile-cooked .ti { font-size: 1rem; }
.tile-cooked[data-level="1"] { background: #ffffff; }
.tile-cooked[data-level="2"] { background: #ffeac6; }
.tile-cooked[data-level="3"] { background: #ffd58d; }
.tile-cooked[data-level="4"] { background: #ffc053; }
.tile-cooked[data-level="5"] { background: #ffab1a; color: #fff; }
.tile-add .tile-visual { border: 1px dashed #999; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.3rem; color: #555; }
.tile-add .ti { font-size: 2.5rem; }
.tile-add-label { font-size: 0.9rem; }
@media (hover: hover) { .tile-add:hover .tile-visual { background: #f0f0f0; } }
.tile-add:active .tile-visual { background: #f0f0f0; }
.search-box { margin-top: 1rem; border: 1px solid #999; border-radius: 8px; }
#search-scope-button { width: 100%; min-height: 0; padding: 0 0.5rem; justify-content: flex-start; gap: 0.3rem; border: none; border-radius: 7px 7px 0 0; background: transparent; font-size: 0.85rem; }
#search-scope-button .ti { font-size: 1rem; }
#search-scope-label { text-decoration: underline; }
.search-input-row { position: relative; }
#search-input { min-height: 36px; padding: 0 44px 0 0.5rem; border: none; border-radius: 0 0 7px 7px; background: transparent; }
#search-clear { position: absolute; top: 0; right: 0; min-height: 0; height: 100%; border: none; background: transparent; }
.filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.5rem; }
#selected-filters:empty { display: none; }
#selected-filters .tag > .ti { margin-right: 0.3rem; }
#sort-button { padding: 0 0.6rem; gap: 0.1rem; }
#sort-dir-icon { font-size: 1rem; }
#sort-options .ti { visibility: hidden; }
#sort-options button[aria-current="true"] .ti { visibility: visible; }
#filter-empty { margin: 1rem 0 0; color: #555; }
#filter-options { list-style: none; display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1rem 0 0; padding: 0; }
#filter-options button { max-width: 100%; overflow-wrap: anywhere; }
#filter-options button[aria-pressed="true"] { background: #e7f0fa; border-color: #1a5fb4; color: #1a5fb4; }
#filter-options-empty { margin: 1rem 0 0; color: #555; }
/* スケルトンの帯の大きさ。読み込み後の検索欄・絞り込みの行・タイルのおおよその大きさ */
.recipes-skeleton-search { margin-top: 1rem; height: 62px; }
.recipes-skeleton-filters { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
.recipes-skeleton-sort { width: 58.4px; height: 44px; }
.recipes-skeleton-button { width: 44px; height: 44px; }
.recipes-skeleton-tile { aspect-ratio: 1 / 1; }
`;

export const html = `
<main>
  <h1 id="page-title" class="page-title"><i class="ti ti-book-2 page-title-icon" aria-hidden="true"></i>レシピ</h1>
  <div id="recipes-skeleton" role="status">
    <span class="skeleton-label">読み込み中</span>
    <div aria-hidden="true">
      <span class="skeleton recipes-skeleton-search"></span>
      <div class="recipes-skeleton-filters"><span class="skeleton recipes-skeleton-sort"></span><span class="skeleton recipes-skeleton-button"></span><span class="skeleton recipes-skeleton-button"></span></div>
      <div id="recipes-skeleton-tiles">
        <span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span>
        <span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span>
        <span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span><span class="skeleton recipes-skeleton-tile"></span>
      </div>
    </div>
  </div>
  <div id="search-box" class="search-box" hidden>
    <button type="button" id="search-scope-button" title="探す対象を切り替える"><i class="ti ti-repeat" aria-hidden="true"></i><span id="search-scope-label">名前で探す</span></button>
    <div class="search-input-row">
      <input id="search-input" type="text" autocomplete="off" enterkeyhint="search" placeholder="キーワード" aria-label="名前で探す">
      <button type="button" id="search-clear" class="icon-only" aria-label="キーワードを消す" title="キーワードを消す" hidden><i class="ti ti-x" aria-hidden="true"></i></button>
    </div>
  </div>
  <div id="filter-bar" class="filter-bar" hidden>
    <button type="button" id="sort-button"><i id="sort-key-icon" class="ti" aria-hidden="true"></i><i id="sort-dir-icon" class="ti" aria-hidden="true"></i></button>
    <button type="button" id="tag-filter-button" class="icon-only" aria-label="タグで絞り込む" title="タグで絞り込む"><i class="ti ti-tag" aria-hidden="true"></i></button>
    <button type="button" id="ingredient-filter-button" class="icon-only" aria-label="材料で絞り込む" title="材料で絞り込む"><i class="ti ti-carrot" aria-hidden="true"></i></button>
    <ul id="selected-filters" class="tags removable"></ul>
  </div>
  <p class="error" id="list-error"></p>
  <ul id="recipe-list"></ul>
  <p id="filter-empty" hidden>条件に合うレシピがありません</p>
</main>
<p id="toast" class="toast" role="status"></p>

<button type="button" id="scroll-top-button" class="icon-only scroll-top" aria-label="先頭へ戻る" title="先頭へ戻る" hidden><i class="ti ti-arrow-up" aria-hidden="true"></i></button>

<dialog id="filter-dialog" aria-labelledby="filter-dialog-title">
  <div class="dialog-inner">
    <div class="dialog-header">
      <h2 id="filter-dialog-title">タグで絞り込む</h2>
      <button type="button" id="filter-dialog-close" class="icon-only" aria-label="閉じる" title="閉じる" autofocus><i class="ti ti-x" aria-hidden="true"></i></button>
    </div>
    <input id="filter-search" type="text" autocomplete="off" placeholder="タグを探す" aria-label="タグを探す">
    <ul id="filter-options"></ul>
    <p id="filter-options-empty" hidden></p>
  </div>
</dialog>

<dialog id="sort-menu" class="menu" aria-label="並び順"><ul id="sort-options"></ul></dialog>
`;

// 最後に読み込めた一覧のデータ([レシピ, タグ, 材料名])。戻る・進むで一覧へ戻ったとき、読み直しを待たずに前の表示を作り直して、スクロール位置を戻すために使う
let lastLoaded = null;

// 材料の絞り込みの「余剰在庫」(集計で余っている材料のどれかを含むレシピ)。材料名の選択とは別に持ち、URLは surplus=1
const SURPLUS_LABEL = "余剰在庫";
const SURPLUS_ICON = "ti-packages";
const SURPLUS_PARAM = "surplus";
const SURPLUS_VALUE = "\u0000surplus"; // ダイアログのボタンの識別用。材料名とはぶつからない

// 集計と同じ求め方で、余っている材料の名前の集合を返す。範囲が決まらないときは空
async function loadSurplus(recipes) {
  const [range, settings, inventory] = await Promise.all([
    loadRange(),
    api("GET", "/api/ingredient-settings"),
    api("GET", "/api/inventory"),
  ]);
  if (range.message) return new Set();
  const groups = collectIngredients(range.plans, new Map(recipes.map((r) => [r.id, r])), range.days, buildConversions(recipes), new Map(settings.map((x) => [x.name, x])));
  return surplusNamesOf(groups, new Map(inventory.map((i) => [i.name, i])));
}

export function mount(ctx) {
  let recipes = [];
  // 絞り込みの種類ごとの文言・URLのキー・アイコンと、レシピから値を取り出す関数。キーの並びが札の並び
  const FILTERS = {
    tag: { noun: "タグ", param: "tag", icon: "ti-tag", values: (r) => r.tags },
    ingredient: { noun: "材料", param: "ingredient", icon: "ti-carrot", values: (r) => r.ingredients.map((i) => i.name) },
  };
  const allValues = { tag: [], ingredient: [] }; // tagはid昇順、ingredientは使っているレシピが多い順
  const selectedValues = { tag: [], ingredient: [] }; // 常にallValuesと同じ並び
  let surplusOn = false; // 「余剰在庫」を選んでいるか
  let surplusNames = new Set(); // 余っている材料の名前
  let dialogKind = "tag"; // 絞り込みダイアログで今扱っている種類
  let searchKeyword = ""; // 検索のキーワード(前後の空白は除く)
  let searchScope = "name"; // 探す対象(SEARCH_SCOPES のキー)
  let sortOrder = "new"; // 並び順(new / name / cooked-desc / cooked-asc)
  const candidateBusy = new Set(); // 候補に追加を送信中のレシピのid
  const POPULAR_TAG = "好評"; // 一覧タイルを強調するタグ名(完全一致)

  const nameCollator = new Intl.Collator("ja");
  function compareNew(a, b) { return b.id - a.id; }
  function compareName(a, b) { return nameCollator.compare(a.name, b.name) || compareNew(a, b); }
  // 並び順ごとの表示(基準のアイコンと降順か)と比較関数。キーの並びがメニューの順
  const SORT_ORDERS = {
    new: { label: "新着順", icon: "ti-clock", desc: true, compare: compareNew },
    name: { label: "名前順", icon: "ti-abc", desc: false, compare: compareName },
    "cooked-desc": { label: "作った回数が多い順", icon: "ti-chef-hat", desc: true, compare: (a, b) => b.cooked_count - a.cooked_count || compareName(a, b) },
    "cooked-asc": { label: "作った回数が少ない順", icon: "ti-chef-hat", desc: false, compare: (a, b) => a.cooked_count - b.cooked_count || compareName(a, b) },
  };

  // 探す対象ごとの文言と、キーワードと比べる文字列。キーの並びが切り替えの順
  // 複数の値は改行でつなぐ。語は空白を含まないので、語ごとにどれか1つに含まれていれば一致になる
  const SEARCH_SCOPES = {
    name: { label: "名前で探す", text: (r) => r.name },
    body: { label: "名前と本文で探す", text: (r) => r.name + "\n" + r.bodies.map((b) => b.text).join("\n") },
    tag: { label: "タグで探す", text: (r) => FILTERS.tag.values(r).join("\n") },
    ingredient: { label: "材料名で探す", text: (r) => FILTERS.ingredient.values(r).join("\n") },
  };

  // 大文字小文字・全角半角・ひらがなカタカナを区別せずに比べるための正規化
  function normalizeForSearch(s) {
    return s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  }

  // キーワードを空白で区切り、すべての語を含むときに一致とする(語が無ければ常に一致)
  function matchesKeyword(text, keyword) {
    const target = normalizeForSearch(text);
    return normalizeForSearch(keyword).split(/\s+/).filter(Boolean).every((w) => target.includes(w));
  }

  function readSelectedFromUrl(kind) {
    const names = new URLSearchParams(location.search).getAll(FILTERS[kind].param);
    return allValues[kind].filter((v) => names.includes(v));
  }

  function readKeywordFromUrl() {
    return new URLSearchParams(location.search).get("q") ?? "";
  }

  // 知らない値・name は名前のみとして扱う
  function readScopeFromUrl() {
    const v = new URLSearchParams(location.search).get("scope");
    return v !== null && v !== "name" && Object.hasOwn(SEARCH_SCOPES, v) ? v : "name";
  }

  // 知らない値・new は新着順として扱う
  function readSortFromUrl() {
    const v = new URLSearchParams(location.search).get("sort");
    return v !== null && v !== "new" && Object.hasOwn(SORT_ORDERS, v) ? v : "new";
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (searchKeyword !== "") params.set("q", searchKeyword);
    if (searchScope !== "name") params.set("scope", searchScope);
    if (sortOrder !== "new") params.set("sort", sortOrder);
    if (surplusOn) params.set(SURPLUS_PARAM, "1");
    for (const [kind, f] of Object.entries(FILTERS)) {
      for (const v of selectedValues[kind]) params.append(f.param, v);
    }
    const qs = params.toString();
    // ルーターが履歴の項目に覚えた印(スクロール位置の鍵など)を消さないよう、state はそのまま渡す
    history.replaceState(history.state, "", qs ? "?" + qs : location.pathname);
  }

  function matchesSearch(recipe) {
    return matchesKeyword(SEARCH_SCOPES[searchScope].text(recipe), searchKeyword);
  }

  function filteredRecipes() {
    return recipes.filter((r) => Object.entries(FILTERS).every(([kind, f]) => {
      const have = f.values(r);
      return selectedValues[kind].every((v) => have.includes(v));
    }) && (!surplusOn || r.ingredients.some((i) => surplusNames.has(i.name))) && matchesSearch(r)).sort(SORT_ORDERS[sortOrder].compare);
  }

  function hasSelection() {
    return surplusOn || Object.values(selectedValues).some((a) => a.length > 0);
  }

  function setSelected(kind, name, on) {
    const set = new Set(selectedValues[kind]);
    if (on) set.add(name);
    else set.delete(name);
    selectedValues[kind] = allValues[kind].filter((v) => set.has(v));
    applyFilter();
  }

  function setSurplus(on) {
    surplusOn = on;
    applyFilter();
  }

  function applyFilter() {
    writeUrl();
    renderSelectedFilters();
    renderList();
    if ($("filter-dialog").open) renderFilterOptions();
  }

  function createSelectedItem(iconClass, name, label, onRemove) {
    const li = document.createElement("li");
    li.className = "tag";
    const icon = document.createElement("i");
    icon.className = "ti " + iconClass;
    icon.setAttribute("aria-hidden", "true");
    li.append(icon, name);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-only";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
    button.addEventListener("click", onRemove);
    li.appendChild(button);
    return li;
  }

  function renderSelectedFilters() {
    const items = [];
    if (surplusOn) items.push(createSelectedItem(SURPLUS_ICON, SURPLUS_LABEL, "「" + SURPLUS_LABEL + "」を外す", () => setSurplus(false)));
    for (const [kind, f] of Object.entries(FILTERS)) {
      for (const name of selectedValues[kind]) {
        items.push(createSelectedItem(f.icon, name, f.noun + "「" + name + "」を外す", () => setSelected(kind, name, false)));
      }
    }
    $("selected-filters").replaceChildren(...items);
  }

  function createAddPanel() {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "tile tile-add";
    link.href = "/recipe";
    link.target = "_blank";
    const visual = document.createElement("div");
    visual.className = "tile-visual";
    const icon = document.createElement("i");
    icon.className = "ti ti-plus";
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "tile-add-label";
    label.textContent = "追加";
    visual.append(icon, label);
    link.appendChild(visual);
    li.appendChild(link);
    return li;
  }

  // 作った回数の段階(1〜5)。回数÷最大値を20%ごとに切り上げる。0回は0
  function cookedLevel(count, max) {
    return count > 0 ? Math.ceil(count * 5 / max) : 0;
  }

  function createTile(recipe, maxCooked) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "tile";
    link.href = "/recipe?id=" + recipe.id;
    link.target = "_blank";
    link.title = recipe.name;
    const visual = document.createElement("div");
    visual.className = "tile-visual";
    if (recipe.tags.includes(POPULAR_TAG)) visual.classList.add("popular");
    if (recipe.image_url) {
      const img = document.createElement("img");
      img.className = "tile-image";
      img.src = recipe.image_url;
      img.alt = "";
      img.loading = "lazy";
      visual.appendChild(img);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "tile-placeholder";
      const icon = document.createElement("i");
      icon.className = "ti ti-bowl-spoon";
      icon.setAttribute("aria-hidden", "true");
      placeholder.appendChild(icon);
      visual.appendChild(placeholder);
    }
    const footer = document.createElement("div");
    footer.className = "tile-footer";
    const selectable = recipe.tags.filter((t) => !selectedValues.tag.includes(t));
    const tags = selectable.filter((t) => t !== POPULAR_TAG);
    if (selectable.length > tags.length) {
      const popular = document.createElement("span");
      popular.className = "tile-popular-label";
      popular.textContent = POPULAR_TAG;
      footer.appendChild(popular);
    }
    if (tags.length > 0) {
      const ul = document.createElement("ul");
      ul.className = "tile-tags";
      for (const t of tags) {
        const tag = document.createElement("li");
        tag.className = "tag";
        tag.dataset.tag = t;
        tag.textContent = t;
        ul.appendChild(tag);
      }
      const more = document.createElement("li");
      more.className = "tag tile-tags-more";
      more.hidden = true;
      ul.appendChild(more);
      footer.appendChild(ul);
    }
    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = recipe.name;
    footer.appendChild(name);
    visual.appendChild(footer);
    if (recipe.cooked_count > 0) {
      const cooked = cookedContent(recipe.cooked_count);
      cooked.classList.add("tile-cooked");
      cooked.dataset.level = String(cookedLevel(recipe.cooked_count, maxCooked));
      visual.appendChild(cooked);
    }
    link.appendChild(visual);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "icon-only tile-candidate";
    add.dataset.id = String(recipe.id);
    const label = "「" + recipe.name + "」を候補に追加";
    add.setAttribute("aria-label", label);
    add.title = label;
    add.innerHTML = '<span class="tile-candidate-mark"><i class="ti ti-calendar-plus" aria-hidden="true"></i></span>';
    add.disabled = candidateBusy.has(recipe.id);
    add.addEventListener("click", () => addCandidate(recipe, add));
    li.append(link, add);
    return li;
  }

  function candidateButton(id) {
    return $("recipe-list").querySelector('.tile-candidate[data-id="' + id + '"]');
  }

  // 候補の先頭に1件足す。送信中はそのレシピのボタンだけ押せない(ダブルタップで2件入らないように)
  async function addCandidate(recipe, button) {
    if (candidateBusy.has(recipe.id)) return;
    const hadFocus = document.activeElement === button;
    $("list-error").textContent = "";
    candidateBusy.add(recipe.id);
    button.disabled = true;
    try {
      await api("POST", "/api/plans", { date: null, meal: "candidate", recipe_id: recipe.id, index: 0 });
      if (ctx.signal.aborted) return;
      showToast($("toast"), "「" + recipe.name + "」を候補に追加しました");
    } catch (e) {
      if (ctx.signal.aborted) return;
      $("list-error").textContent = "候補に追加できませんでした: " + e.message;
    } finally {
      candidateBusy.delete(recipe.id);
      // 送信中に絞り込みなどで描き直されていれば、今のタイルのボタンを戻す
      const current = candidateButton(recipe.id);
      if (current) {
        current.disabled = false;
        if (hadFocus) current.focus();
      }
    }
  }

  // 1行に収まらないタグを末尾から隠し、隠した数を「+N」にまとめる
  function fitTileTags(ul) {
    const tags = [...ul.querySelectorAll(".tag:not(.tile-tags-more)")];
    const more = ul.querySelector(".tile-tags-more");
    for (const t of tags) {
      t.hidden = false;
      t.classList.remove("shrink");
    }
    more.hidden = true;
    let visible = tags.length;
    while (ul.scrollWidth > ul.clientWidth && visible > 1) {
      visible--;
      tags[visible].hidden = true;
      more.textContent = "+" + (tags.length - visible);
      more.hidden = false;
    }
    if (ul.scrollWidth > ul.clientWidth) tags[0].classList.add("shrink");
  }

  function fitAllTileTags() {
    for (const ul of document.querySelectorAll(".tile-tags")) fitTileTags(ul);
  }

  let fitScheduled = false;
  ctx.listen(window, "resize", () => {
    if (fitScheduled) return;
    fitScheduled = true;
    requestAnimationFrame(() => {
      fitScheduled = false;
      if (ctx.signal.aborted) return;
      fitAllTileTags();
    });
  });

  function renderList() {
    const list = $("recipe-list");
    const shown = filteredRecipes();
    const maxCooked = recipes.reduce((m, r) => Math.max(m, r.cooked_count), 0);
    list.replaceChildren(createAddPanel(), ...shown.map((r) => createTile(r, maxCooked)));
    $("filter-empty").hidden = !((hasSelection() || searchKeyword !== "") && shown.length === 0);
    fitAllTileTags();
  }

  function createOption(value, label, pressed, onClick) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.value = value;
    button.setAttribute("aria-pressed", String(pressed));
    if (pressed) {
      const icon = document.createElement("i");
      icon.className = "ti ti-check";
      icon.setAttribute("aria-hidden", "true");
      button.appendChild(icon);
    }
    button.append(label);
    button.addEventListener("click", onClick);
    li.appendChild(button);
    return li;
  }

  function renderFilterOptions() {
    const kind = dialogKind;
    const f = FILTERS[kind];
    const selected = selectedValues[kind];
    const keyword = $("filter-search").value.trim();
    const coValues = new Set(filteredRecipes().flatMap(f.values));
    const shown = allValues[kind].filter((v) => selected.includes(v) || (coValues.has(v) && matchesKeyword(v, keyword)));
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.value : undefined;
    const surplusItem = kind === "ingredient" ? [createOption(SURPLUS_VALUE, SURPLUS_LABEL, surplusOn, () => setSurplus(!surplusOn))] : [];
    $("filter-options").replaceChildren(...surplusItem, ...shown.map((name) => {
      const pressed = selected.includes(name);
      return createOption(name, name, pressed, () => setSelected(kind, name, !pressed));
    }));
    const empty = $("filter-options-empty");
    if (shown.every((v) => selected.includes(v))) {
      empty.textContent = keyword
        ? "「" + keyword + "」を含む、一緒に選べる" + f.noun + "はありません"
        : "一緒に選べる" + f.noun + "はありません";
      empty.hidden = false;
    } else {
      empty.hidden = true;
    }
    if (focused !== undefined) {
      const same = [...$("filter-options").querySelectorAll("button")].find((b) => b.dataset.value === focused);
      (same || $("filter-dialog-close")).focus();
    }
  }

  const sortMenu = $("sort-menu");
  function renderSortButton() {
    const order = SORT_ORDERS[sortOrder];
    $("sort-key-icon").className = "ti " + order.icon;
    $("sort-dir-icon").className = "ti " + (order.desc ? "ti-sort-descending" : "ti-sort-ascending");
    const label = "並び順: " + order.label;
    $("sort-button").setAttribute("aria-label", label);
    $("sort-button").title = label;
  }

  $("sort-options").replaceChildren(...Object.entries(SORT_ORDERS).map(([key, order]) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.sort = key;
    button.innerHTML = '<i class="ti ti-check" aria-hidden="true"></i>';
    button.append(order.label);
    button.addEventListener("click", () => {
      if (key !== sortOrder) {
        sortOrder = key;
        renderSortButton();
        applyFilter();
      }
      sortMenu.close();
    });
    li.appendChild(button);
    return li;
  }));

  $("sort-button").addEventListener("click", () => {
    const options = [...$("sort-options").querySelectorAll("button")];
    for (const b of options) {
      if (b.dataset.sort === sortOrder) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    }
    sortMenu.showModal();
    placeMenu(sortMenu, $("sort-button"), "left");
    options.find((b) => b.dataset.sort === sortOrder).focus();
  });
  onOutsideTap(sortMenu, () => sortMenu.close());


  ctx.listen(window, "resize", () => {
    if (sortMenu.open) placeMenu(sortMenu, $("sort-button"), "left");
  });

  const filterDialog = $("filter-dialog");
  function openFilterDialog(kind) {
    dialogKind = kind;
    const noun = FILTERS[kind].noun;
    $("filter-dialog-title").textContent = noun + "で絞り込む";
    $("filter-search").placeholder = noun + "を探す";
    $("filter-search").setAttribute("aria-label", noun + "を探す");
    $("filter-search").value = "";
    renderFilterOptions();
    filterDialog.showModal();
  }
  $("tag-filter-button").addEventListener("click", () => openFilterDialog("tag"));
  $("ingredient-filter-button").addEventListener("click", () => openFilterDialog("ingredient"));
  $("filter-dialog-close").addEventListener("click", () => filterDialog.close());
  onOutsideTap(filterDialog, () => filterDialog.close());
  $("filter-search").addEventListener("input", renderFilterOptions);

  // タイル上の札を押したら詳細へ移らず、そのタグを絞り込みに加えて先頭へ移る(「+N」と札の外は詳細へ移る)
  $("recipe-list").addEventListener("click", (e) => {
    const tag = e.target.closest(".tile-tags .tag[data-tag]");
    if (!tag) return;
    e.preventDefault();
    setSelected("tag", tag.dataset.tag, true);
    window.scrollTo(0, 0);
  });

  const searchInput = $("search-input");
  function renderSearchScope() {
    $("search-scope-label").textContent = SEARCH_SCOPES[searchScope].label;
    searchInput.setAttribute("aria-label", SEARCH_SCOPES[searchScope].label);
  }
  function updateClearButton() {
    $("search-clear").hidden = searchInput.value === "";
  }
  $("search-scope-button").addEventListener("click", () => {
    const keys = Object.keys(SEARCH_SCOPES);
    searchScope = keys[(keys.indexOf(searchScope) + 1) % keys.length];
    renderSearchScope();
    applyFilter();
  });
  searchInput.addEventListener("input", () => {
    searchKeyword = searchInput.value.trim();
    updateClearButton();
    applyFilter();
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) searchInput.blur();
  });
  $("search-clear").addEventListener("click", () => {
    searchInput.value = "";
    searchKeyword = "";
    updateClearButton();
    applyFilter();
    searchInput.focus();
  });

  let loadSeq = 0;
  let loading = false;
  let listLoaded = false; // 一度でも読み込めたか

  // refresh=true は画面を移っていない読み直し(戻るでキャッシュから復元・タブやアプリから戻ったとき)。読み込めていれば条件・入力欄をそのままにし、失敗しても前の表示を残す
  async function loadList(refresh = false) {
    const error = $("list-error");
    const keep = refresh && listLoaded;
    if (!keep) error.textContent = "";
    const seq = ++loadSeq;
    loading = true;
    let loaded;
    try {
      const recipesRequest = api("GET", "/api/recipes");
      loaded = await Promise.all([recipesRequest, api("GET", "/api/tags"), api("GET", "/api/ingredient-names"), recipesRequest.then(loadSurplus)]);
    } catch (e) {
      if (seq !== loadSeq || ctx.signal.aborted) return;
      loading = false;
      $("recipes-skeleton").hidden = true;
      if (keep) {
        error.textContent = "一覧を読み込めませんでした: " + e.message;
        return;
      }
      listLoaded = false;
      recipes = [];
      surplusOn = false;
      surplusNames = new Set();
      for (const kind of Object.keys(FILTERS)) {
        allValues[kind] = [];
        selectedValues[kind] = [];
      }
      sortMenu.close();
      $("recipe-list").replaceChildren();
      $("selected-filters").replaceChildren();
      $("search-box").hidden = true;
      $("filter-bar").hidden = true;
      $("filter-empty").hidden = true;
      error.textContent = "一覧を読み込めませんでした: " + e.message;
      return;
    }
    if (seq !== loadSeq || ctx.signal.aborted) return;
    loading = false;
    lastLoaded = loaded;
    showLoaded(loaded, keep);
    // 再読み込みで開き直したときは、一覧を出してからスクロール位置を戻す(殻を開いた時点では中身が無く戻せない)
    if (!keep && ctx.restoring) ctx.restoreScroll();
  }

  // 読み込んだ一覧を出す。keep=true なら今の入力欄・探す対象・並び順のまま、消えたタグ・材料だけ選択から外す。false ならURLから条件を戻す
  function showLoaded(loaded, keep) {
    const error = $("list-error");
    $("recipes-skeleton").hidden = true;
    error.textContent = "";
    [recipes, allValues.tag, allValues.ingredient, surplusNames] = loaded;
    if (keep) {
      // 今の入力欄・探す対象・並び順のまま、消えたタグ・材料だけ選択から外す
      for (const kind of Object.keys(FILTERS)) selectedValues[kind] = selectedValues[kind].filter((v) => allValues[kind].includes(v));
      applyFilter();
      return;
    }
    listLoaded = true;
    $("search-box").hidden = false;
    $("filter-bar").hidden = false;
    searchInput.value = readKeywordFromUrl();
    searchKeyword = searchInput.value.trim();
    updateClearButton();
    searchScope = readScopeFromUrl();
    renderSearchScope();
    for (const kind of Object.keys(FILTERS)) selectedValues[kind] = readSelectedFromUrl(kind);
    surplusOn = new URLSearchParams(location.search).get(SURPLUS_PARAM) === "1";
    sortOrder = readSortFromUrl();
    renderSortButton();
    applyFilter();
  }

  // ブラウザの戻るでキャッシュから復元されたとき(殻の外の画面から戻ったとき)は、詳細ページでの変更を反映するため読み直す。失敗しても、読み込めていれば前の表示を残す
  ctx.listen(window, "pageshow", (e) => {
    if (e.persisted) loadList(true);
  });

  // タブやアプリから戻ったとき、別のタブでの「作った」・編集・削除を反映する。条件と並び順は今のまま
  ctx.listen(document, "visibilitychange", () => {
    if (document.visibilityState !== "visible" || loading || candidateBusy.size > 0 || centerDialogOpen()) return;
    loadList(true);
  });

  setupScrollTop($("scroll-top-button"), ctx.signal);
  if (ctx.restoring && lastLoaded) {
    // 戻る・進むで来たときは、前に読み込めた一覧でURLの条件どおりにすぐ出し(ルーターがこの後スクロール位置を戻す)、裏で読み直す
    showLoaded(lastLoaded, false);
    loadList(true);
  } else {
    loadList();
  }
}
