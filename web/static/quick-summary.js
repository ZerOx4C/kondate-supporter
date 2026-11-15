"use strict";
// クイックサマリ。毎日・今日・明日の献立を見るだけで並べる画面(置く・動かす・外す・編集の操作は無い)。
// 今日は朝4時区切り(端末の時刻から4時間引いた日付)。開いたときと、戻るでキャッシュから復元されたときに決め直して読み直す。
// パネルの見せ方は plans.js の閲覧と同じ(plans.js のパネルは編集の状態と結び付いているので写している。直すときは両方を直す)

const MEALS = [["breakfast", "朝"], ["lunch", "昼"], ["dinner", "夜"]];
const DAY_START_HOUR = 4;

let recipesById = new Map();
let loadSeq = 0;

// 朝4時区切りの今日(年月日だけのDate)。計算は年月日時の数で行う(ミリ秒を引くと夏時間で日付がずれるため)
function summaryToday(now) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() - DAY_START_HOUR);
}

// 同じ名前の中で並び順の何番目か。数え方は plans.js・summary.js・recipe.js とそろえる(変えるときは4か所を直す)
function occurrencesOf(ingredients) {
  const seen = new Map();
  return ingredients.map((i) => {
    const n = seen.get(i.name) ?? 0;
    seen.set(i.name, n + 1);
    return n;
  });
}

// 材料の変更が効いているか。追加が1件以上あるか、レシピに今ある組を削除状態にしているとき。レシピに無い組は無視する
function ingredientsChanged(recipe, changes) {
  if (changes.added.length > 0) return true;
  const occurrences = occurrencesOf(recipe.ingredients);
  return recipe.ingredients.some((i, index) =>
    changes.removed.some((r) => r.name === i.name && r.occurrence === occurrences[index]));
}

function createThumbPlaceholder(iconClass) {
  const placeholder = document.createElement("span");
  placeholder.className = "plan-thumb plan-thumb-placeholder";
  const icon = document.createElement("i");
  icon.className = "ti " + iconClass;
  icon.setAttribute("aria-hidden", "true");
  placeholder.appendChild(icon);
  return placeholder;
}

function createIngredientsMark() {
  const mark = document.createElement("span");
  mark.className = "plan-ingredients-mark";
  mark.title = "材料を変更";
  const icon = document.createElement("i");
  icon.className = "ti ti-carrot";
  icon.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.className = "plan-sr-only";
  label.textContent = "、材料を変更";
  mark.append(icon, label);
  return mark;
}

// リンクの中の要素のaria-labelは読まれないので、読み上げ名は見えない文字で持つ
function createServingsView(recipe, plan) {
  const own = plan.servings ?? null;
  const shown = own ?? recipe.servings;
  const changed = own !== null && own !== recipe.servings;
  const view = document.createElement("span");
  view.className = "plan-servings" + (changed ? " changed" : "");
  view.title = changed ? recipe.servings + "人分から変更" : shown + "人分";
  const icon = document.createElement("i");
  icon.className = "ti ti-user";
  icon.setAttribute("aria-hidden", "true");
  const number = document.createElement("span");
  number.setAttribute("aria-hidden", "true");
  number.textContent = String(shown);
  const label = document.createElement("span");
  label.className = "plan-sr-only";
  label.textContent = "、" + (changed ? shown + "人分、" + recipe.servings + "人分から変更" : shown + "人分");
  view.append(icon, number, label);
  return view;
}

function createRecipePanel(recipe, plan) {
  const link = document.createElement("a");
  link.className = "plan-panel-link";
  link.href = "recipe.html?plan_id=" + plan.id;
  link.title = recipe.name;
  if (recipe.image_url) {
    const img = document.createElement("img");
    img.className = "plan-thumb";
    img.src = recipe.image_url;
    img.alt = "";
    img.loading = "lazy";
    link.appendChild(img);
  } else {
    link.appendChild(createThumbPlaceholder("ti-bowl-spoon"));
  }
  const name = document.createElement("span");
  name.className = "plan-name";
  name.textContent = recipe.name;
  link.appendChild(name);
  if (ingredientsChanged(recipe, plan.ingredient_changes)) link.appendChild(createIngredientsMark());
  // レシピの人数が0(未設定)のときは、元の人数が無く量を換算できないので人数は出さない
  if (recipe.servings > 0) link.appendChild(createServingsView(recipe, plan));
  const li = document.createElement("li");
  li.className = "plan-panel";
  li.appendChild(link);
  return li;
}

