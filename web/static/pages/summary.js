// 集計の画面(/summary)。見出しの下に、集計の範囲(献立に置いた「ここで在庫確認」と「ここまで買い物」の目印の間)の行と、その範囲の献立の材料の合計を置く。
// 材料名ごとに1行にまとめ、量と参考量の単位を切り替えて合計できる(切り替えた単位・表示順・非表示はDBに材料名ごとに保存し、調整モードで、表示順はドラッグで入れ替え、非表示は目のボタンで切り替える。非表示の行は調整モード以外では出さない)。献立の行の材料は、レシピの材料から削除状態にしたものを除き、追加した材料(人数で換算しない)を足したもの。表の先頭には、その材料が1つも無い献立の件数と内訳を出す固定の行を足す(調整モードでも操作できない)。表示中の単位で書かれていない値は、全レシピの材料から求めた平均換算量で換算して合計に入れ、換算できない値は合計から除いて警告を出す。
// 表示モードは集計・調整・買い物リストの3つ。集計モードでは在庫(GET /api/inventory)との差分を量の右に出し、買い物リストモードでは在庫の足りない材料だけを足りない量で出す。
// 切り替えボタンの右隣の「買い物リストをコピー」は、どのモードでも買い物リストモードの表と同じ行を「材料名 量」の1行ずつにしてクリップボードへ写す
// 内訳の各行の編集ボタンは plan-edit.js の部品(献立と共用)を開く。保存・削除が成功したら前の表示を残して集計を読み直し、同じ内訳を開き直す
// 表示モードは開くたび(戻る・進むで来たときを含む)に集計から始める。戻る・進むで来たときは読み込み後にスクロール位置を戻す

import { setupPlanEdit } from "/plan-edit.js";

export const title = "集計";

export const css = String.raw`
/* 範囲の行。読み上げは隠した名前だけにし、アイコンと文字の並びは読ませない */
.summary-range { margin: 0.5rem 0 0; }
.summary-range-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.summary-range-text { display: inline-flex; align-items: center; gap: 0.3rem; flex-wrap: wrap; }
.summary-range-text .ti { font-size: 1.2rem; }
.summary-range-text .ti-shopping-cart { margin-left: 0.2rem; }
.summary-options { display: flex; gap: 0.5rem; margin-top: 1rem; }
:is(#mode-toggle, #copy-shopping) { padding: 0 0.6rem; gap: 0.1rem; }
#summary-table { -webkit-user-select: text; user-select: text; }
#summary-table td { vertical-align: middle; padding-top: 0.25rem; padding-bottom: 0.25rem; }
.amount-table td.unit-cell { width: 1%; padding-left: 1rem; }
.amount-table td.breakdown-cell { width: 1%; padding-left: 0; }
.amount-table td.diff-cell { width: 1%; padding-left: 0.5rem; white-space: nowrap; text-align: right; }
.diff-cell .warning-icon { margin-right: 0; }
.diff-badge { display: inline-block; font-size: 0.8rem; line-height: 1.4; padding: 0.05rem 0.4rem; border-radius: 8px; }
.diff-surplus { color: #26734d; background: #e6f4ea; }
.diff-shortage { color: #c01c28; background: #fbe9eb; }
#summary-table :is(.breakdown-button, .unit-button, .hidden-button) { min-width: 36px; min-height: 36px; border: none; background: none; color: #bbb; }
#summary-table :is(.breakdown-button, .unit-button, .hidden-button):active { background: none; color: #555; }
@media (hover: hover) {
  #summary-table :is(.breakdown-button, .unit-button, .hidden-button):hover { background: none; color: #555; }
}
#summary-table .hidden-button { flex: none; }
#summary-table tr.row-hidden :is(.name-text, td:nth-child(2)) { opacity: 0.4; }
.name-wrap { display: flex; align-items: center; }
.name-wrap > .name-text { min-width: 0; }
.order-grip { flex: none; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; color: #bbb; cursor: grab; touch-action: none; }
#summary-table.sorting .order-grip { cursor: grabbing; }
#summary-table.sorting tr:not(.dragging) { transition: transform 0.15s; }
#summary-table tr.dragging { position: relative; z-index: 1; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25); }
#summary-table tr.dragging td { background: #fff; border-top-color: transparent; }
@media (prefers-reduced-motion: reduce) { #summary-table.sorting tr:not(.dragging) { transition: none; } }
:is(.summary-warning, .unset-row) { color: #8a6d00; }
.warning-icon { color: #e0a800; margin-right: 0.3rem; vertical-align: -0.125em; }
#breakdown-list { list-style: none; margin: 0; padding: 0; }
#breakdown-list li { display: flex; align-items: center; }
#breakdown-list li + li { border-top: 1px solid #ddd; }
#breakdown-list .breakdown-link { flex: 1; min-width: 0; }
/* 内訳の行の編集ボタン。集計表の内訳ボタンと同じく枠なしで薄い色にし、押せる大きさは44px四方 */
.breakdown-edit { flex: none; min-height: 44px; border: none; background: none; color: #bbb; }
.breakdown-edit:active { background: none; color: #555; }
@media (hover: hover) {
  .breakdown-edit:hover { background: none; color: #555; }
}
.breakdown-link { display: flex; align-items: center; gap: 0.5rem; min-height: 44px; padding: 0.3rem 0; color: inherit; text-decoration: none; }
a.breakdown-link:active { background: #f0f0f0; }
@media (hover: hover) {
  a.breakdown-link:hover { background: #f0f0f0; }
}
.breakdown-thumb { width: 44px; height: 44px; flex: none; object-fit: cover; }
.breakdown-thumb-placeholder { display: flex; align-items: center; justify-content: center; background: #eee; color: #999; }
.breakdown-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.breakdown-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.breakdown-when { font-size: 0.85rem; color: #777; }
.breakdown-amount { flex: none; white-space: nowrap; padding-right: 0.5rem; }
#page-title { margin: 1rem 0 0; }
/* スケルトンの行。通常モードの集計表の行(高さ・区切り線・量の右端)に合わせる */
.summary-skeleton-rows { margin: 1rem 0; }
.summary-skeleton-row { display: flex; align-items: center; justify-content: space-between; height: 44px; }
.summary-skeleton-row + .summary-skeleton-row { border-top: 1px solid #ddd; }
.summary-skeleton-name { width: 6em; height: 1rem; }
.summary-skeleton-amount { width: 3em; height: 1rem; margin-right: 36px; }
`;

