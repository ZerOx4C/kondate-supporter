"use strict";

let recipes = [];
// 絞り込みの種類ごとの文言・URLのキー・アイコンと、レシピから値を取り出す関数。キーの並びが札の並び
const FILTERS = {
  tag: { noun: "タグ", param: "tag", icon: "ti-tag", values: (r) => r.tags },
  ingredient: { noun: "材料", param: "ingredient", icon: "ti-carrot", values: (r) => r.ingredients.map((i) => i.name) },
};
const allValues = { tag: [], ingredient: [] }; // tagはid昇順、ingredientは使っているレシピが多い順
const selectedValues = { tag: [], ingredient: [] }; // 常にallValuesと同じ並び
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
  for (const [kind, f] of Object.entries(FILTERS)) {
    for (const v of selectedValues[kind]) params.append(f.param, v);
  }
  const qs = params.toString();
  history.replaceState(null, "", qs ? "?" + qs : location.pathname);
}

function matchesSearch(recipe) {
  return matchesKeyword(SEARCH_SCOPES[searchScope].text(recipe), searchKeyword);
}

function filteredRecipes() {
  return recipes.filter((r) => Object.entries(FILTERS).every(([kind, f]) => {
    const have = f.values(r);
    return selectedValues[kind].every((v) => have.includes(v));
  }) && matchesSearch(r)).sort(SORT_ORDERS[sortOrder].compare);
}

function hasSelection() {
  return Object.values(selectedValues).some((a) => a.length > 0);
}

function setSelected(kind, name, on) {
  const set = new Set(selectedValues[kind]);
  if (on) set.add(name);
  else set.delete(name);
  selectedValues[kind] = allValues[kind].filter((v) => set.has(v));
  applyFilter();
}

function applyFilter() {
  writeUrl();
  renderSelectedFilters();
  renderList();
  if ($("filter-dialog").open) renderFilterOptions();
}

function renderSelectedFilters() {
  const items = [];
  for (const [kind, f] of Object.entries(FILTERS)) {
    for (const name of selectedValues[kind]) {
      const li = document.createElement("li");
      li.className = "tag";
      const icon = document.createElement("i");
      icon.className = "ti " + f.icon;
      icon.setAttribute("aria-hidden", "true");
      li.append(icon, name);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "icon-only";
      const label = f.noun + "「" + name + "」を外す";
      button.setAttribute("aria-label", label);
      button.title = label;
      button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
      button.addEventListener("click", () => setSelected(kind, name, false));
      li.appendChild(button);
      items.push(li);
    }
  }
  $("selected-filters").replaceChildren(...items);
}

function createAddPanel() {
  const li = document.createElement("li");
  const link = document.createElement("a");
  link.className = "tile tile-add";
  link.href = "recipe.html";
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
  link.href = "recipe.html?id=" + recipe.id;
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
    showToast($("toast"), "「" + recipe.name + "」を候補に追加しました");
  } catch (e) {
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
window.addEventListener("resize", () => {
  if (fitScheduled) return;
  fitScheduled = true;
  requestAnimationFrame(() => {
    fitScheduled = false;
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

function renderFilterOptions() {
  const kind = dialogKind;
  const f = FILTERS[kind];
  const selected = selectedValues[kind];
  const keyword = $("filter-search").value.trim();
  const coValues = new Set(filteredRecipes().flatMap(f.values));
  const shown = allValues[kind].filter((v) => selected.includes(v) || (coValues.has(v) && matchesKeyword(v, keyword)));
  const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.value : undefined;
  $("filter-options").replaceChildren(...shown.map((name) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.value = name;
    const pressed = selected.includes(name);
    button.setAttribute("aria-pressed", String(pressed));
    if (pressed) {
      const icon = document.createElement("i");
      icon.className = "ti ti-check";
      icon.setAttribute("aria-hidden", "true");
      button.appendChild(icon);
    }
    button.append(name);
    button.addEventListener("click", () => setSelected(kind, name, !pressed));
    li.appendChild(button);
    return li;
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

setupPageNav($("page-nav"));
setupMainMenu($("menu-button"), $("main-menu"), "left");

window.addEventListener("resize", () => {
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
    loaded = await Promise.all([api("GET", "/api/recipes"), api("GET", "/api/tags"), api("GET", "/api/ingredient-names")]);
  } catch (e) {
    if (seq !== loadSeq) return;
    loading = false;
    $("recipes-skeleton").hidden = true;
    if (keep) {
      error.textContent = "一覧を読み込めませんでした: " + e.message;
      return;
    }
    listLoaded = false;
    recipes = [];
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
  if (seq !== loadSeq) return;
  loading = false;
  $("recipes-skeleton").hidden = true;
  error.textContent = "";
  [recipes, allValues.tag, allValues.ingredient] = loaded;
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
  sortOrder = readSortFromUrl();
  renderSortButton();
  applyFilter();
}

// ブラウザの戻るでキャッシュから復元されたときは、詳細ページでの変更を反映するため読み直す。失敗しても、読み込めていれば前の表示を残す
window.addEventListener("pageshow", (e) => {
  if (e.persisted) loadList(true);
});

// タブやアプリから戻ったとき、別のタブでの「作った」・編集・削除を反映する。条件と並び順は今のまま
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || loading || candidateBusy.size > 0 || centerDialogOpen()) return;
  loadList(true);
});

setupScrollTop($("scroll-top-button"));
loadList();