// メモのパネルは移る先が無いので、リンクにもボタンにもしない。押しても何も起きない
function createMemoPanel(memo) {
  const body = document.createElement("span");
  body.className = "plan-panel-body";
  body.title = memo;
  body.appendChild(createThumbPlaceholder("ti-note"));
  const name = document.createElement("span");
  name.className = "plan-name";
  name.textContent = memo;
  body.appendChild(name);
  const li = document.createElement("li");
  li.className = "plan-panel";
  li.appendChild(body);
  return li;
}

// レシピが読めた一覧に無い行は出さない(献立と同じ)
function createPanel(plan) {
  if (plan.memo !== null) return createMemoPanel(plan.memo);
  const recipe = recipesById.get(plan.recipe_id);
  return recipe ? createRecipePanel(recipe, plan) : null;
}

// 朝・昼・夜の帯を、パネルのある帯だけ並べる。1つも無ければ「献立がありません」
function renderDay(dayEl, plans) {
  const bands = [];
  for (const [meal, label] of MEALS) {
    const panels = plans.filter((p) => p.meal === meal).map(createPanel).filter((li) => li !== null);
    if (panels.length === 0) continue;
    const list = document.createElement("ul");
    list.className = "plan-list plan-meal";
    list.dataset.meal = meal;
    list.setAttribute("aria-label", label);
    list.append(...panels);
    bands.push(list);
  }
  if (bands.length > 0) {
    dayEl.replaceChildren(...bands);
    return;
  }
  const empty = document.createElement("p");
  empty.className = "quick-empty";
  empty.textContent = "献立がありません";
  dayEl.replaceChildren(empty);
}

async function loadQuickSummary() {
  const seq = ++loadSeq;
  const today = summaryToday(new Date());
  const tomorrow = addDays(today, 1);
  const [recipesRes, plansRes] = await Promise.allSettled([
    api("GET", "/api/recipes"),
    api("GET", "/api/plans?from=" + toIsoDate(today) + "&to=" + toIsoDate(tomorrow)),
  ]);
  if (seq !== loadSeq) return;

  if (plansRes.status === "rejected" || recipesRes.status === "rejected") {
    const reason = plansRes.status === "rejected" ? plansRes.reason : recipesRes.reason;
    for (const id of ["daily-area", "today-area", "tomorrow-area"]) $(id).hidden = true;
    $("quick-error").textContent = "献立を読み込めませんでした: " + reason.message;
    return;
  }
  $("quick-error").textContent = "";
  recipesById = new Map(recipesRes.value.map((r) => [r.id, r]));
  const plans = plansRes.value;

  const daily = plans.filter((p) => p.date === null && p.meal === null).map(createPanel).filter((li) => li !== null);
  $("daily-list").replaceChildren(...daily);
  $("daily-area").hidden = daily.length === 0;

  // 見出しは中身と同じときに書き換える(別の日の中身に新しい日付が付いて見えないように)
  $("today-title").textContent = "今日 " + formatDay(today);
  $("tomorrow-title").textContent = "明日 " + formatDay(tomorrow);
  renderDay($("today-day"), plans.filter((p) => p.date === toIsoDate(today)));
  renderDay($("tomorrow-day"), plans.filter((p) => p.date === toIsoDate(tomorrow)));
  $("today-area").hidden = false;
  $("tomorrow-area").hidden = false;
}

setupPageNav($("page-nav"));
setupMainMenu($("menu-button"), $("main-menu"));
loadQuickSummary();
// 戻るでキャッシュから復元されたとき、今日と明日を決め直して読み直す
window.addEventListener("pageshow", (e) => {
  if (e.persisted) loadQuickSummary();
});