export const html = `
<header>
  <button type="button" id="menu-button" class="icon-only" aria-label="メニュー" title="メニュー"><i class="ti ti-menu-2" aria-hidden="true"></i></button>
  <nav id="page-nav" class="button-group page-nav" aria-label="画面の切り替え">
    <a class="button icon-only" href="/quick-summary" aria-label="クイックサマリ" title="クイックサマリ"><i class="ti ti-bolt" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/plans" aria-label="献立" title="献立"><i class="ti ti-calendar-week" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/recipes" aria-label="レシピ" title="レシピ"><i class="ti ti-book-2" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/inventory" aria-label="在庫" title="在庫"><i class="ti ti-fridge" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/summary" aria-current="page" aria-label="集計" title="集計"><i class="ti ti-receipt" aria-hidden="true"></i></a>
  </nav>
</header>

<dialog id="main-menu" class="menu" aria-label="メニュー"><ul><li><a class="button" id="import-link" href="/import">レシピを取り込む</a></li><li><a class="button" id="stats-link" href="/stats">統計を表示する</a></li></ul></dialog>

<main>
  <h1 id="page-title" class="page-title"><i class="ti ti-receipt page-title-icon" aria-hidden="true"></i>集計</h1>
  <p id="summary-range" class="summary-range" hidden><span class="summary-range-label"></span><span class="summary-range-text" aria-hidden="true"><i class="ti ti-fridge" aria-hidden="true"></i><span class="summary-range-from"></span>〜<i class="ti ti-shopping-cart" aria-hidden="true"></i><span class="summary-range-to"></span></span></p>
  <div class="summary-options"><button type="button" id="mode-toggle" aria-label="表示モード: 集計" title="表示モード: 集計"><i id="mode-icon" class="ti ti-sum" aria-hidden="true"></i><i class="ti ti-repeat" aria-hidden="true"></i></button><button type="button" id="copy-shopping" aria-label="買い物リストをコピー" title="買い物リストをコピー"><i class="ti ti-shopping-cart" aria-hidden="true"></i><i class="ti ti-copy" aria-hidden="true"></i></button></div>
  <p class="error" id="summary-error"></p>
  <p id="summary-warning" class="summary-warning" hidden><i class="ti ti-alert-triangle warning-icon" aria-hidden="true"></i>換算できない量を合計から除いています</p>
  <div id="summary-skeleton" role="status">
    <span class="skeleton-label">読み込み中</span>
    <div class="summary-skeleton-rows" aria-hidden="true">
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
      <div class="summary-skeleton-row"><span class="skeleton summary-skeleton-name"></span><span class="skeleton summary-skeleton-amount"></span></div>
    </div>
  </div>
  <table id="summary-table" class="amount-table" aria-label="材料の合計" hidden><tbody></tbody></table>
  <p id="summary-range-missing" hidden></p>
  <p id="summary-empty" hidden>集計する材料がありません</p>
  <p id="summary-all-hidden" hidden>すべての材料を非表示にしています</p>
  <p id="summary-shopping-empty" hidden>買い足す材料はありません</p>
</main>

<p id="toast" class="toast" role="status"></p>

<dialog id="breakdown-dialog" aria-labelledby="breakdown-dialog-title">
  <div class="dialog-inner">
    <div class="dialog-header">
      <h2 id="breakdown-dialog-title"></h2>
      <button type="button" id="breakdown-dialog-close" class="icon-only" aria-label="閉じる" title="閉じる" autofocus><i class="ti ti-x" aria-hidden="true"></i></button>
    </div>
    <ul id="breakdown-list"></ul>
  </div>
</dialog>
`;

export function mount(ctx) {
  const amountCollator = new Intl.Collator("ja");
  const MEAL_LABELS = { breakfast: "朝", lunch: "昼", dinner: "夜" };
  let loadSeq = 0;
  // 毎日の行を足す日数(在庫確認の日付から買い物の日付まで、両端を含む)
  let rangeDays = 1;
  // 範囲が決まらないときに表の代わりに出す理由の文。決まっていれば null
  let rangeMessage = null;
  // 表示モード。切り替えボタンを押すたびに集計→調整→買い物リストと回す。開くたび(戻る・進むで来たとき・戻るでキャッシュから復元されたときを含む)に集計から始め、覚えない
  const MODES = [
    { key: "summary", label: "集計", icon: "ti-sum" },
    { key: "adjust", label: "調整", icon: "ti-adjustments" },
    { key: "shopping", label: "買い物リスト", icon: "ti-shopping-cart" },
  ];
  let mode = MODES[0];

  function isAdjusting() {
    return mode.key === "adjust";
  }

  function compareText(a, b) {
    return amountCollator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
  }

  let currentGroups = [];
  // 材料を未設定の献立の行(表の先頭に固定する行の内訳)。currentGroups には入れない(並べ替えや保存に混ざらないようにするため)
  let unsetEntries = [];
  // 材料名から在庫の1件 { name, quantity, format, memo } を引く
  let inventoryByName = new Map();

  // 献立の行の材料。レシピの材料から削除状態の組(同じ名前の中で並び順の何番目か)を除き、追加した材料を後ろに足す。
  // 番号は量・参考量に数の無い行も含めて数える(plan-edit.js の材料のダイアログと同じ数え方)。レシピに無い組は当たる行が無いので無視する
  function planIngredients(plan, recipe) {
    const changes = plan.ingredient_changes;
    const removed = new Set(changes.removed.map((r) => r.name + "\u0000" + r.occurrence));
    const seen = new Map();
    const result = [];
    for (const i of recipe.ingredients) {
      const occurrence = seen.get(i.name) ?? 0;
      seen.set(i.name, occurrence + 1);
      if (!removed.has(i.name + "\u0000" + occurrence)) result.push({ ingredient: i, added: false });
    }
    for (const i of changes.added) result.push({ ingredient: i, added: true });
    return result;
  }

  // 材料の変更を反映した後の材料が1つも無い献立の行(候補・メモを除く)を、献立APIの順のまま集める。「適量」だけの材料は行があるので入れない
  function collectUnsetPlans(plans, recipesById) {
    const entries = [];
    for (const plan of plans) {
      if (plan.recipe_id === null || plan.meal === "candidate") continue;
      const recipe = recipesById.get(plan.recipe_id);
      if (recipe && planIngredients(plan, recipe).length === 0) entries.push({ plan, recipe });
    }
    return entries;
  }

  // 表示順は保存した値の昇順、同じ値どうしは材料名の順
  function compareGroups(a, b) {
    return a.sortOrder - b.sortOrder || compareText(a.name, b.name);
  }

  // 単位はDBに保存するようにしたので、端末に残った古い単位の記憶を消す
  try {
    localStorage.removeItem("kondate.summary.units");
  } catch {
    // 消せなくても画面は使える
  }

  // 範囲内の献立の材料を、名前(完全一致)ごとにまとめる。量にも参考量にも数が無い行は足せないので入れない。
  // 単位は、行の量と参考量のうち数のある書式。書かれた数の多い順、同じなら量に書かれた数の多い順、それでも同じなら書式の順に並べる
  // (同じ行の同じ単位は1回、毎日の行も1回と数える)
  // settingsByName は DBに保存した設定 Map<材料名, { unit, sort_order, hidden }>
  // メモの行は設定した材料だけを、追加した材料と同じく人数の倍率を掛けずに足す(recipe は null)
  function collectIngredients(plans, recipesById, days, conversions, settingsByName) {
    const groups = new Map();
    for (const plan of plans) {
      if (plan.meal === "candidate") continue;
      let recipe = null;
      let ingredients;
      if (plan.recipe_id !== null) {
        recipe = recipesById.get(plan.recipe_id);
        if (!recipe) continue;
        ingredients = planIngredients(plan, recipe);
      } else if (plan.memo !== null) {
        ingredients = plan.ingredient_changes.added.map((i) => ({ ingredient: i, added: true }));
      } else {
        continue;
      }
      const times = plan.date === null ? days : 1;
      const ratio = recipe && plan.servings !== null && recipe.servings > 0 ? plan.servings / recipe.servings : 1;
      for (const { ingredient: i, added } of ingredients) {
        if (i.quantity === null && i.reference_quantity === null) continue;
        // 追加した材料は書いたとおりの量なので、人数の倍率は掛けない(毎日の行の日数だけ掛ける)
        const factor = added ? times : ratio * times;
        let group = groups.get(i.name);
        if (!group) {
          const setting = settingsByName.get(i.name);
          group = { name: i.name, rows: [], counts: new Map(), units: [], unit: "", amounts: null, conversions: conversions.get(i.name), sortOrder: setting ? setting.sort_order : 0, hidden: setting ? setting.hidden === true : false, row: null };
          groups.set(i.name, group);
        }
        group.rows.push({ plan, recipe, factor, quantity: i.quantity, format: i.format, refQuantity: i.reference_quantity, refFormat: i.reference_format });
        if (i.quantity !== null) {
          const c = group.counts.get(i.format) || { all: 0, quantity: 0, format: i.format };
          c.all++;
          c.quantity++;
          group.counts.set(i.format, c);
        }
        if (i.reference_quantity !== null && !(i.quantity !== null && i.format === i.reference_format)) {
          const c = group.counts.get(i.reference_format) || { all: 0, quantity: 0, format: i.reference_format };
          c.all++;
          group.counts.set(i.reference_format, c);
        }
      }
    }
    const result = [...groups.values()].sort(compareGroups);
    for (const group of result) {
      group.units = [...group.counts.values()]
        .sort((a, b) => b.all - a.all || b.quantity - a.quantity || compareText(a.format, b.format))
        .map((c) => c.format);
      const setting = settingsByName.get(group.name);
      const saved = setting && typeof setting.unit === "string" ? setting.unit : undefined;
      group.unit = group.units.includes(saved) ? saved : group.units[0];
      group.amounts = computeAmounts(group);
    }
    return result;
  }

  // 表示中の単位での合計。量がその単位ならそれ、そうでなく参考量がその単位なら参考量を使う。
  // どちらでもない値は平均換算量で換算する(まず量の単位からの組、無ければ参考量の単位からの組)。どちらの組も無い値は除く。
  // 合計は丸めずに返す(行ごとに丸めると誤差が積み重なる)。
  // entries は内訳(献立の行ごと)。除いた値は元の量のまま書式ごとに持つ
  function computeAmounts(group) {
    let total = 0;
    let excluded = false;
    const entries = new Map();
    for (const row of group.rows) {
      const entry = entries.get(row.plan.id) || { plan: row.plan, recipe: row.recipe, included: 0, hasIncluded: false, excluded: new Map() };
      entries.set(row.plan.id, entry);
      if (row.quantity !== null && row.format === group.unit) {
        entry.included += row.quantity * row.factor;
        entry.hasIncluded = true;
      } else if (row.refQuantity !== null && row.refFormat === group.unit) {
        entry.included += row.refQuantity * row.factor;
        entry.hasIncluded = true;
      } else {
        const fromQuantity = row.quantity !== null ? conversionRatio(group.conversions, row.format, group.unit) : null;
        const fromRef = fromQuantity === null && row.refQuantity !== null ? conversionRatio(group.conversions, row.refFormat, group.unit) : null;
        if (fromQuantity !== null) {
          entry.included += row.quantity * fromQuantity * row.factor;
          entry.hasIncluded = true;
        } else if (fromRef !== null) {
          entry.included += row.refQuantity * fromRef * row.factor;
          entry.hasIncluded = true;
        } else {
          const [q, f] = row.quantity !== null ? [row.quantity, row.format] : [row.refQuantity, row.refFormat];
          entry.excluded.set(f, (entry.excluded.get(f) || 0) + q * row.factor);
          excluded = true;
        }
      }
    }
    for (const entry of entries.values()) total += entry.included;
    return { total, entries, excluded };
  }

  function createWarningIcon(label = "換算できない量を除いています") {
    const icon = document.createElement("i");
    icon.className = "ti ti-alert-triangle warning-icon";
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", label);
    icon.title = label;
    return icon;
  }

  // 在庫との差分(在庫 - 合計)を表示中の単位で、丸める前の値で求める。在庫に無い材料は在庫0とみなす。
  // 在庫に数が無いときと、在庫の書式を表示中の単位へ換算できないときは警告にする
  function computeDiff(group) {
    const stock = inventoryByName.get(group.name);
    if (!stock) return { kind: "value", value: -group.amounts.total };
    if (stock.quantity === null) return { kind: "warn", label: "在庫の量に数がありません" };
    let amount = stock.quantity;
    if (stock.format !== group.unit) {
      const ratio = conversionRatio(group.conversions, stock.format, group.unit);
      if (ratio === null) return { kind: "warn", label: "在庫を表示中の単位へ換算できません" };
      amount *= ratio;
    }
    return { kind: "value", value: amount - group.amounts.total };
  }

  // 集計で数量を四捨五入する小数の桁数
  const SUMMARY_DECIMALS = 2;

  // 買い物リストに出すか。差分が四捨五入して0より小さいものは、その絶対値を足りない量にする。
  // 在庫を換算できない・数が無いものは、合計の全量を足りない量にして、在庫の側の警告の文言を添える
  function shoppingItem(group) {
    const diff = computeDiff(group);
    if (diff.kind === "warn") return { amount: group.amounts.total, stockWarning: diff.label };
    if (diff.value < 0 && Math.round(-diff.value * 100) > 0) return { amount: -diff.value, stockWarning: null };
    return null;
  }

  // 買い物リストに出す材料を表の並びのまま集める。非表示の材料は除く。表とコピーで中身がずれないよう、どちらもこれを使う
  function shoppingEntries() {
    const entries = [];
    for (const group of currentGroups) {
      const item = group.hidden ? null : shoppingItem(group);
      if (item) entries.push({ group, item });
    }
    return entries;
  }

  // 買い物リストの足りない量の文字(表とコピーで共用する)
  function shoppingAmountText(group, item) {
    return formatAmount(group.unit, quantityText(item.amount, SUMMARY_DECIMALS));
  }

  // 買い物リストモードの足りない量。警告が重なるときもアイコンは1つにし、理由を「。」でつなぐ
  function renderShoppingAmount(td, group, item) {
    td.replaceChildren();
    const reasons = [];
    if (group.amounts.excluded) reasons.push("換算できない量を除いています");
    if (item.stockWarning) reasons.push(item.stockWarning);
    if (reasons.length > 0) td.appendChild(createWarningIcon(reasons.join("。")));
    td.appendChild(document.createTextNode(shoppingAmountText(group, item)));
  }

  // 絶対値を丸めて符号を付ける(負の数をそのまま丸めると端数の0.5が0の側へ寄るため)。丸めて0なら空のセルにする
  function renderDiff(td, group) {
    td.className = "diff-cell";
    td.replaceChildren();
    const diff = computeDiff(group);
    if (diff.kind === "warn") {
      td.appendChild(createWarningIcon(diff.label));
      return;
    }
    const abs = Math.abs(diff.value);
    if (Math.round(abs * 100) === 0) return;
    const badge = document.createElement("span");
    badge.className = "diff-badge " + (diff.value > 0 ? "diff-surplus" : "diff-shortage");
    badge.title = "在庫との差分";
    badge.textContent = formatAmount(group.unit, (diff.value > 0 ? "+" : "-") + quantityText(abs, SUMMARY_DECIMALS));
    td.appendChild(badge);
  }

  function renderAmount(td, group) {
    const { total, excluded } = group.amounts;
    td.replaceChildren();
    if (excluded) td.appendChild(createWarningIcon());
    td.appendChild(document.createTextNode(formatAmount(group.unit, quantityText(total, SUMMARY_DECIMALS))));
  }

  function updateWarning() {
    let warn;
    if (mode.key === "shopping") warn = (g) => !g.hidden && g.amounts.excluded && shoppingItem(g) !== null;
    else if (isAdjusting()) warn = (g) => g.amounts.excluded;
    else warn = (g) => !g.hidden && g.amounts.excluded;
    $("summary-warning").hidden = !currentGroups.some(warn);
  }

  // 非表示ボタンの見た目を、材料の非表示に合わせる
  function updateHiddenButton(button, group) {
    button.setAttribute("aria-pressed", String(group.hidden));
    button.firstChild.className = group.hidden ? "ti ti-eye-off" : "ti ti-eye";
  }

  // 非表示を切り替える。調整モードの行は作り直さず、その行の見た目だけを直す(並べ替えの途中で行が消えないようにする)
  function applyHidden(group, hidden) {
    group.hidden = hidden;
    if (!isAdjusting() || !group.row) {
      renderTable();
      return;
    }
    group.row.classList.toggle("row-hidden", hidden);
    updateHiddenButton(group.row.querySelector(".hidden-button"), group);
    updateWarning();
  }

  let loading = false;
  // plan-edit.js の部品が保存・削除を送っている間
  let saving = false;
  // 一度でも読み込めたか。開いたときの読み込み中と、読み込みに失敗したときは false で、買い物リストもコピーできない
  let summaryLoaded = false;

  const RANGE_MISSING = "「ここで在庫確認」と「ここまで買い物」を献立に置いてください";
  const RANGE_REVERSED = "「ここまで買い物」が「ここで在庫確認」より前にあります";

  // 目印を読み、両方あれば在庫確認の日付から買い物の日付までの献立を読む。
  // 返すのは { message } (範囲が決まらない)か { plans, days } (範囲内の行と毎日の日数)
  async function loadRange() {
    const markers = await api("GET", "/api/plan-markers");
    const inv = markers.inventory;
    const shop = markers.shopping;
    if (!inv || !shop) return { message: RANGE_MISSING };
    // 日付が逆なら献立を読むまでもない(from > to の要求も送らない)
    if (shop.date < inv.date) return { message: RANGE_REVERSED };
    const plans = await api("GET", "/api/plans?from=" + inv.date + "&to=" + shop.date);
    // 同じ帯の中の前後は並び順でしか決まらないので、献立APIの順(日付順→朝・昼・夜→並び順)の位置で比べる
    const invIndex = plans.findIndex((p) => p.id === inv.id);
    const shopIndex = plans.findIndex((p) => p.id === shop.id);
    // 目印を読んでから献立を読むまでに動かされたときは、置かれていないものとして扱う
    if (invIndex < 0 || shopIndex < 0) return { message: RANGE_MISSING };
    if (shopIndex < invIndex) return { message: RANGE_REVERSED };
    const inRange = plans.filter((p, i) => p.date === null ? p.meal !== "candidate" : i > invIndex && i < shopIndex);
    const days = Math.round((parseIsoDate(shop.date) - parseIsoDate(inv.date)) / 86400000) + 1;
    return { plans: inRange, days, inv, shop };
  }

  function rangeEndText(plan) {
    return formatDay(parseIsoDate(plan.date)) + " " + MEAL_LABELS[plan.meal];
  }

  function renderRange(range) {
    const line = $("summary-range");
    if (!range.inv) {
      line.hidden = true;
      return;
    }
    const from = rangeEndText(range.inv);
    const to = rangeEndText(range.shop);
    line.querySelector(".summary-range-label").textContent = "集計の範囲 " + from + "から " + to + "まで";
    line.querySelector(".summary-range-from").textContent = from;
    line.querySelector(".summary-range-to").textContent = to;
    line.hidden = false;
  }

  // refresh=true は画面を移っていない読み直し。読み込めていれば、失敗しても前の表示を残す。
  // 返り値は、読み込めたら "ok"、失敗したら "failed"、後から始めた読み込みに追い越されたら null
  // 読み込み終えたら(成功・失敗とも)、戻る・進むで来たときのスクロール位置を戻す(初めの読み込みのときだけ効く)
  async function loadSummary(refresh = false) {
    const seq = ++loadSeq;
    loading = true;
    const [recipesRes, rangeRes, settingsRes, inventoryRes] = await Promise.allSettled([
      api("GET", "/api/recipes"),
      loadRange(),
      api("GET", "/api/ingredient-settings"),
      api("GET", "/api/inventory"),
    ]);
    if (seq !== loadSeq || ctx.signal.aborted) return null;
    loading = false;
    $("summary-skeleton").hidden = true;
    const failed = [rangeRes, recipesRes, settingsRes, inventoryRes].find((res) => res.status === "rejected");
    if (failed && refresh && summaryLoaded) {
      $("summary-error").textContent = "集計を読み込めませんでした: " + failed.reason.message;
      ctx.restoreScroll();
      return "failed";
    }
    summaryLoaded = !failed;
    if (orderDrag) endOrderDrag(false);

    const table = $("summary-table");
    const body = table.querySelector("tbody");
    body.replaceChildren();
    table.hidden = true;
    $("summary-empty").hidden = true;
    $("summary-all-hidden").hidden = true;
    $("summary-shopping-empty").hidden = true;
    $("summary-range-missing").hidden = true;
    $("summary-range").hidden = true;
    currentGroups = [];
    unsetEntries = [];
    rangeMessage = null;
    updateWarning();
    if (failed) {
      $("summary-error").textContent = "集計を読み込めませんでした: " + failed.reason.message;
      ctx.restoreScroll();
      return "failed";
    }
    $("summary-error").textContent = "";

    const range = rangeRes.value;
    renderRange(range);
    inventoryByName = new Map(inventoryRes.value.map((i) => [i.name, i]));
    if (range.message) {
      rangeMessage = range.message;
      renderTable();
      ctx.restoreScroll();
      return "ok";
    }
    rangeDays = range.days;
    const settingsByName = new Map(settingsRes.value.map((s) => [s.name, s]));
    const recipesById = new Map(recipesRes.value.map((r) => [r.id, r]));
    currentGroups = collectIngredients(range.plans, recipesById, range.days, buildConversions(recipesRes.value), settingsByName);
    unsetEntries = collectUnsetPlans(range.plans, recipesById);
    renderTable();
    ctx.restoreScroll();
    return "ok";
  }

  function createBreakdownCell(label, onClick) {
    const cell = document.createElement("td");
    cell.className = "breakdown-cell";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-only breakdown-button";
    button.setAttribute("aria-haspopup", "dialog");
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.className = "ti ti-info-circle";
    icon.setAttribute("aria-hidden", "true");
    button.appendChild(icon);
    button.addEventListener("click", onClick);
    cell.appendChild(button);
    return cell;
  }

  // 表の先頭に固定する行。表示順・非表示・単位は変えられないので、調整モードでも掴む部分・非表示ボタン・単位ボタンは出さない(単位のセル・差分のセルは空けて内訳ボタンの位置をそろえる)
  function createUnsetRow() {
    const tr = document.createElement("tr");
    tr.className = "unset-row";
    const nameCell = document.createElement("td");
    const icon = document.createElement("i");
    icon.className = "ti ti-alert-triangle warning-icon";
    icon.setAttribute("aria-hidden", "true");
    nameCell.append(icon, document.createTextNode("材料を未設定の献立"));
    const amountCell = document.createElement("td");
    amountCell.textContent = unsetEntries.length + "件";
    tr.append(nameCell, amountCell);
    if (isAdjusting()) {
      const unitCell = document.createElement("td");
      unitCell.className = "unit-cell";
      tr.appendChild(unitCell);
    } else {
      const diffCell = document.createElement("td");
      diffCell.className = "diff-cell";
      tr.appendChild(diffCell);
    }
    tr.appendChild(createBreakdownCell("「材料を未設定の献立」の内訳", openUnsetBreakdown));
    return tr;
  }

  function openUnsetBreakdown() {
    openBreakdownOf({ unset: true });
  }

  // 買い物リストモードの表。非表示の材料・足りている材料・「材料を未設定の献立」の行は出さず、材料名・足りない量・内訳の3列にする
  function renderShoppingTable(table, body) {
    for (const s of currentGroups) s.row = null;
    const entries = shoppingEntries();
    const shown = entries.length;
    for (const { group: s, item } of entries) {
      const tr = document.createElement("tr");
      s.row = tr;
      const nameCell = document.createElement("td");
      nameCell.textContent = s.name;
      const amountCell = document.createElement("td");
      renderShoppingAmount(amountCell, s, item);
      tr.append(nameCell, amountCell, createBreakdownCell("「" + s.name + "」の内訳", () => openBreakdown(s)));
      body.appendChild(tr);
    }
    table.hidden = shown === 0;
    $("summary-empty").hidden = true;
    $("summary-all-hidden").hidden = true;
    $("summary-shopping-empty").hidden = shown > 0;
    updateWarning();
  }

  // 調整モードのときだけ、単位を切り替える列(セルごと)と、掴む部分・非表示ボタンを出し、非表示の行も薄くして出す。
  // 集計モードでは単位の列の代わりに在庫との差分の列を出す(表を作るたびに表示中の単位で求め直す)
  function renderTable() {
    if (orderDrag) endOrderDrag(false);
    const table = $("summary-table");
    const body = table.querySelector("tbody");
    body.replaceChildren();
    // 範囲が決まらないときは、どのモードでも表と警告文を出さず、理由の文だけを出す
    const missing = $("summary-range-missing");
    missing.hidden = rangeMessage === null;
    missing.textContent = rangeMessage ?? "";
    if (rangeMessage !== null) {
      table.hidden = true;
      $("summary-empty").hidden = true;
      $("summary-all-hidden").hidden = true;
      $("summary-shopping-empty").hidden = true;
      updateWarning();
      return;
    }
    if (mode.key === "shopping") {
      renderShoppingTable(table, body);
      return;
    }
    const adjusting = isAdjusting();
    $("summary-shopping-empty").hidden = true;
    $("summary-empty").hidden = currentGroups.length > 0;
    let shown = 0;
    for (const s of currentGroups) {
      if (!adjusting && s.hidden) {
        s.row = null;
        continue;
      }
      shown++;
      const tr = document.createElement("tr");
      if (s.hidden) tr.className = "row-hidden";
      s.row = tr;
      const nameCell = document.createElement("td");
      if (adjusting) {
        const wrap = document.createElement("div");
        wrap.className = "name-wrap";
        const grip = document.createElement("span");
        grip.className = "order-grip";
        grip.setAttribute("aria-hidden", "true");
        const gripIcon = document.createElement("i");
        gripIcon.className = "ti ti-grip-vertical";
        grip.appendChild(gripIcon);
        grip.addEventListener("pointerdown", (e) => startOrderDrag(e, s));
        const hiddenButton = document.createElement("button");
        hiddenButton.type = "button";
        hiddenButton.className = "icon-only hidden-button";
        const hiddenLabel = "「" + s.name + "」を非表示にする";
        hiddenButton.title = hiddenLabel;
        hiddenButton.setAttribute("aria-label", hiddenLabel);
        const hiddenIcon = document.createElement("i");
        hiddenIcon.setAttribute("aria-hidden", "true");
        hiddenButton.appendChild(hiddenIcon);
        updateHiddenButton(hiddenButton, s);
        hiddenButton.addEventListener("click", async () => {
          // 保存の応答を待つ間は押しても何もしない(続けて送った要求の届く順が入れ替わるのを防ぐ)
          if (s.savingHidden) return;
          $("summary-error").textContent = "";
          const prev = s.hidden;
          applyHidden(s, !prev);
          s.savingHidden = true;
          try {
            await api("PUT", "/api/ingredient-settings/hidden", { name: s.name, hidden: s.hidden });
          } catch (err) {
            if (ctx.signal.aborted) return;
            applyHidden(s, prev);
            $("summary-error").textContent = "非表示を保存できませんでした: " + err.message;
          } finally {
            s.savingHidden = false;
          }
        });
        const nameText = document.createElement("span");
        nameText.className = "name-text";
        nameText.textContent = s.name;
        wrap.append(grip, hiddenButton, nameText);
        nameCell.appendChild(wrap);
      } else {
        nameCell.textContent = s.name;
      }
      const amountCell = document.createElement("td");
      renderAmount(amountCell, s);
      tr.append(nameCell, amountCell);

      if (adjusting) {
        const unitCell = document.createElement("td");
        unitCell.className = "unit-cell";
        if (s.units.length >= 2) {
          const unitButton = document.createElement("button");
          unitButton.type = "button";
          unitButton.className = "icon-only unit-button";
          const unitLabel = "「" + s.name + "」の単位を切り替える";
          unitButton.title = unitLabel;
          unitButton.setAttribute("aria-label", unitLabel);
          const unitIcon = document.createElement("i");
          unitIcon.className = "ti ti-repeat";
          unitIcon.setAttribute("aria-hidden", "true");
          unitButton.appendChild(unitIcon);
          unitButton.addEventListener("click", async () => {
            // 保存の応答を待つ間は押しても何もしない(続けて送った要求の届く順が入れ替わるのを防ぐ)
            if (s.savingUnit) return;
            $("summary-error").textContent = "";
            const prev = s.unit;
            // 保存中に集計・買い物リストへ移っていれば、単位で差分と出す行が変わるので表を作り直す
            const applyUnit = (unit) => {
              s.unit = unit;
              s.amounts = computeAmounts(s);
              if (isAdjusting() && amountCell.isConnected) {
                renderAmount(amountCell, s);
                updateWarning();
              } else {
                renderTable();
              }
            };
            applyUnit(s.units[(s.units.indexOf(prev) + 1) % s.units.length]);
            s.savingUnit = true;
            try {
              await api("PUT", "/api/ingredient-settings/unit", { name: s.name, unit: s.unit });
            } catch (err) {
              if (ctx.signal.aborted) return;
              applyUnit(prev);
              $("summary-error").textContent = "単位を保存できませんでした: " + err.message;
            } finally {
              s.savingUnit = false;
            }
          });
          unitCell.appendChild(unitButton);
        }
        tr.appendChild(unitCell);
      } else {
        const diffCell = document.createElement("td");
        renderDiff(diffCell, s);
        tr.appendChild(diffCell);
      }

      tr.appendChild(createBreakdownCell("「" + s.name + "」の内訳", () => openBreakdown(s)));
      body.appendChild(tr);
    }
    if (unsetEntries.length > 0) body.prepend(createUnsetRow());
    table.hidden = shown === 0 && unsetEntries.length === 0;
    $("summary-all-hidden").hidden = !(currentGroups.length > 0 && shown === 0);
    updateWarning();
  }

  // 掴む部分のドラッグ(詳細の材料の行と同じ作り)。掴んだ行はtransformで指に付けて動かし、DOMの順は離したときに1回だけ入れ替える
  let orderDrag = null;
  let savingOrder = false;

  function startOrderDrag(e, group) {
    if (savingOrder || orderDrag || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    const handle = e.currentTarget;
    const table = $("summary-table");
    const groups = currentGroups.slice();
    const rects = groups.map((g) => {
      const rect = g.row.getBoundingClientRect();
      return { top: rect.top + window.scrollY, height: rect.height };
    });
    const index = groups.indexOf(group);
    handle.setPointerCapture(e.pointerId);
    orderDrag = {
      handle, table, groups, group, index, rects, target: index,
      pointerId: e.pointerId,
      shift: rects[index].height,
      startPageY: e.clientY + window.scrollY,
      clientY: e.clientY,
      frame: 0,
    };
    table.classList.add("sorting");
    group.row.classList.add("dragging");
    handle.addEventListener("pointermove", onOrderDragMove);
    handle.addEventListener("pointerup", onOrderDragUp);
    handle.addEventListener("pointercancel", onOrderDragCancel);
    handle.addEventListener("lostpointercapture", onOrderDragCancel);
    window.addEventListener("scroll", updateOrderDrag);
    orderDrag.frame = requestAnimationFrame(autoScrollOrderDrag);
  }

  function onOrderDragMove(e) {
    if (e.pointerId !== orderDrag.pointerId) return;
    orderDrag.clientY = e.clientY;
    updateOrderDrag();
  }

  function onOrderDragUp(e) {
    if (e.pointerId === orderDrag.pointerId) endOrderDrag(true);
  }

  function onOrderDragCancel(e) {
    if (e.pointerId === orderDrag.pointerId) endOrderDrag(false);
  }

  function updateOrderDrag() {
    const d = orderDrag;
    const offset = d.clientY + window.scrollY - d.startPageY;
    const center = d.rects[d.index].top + d.rects[d.index].height / 2 + offset;
    let target = 0;
    d.groups.forEach((g, j) => {
      if (j !== d.index && d.rects[j].top + d.rects[j].height / 2 < center) target++;
    });
    d.target = target;
    d.groups.forEach((g, j) => {
      if (j === d.index) {
        g.row.style.transform = "translateY(" + offset + "px)";
      } else if (j < d.index && j >= target) {
        g.row.style.transform = "translateY(" + d.shift + "px)";
      } else if (j > d.index && j <= target) {
        g.row.style.transform = "translateY(" + -d.shift + "px)";
      } else {
        g.row.style.transform = "";
      }
    });
  }

  // 表示領域の上端・下端に近づけている間、近いほど速くスクロールする
  function autoScrollOrderDrag() {
    const d = orderDrag;
    const speed = autoScrollSpeed(d.clientY);
    if (speed !== 0) window.scrollBy(0, speed); // scrollイベントがupdateOrderDragを呼ぶ
    d.frame = requestAnimationFrame(autoScrollOrderDrag);
  }

  // 動きのアニメーションを止めてからtransformを外す(順が逆だと、外す瞬間に行が元の位置へ戻って見える)
  function endOrderDrag(commit) {
    const d = orderDrag;
    cancelAnimationFrame(d.frame);
    window.removeEventListener("scroll", updateOrderDrag);
    d.handle.removeEventListener("pointermove", onOrderDragMove);
    d.handle.removeEventListener("pointerup", onOrderDragUp);
    d.handle.removeEventListener("pointercancel", onOrderDragCancel);
    d.handle.removeEventListener("lostpointercapture", onOrderDragCancel);
    if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);
    d.table.classList.remove("sorting");
    for (const g of d.groups) if (g.row) g.row.style.transform = "";
    d.group.row.classList.remove("dragging");
    orderDrag = null;
    if (commit && d.target !== d.index) commitOrder(d.group, d.index, d.target);
  }

  // 動かした行を新しい位置に入れ、並びが崩れない最小限の行だけ値を直して1回で保存する。
  // 上へ動かしたら、動かした行を直後の行より1小さくし、その前の行を、直後の行より小さくなるまで順に「直後の行の値-1」にする。下へ動かしたときは対称
  async function commitOrder(group, from, to) {
    const groups = currentGroups;
    const before = new Map(groups.map((g) => [g, g.sortOrder]));
    groups.splice(from, 1);
    groups.splice(to, 0, group);
    if (to < from) {
      group.sortOrder = groups[to + 1].sortOrder - 1;
      for (let j = to - 1; j >= 0 && groups[j].sortOrder >= groups[j + 1].sortOrder; j--) {
        groups[j].sortOrder = groups[j + 1].sortOrder - 1;
      }
    } else {
      group.sortOrder = groups[to - 1].sortOrder + 1;
      for (let j = to + 1; j < groups.length && groups[j].sortOrder <= groups[j - 1].sortOrder; j++) {
        groups[j].sortOrder = groups[j - 1].sortOrder + 1;
      }
    }
    const body = $("summary-table").querySelector("tbody");
    body.append(...groups.filter((g) => g.row).map((g) => g.row));
    const changed = groups.filter((g) => g.sortOrder !== before.get(g)).map((g) => ({ name: g.name, sort_order: g.sortOrder }));
    if (changed.length === 0) return;
    $("summary-error").textContent = "";
    savingOrder = true;
    try {
      await api("PUT", "/api/ingredient-settings/sort-order", changed);
    } catch (err) {
      if (ctx.signal.aborted) return;
      for (const [g, order] of before) g.sortOrder = order;
      if (currentGroups === groups) {
        groups.sort(compareGroups);
        body.append(...groups.filter((g) => g.row).map((g) => g.row));
      }
      $("summary-error").textContent = "並び順を保存できませんでした: " + err.message;
    } finally {
      savingOrder = false;
    }
  }

  // recipe が null の entry はメモの行。メモには詳細の画面が無いので、リンクにせずメモのアイコンと文を出す
  function createBreakdownItem(entry, amountText, warn) {
    const { plan, recipe } = entry;
    const li = document.createElement("li");
    let link;
    if (recipe) {
      link = document.createElement("a");
      link.className = "breakdown-link";
      link.href = "/recipe?plan_id=" + plan.id;
      link.target = "_blank";
      link.title = recipe.name;
    } else {
      link = document.createElement("div");
      link.className = "breakdown-link breakdown-memo";
      link.title = plan.memo;
    }
    if (!recipe) {
      const placeholder = document.createElement("span");
      placeholder.className = "breakdown-thumb breakdown-thumb-placeholder";
      const icon = document.createElement("i");
      icon.className = "ti ti-note";
      icon.setAttribute("aria-hidden", "true");
      placeholder.appendChild(icon);
      link.appendChild(placeholder);
    } else if (recipe.image_url) {
      const img = document.createElement("img");
      img.className = "breakdown-thumb";
      img.src = recipe.image_url;
      img.alt = "";
      img.loading = "lazy";
      link.appendChild(img);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "breakdown-thumb breakdown-thumb-placeholder";
      const icon = document.createElement("i");
      icon.className = "ti ti-bowl-spoon";
      icon.setAttribute("aria-hidden", "true");
      placeholder.appendChild(icon);
      link.appendChild(placeholder);
    }
    const text = document.createElement("span");
    text.className = "breakdown-text";
    const name = document.createElement("span");
    name.className = "breakdown-name";
    name.textContent = recipe ? recipe.name : plan.memo;
    const when = document.createElement("span");
    when.className = "breakdown-when";
    when.textContent = plan.date === null ? "毎日 ×" + rangeDays + "日" : formatDay(parseIsoDate(plan.date)) + " " + MEAL_LABELS[plan.meal];
    text.append(name, when);
    const amount = document.createElement("span");
    amount.className = "breakdown-amount";
    if (warn) amount.appendChild(createWarningIcon());
    amount.appendChild(document.createTextNode(amountText));
    link.append(text, amount);
    li.append(link, createEditButton(plan, recipe));
    return li;
  }

  // 内訳の行の右端(行のリンクの外)の編集ボタン。献立の行の編集ポップアップを内訳ダイアログの上に開く
  function createEditButton(plan, recipe) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-only breakdown-edit";
    button.dataset.planId = String(plan.id);
    button.setAttribute("aria-haspopup", "dialog");
    const label = "「" + (recipe ? recipe.name : plan.memo) + "」を編集";
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.className = "ti ti-pencil";
    icon.setAttribute("aria-hidden", "true");
    button.appendChild(icon);
    button.addEventListener("click", () => planEdit.open(plan, recipe, button));
    return button;
  }

  function openBreakdown(group) {
    openBreakdownOf({ name: group.name });
  }

  // 開いている内訳。材料の内訳は { name }(読み直すと集計行の中身が作り直されるので名前で引く)、「材料を未設定の献立」は { unset: true }。
  // 開くたびに新しく作り、読み直しの間に開き直されたかを見分ける
  let breakdownTarget = null;

  function openBreakdownOf(target) {
    breakdownTarget = target;
    fillBreakdown(breakdownTarget);
    breakdownDialog.showModal();
  }

  // 内訳の見出しと行を今の集計から作る。対象が集計から無くなっていたら何もせず false を返す(非表示の材料は無くなったとみなさない)。
  // 材料の内訳の量は、合計に入れた分、除いた分(書式ごと)の順に「、」でつなぐ
  function fillBreakdown(target) {
    if (target.unset) {
      if (unsetEntries.length === 0) return false;
      $("breakdown-dialog-title").textContent = "「材料を未設定の献立」の内訳";
      $("breakdown-list").replaceChildren(...unsetEntries.map((e) => createBreakdownItem(e, "", false)));
      return true;
    }
    const group = currentGroups.find((g) => g.name === target.name);
    if (!group) return false;
    $("breakdown-dialog-title").textContent = "「" + group.name + "」の内訳";
    const items = [];
    for (const entry of group.amounts.entries.values()) {
      const parts = [];
      if (entry.hasIncluded) parts.push(formatAmount(group.unit, quantityText(entry.included, SUMMARY_DECIMALS)));
      for (const [format, quantity] of entry.excluded) parts.push(formatAmount(format, quantityText(quantity, SUMMARY_DECIMALS)));
      items.push(createBreakdownItem(entry, parts.join("、"), entry.excluded.size > 0));
    }
    $("breakdown-list").replaceChildren(...items);
    return true;
  }

  // 内訳から保存・削除した後。前の表示を残して集計を読み直し、同じ内訳を開き直してフォーカスを同じ献立の行の編集ボタン
  // (無ければ閉じるボタン)へ移す。読み直しに失敗した・範囲が決まらなくなった・対象が集計から無くなったときは内訳を閉じる。
  // 読み直しの間に内訳を閉じた・別の内訳を開いたときは何もしない
  async function reloadAfterEdit(planId) {
    const target = breakdownTarget;
    const result = await loadSummary(true);
    if (result === null || !breakdownDialog.open || breakdownTarget !== target) return;
    if (result === "failed" || rangeMessage !== null || !fillBreakdown(target)) {
      breakdownDialog.close();
      return;
    }
    const button = $("breakdown-list").querySelector('.breakdown-edit[data-plan-id="' + planId + '"]');
    (button ?? $("breakdown-dialog-close")).focus();
  }

  setupPageNav($("page-nav"));
  setupMainMenu($("menu-button"), $("main-menu"), "left", ctx.signal);
  const breakdownDialog = $("breakdown-dialog");
  $("breakdown-dialog-close").addEventListener("click", () => breakdownDialog.close());
  // 上に編集ポップアップや人数・材料・メモのダイアログを開いている間は、外側のタップで内訳を閉じない(上のものだけを閉じる)
  onOutsideTap(breakdownDialog, () => {
    if (Array.from(document.querySelectorAll("dialog[open]:not(.menu)")).every((d) => d === breakdownDialog)) breakdownDialog.close();
  });
  const planEdit = setupPlanEdit({
    root: ctx.root,
    signal: ctx.signal,
    canOperate: () => !(loading || saving || orderDrag),
    setBusy: (busy) => {
      saving = busy;
    },
    onSaved: (plan) => reloadAfterEdit(plan.id),
    onDeleted: (id) => reloadAfterEdit(id),
    onDeleteFailed: (plan, err) => {
      $("summary-error").textContent = "外せませんでした: " + err.message;
    },
  });
  const modeToggle = $("mode-toggle");
  function setMode(m) {
    mode = m;
    const label = "表示モード: " + m.label;
    modeToggle.setAttribute("aria-label", label);
    modeToggle.title = label;
    $("mode-icon").className = "ti " + m.icon;
    renderTable();
  }
  modeToggle.addEventListener("click", () => {
    if (!orderDrag) setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]);
  });

  // HTTPのLAN内では navigator.clipboard が使えないため、隠した textarea を選択して execCommand で写す。
  // display:none の欄は選択できないので、左上に固定した見えない1px四方で作る(選択でページがスクロールしないようにする)。readonly で画面キーボードを出さない
  function copyText(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    area.setAttribute("aria-hidden", "true");
    area.tabIndex = -1;
    area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
    const active = document.activeElement;
    document.body.appendChild(area);
    try {
      area.select();
      area.setSelectionRange(0, text.length);
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
      if (active && typeof active.focus === "function") active.focus({ preventScroll: true });
    }
  }

  $("copy-shopping").addEventListener("click", () => {
    if (orderDrag) return;
    if (!summaryLoaded) {
      showToast($("toast"), "集計を読み込んでいません");
      return;
    }
    if (rangeMessage !== null) {
      showToast($("toast"), "集計の範囲が決まっていません");
      return;
    }
    const entries = shoppingEntries();
    if (entries.length === 0) {
      showToast($("toast"), "買い足す材料はありません");
      return;
    }
    $("summary-error").textContent = "";
    const text = entries.map(({ group, item }) => group.name + " " + shoppingAmountText(group, item)).join("\n");
    if (copyText(text)) showToast($("toast"), "買い物リストをコピーしました");
    else $("summary-error").textContent = "買い物リストをコピーできませんでした";
  });
  loadSummary();
  // 画面を離れるとき、並べ替えのドラッグ中なら保存せずに終える(自動スクロールと window のリスナーを残さない)
  ctx.onCleanup(() => {
    if (orderDrag) endOrderDrag(false);
  });
  // 殻の文書ごと戻るでキャッシュから復元されたとき(旧HTMLの画面から戻ったときなど)、献立・詳細で変えた中身(目印の位置を含む)を反映する。失敗しても読み込めていれば前の表示を残す
  ctx.listen(window, "pageshow", (e) => {
    if (e.persisted) {
      setMode(MODES[0]);
      loadSummary(true);
    }
  });
  // タブやアプリから戻ったとき、献立・詳細での変更を反映する。表示モードはそのまま
  ctx.listen(document, "visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (loading || saving || orderDrag || savingOrder || currentGroups.some((g) => g.savingUnit || g.savingHidden) || centerDialogOpen()) return;
    loadSummary(true);
  });
}
