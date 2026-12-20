// 献立の画面(/plans)。期間選択UIと、候補・毎日・各日付のエリア。候補のパネルをドラッグして毎日・各日付へ置き、
// 置いたパネルをドラッグして並べ替え・移動し、候補の区画へ戻す。パネルの編集ボタンのポップアップの「削除する」で候補・毎日・各日付から外す。各日付のエリアは朝・昼・夜の帯に分かれる。毎日と各日付は見出しのボタンで畳める(畳んだ区画は置き先にならない)。期間の下の行の左端のボタンで、毎日と各日付をまとめて畳む・開く。
// 期間の右の切り替えでオフにした時間帯の帯は、各日付で出さず、置き先にもしない
// 端末の今日の日付の見出しは強調する
// 期間選択UIは common.js の部品
// 期間の下の行の切り替えボタンで、閲覧(既定。候補・掴む部分・編集ボタンを出さない)と個別編集(それらを出す)と一括交換(閲覧と同じ見せ方で、候補と毎日を出さず、朝・昼・夜の帯の中身をまるごと別の帯と入れ替える)を行き来する
// 候補の見出しのボタンでメモを候補の先頭に足せる。メモのパネルもレシピのパネルと同じく動かせ、外せ、件数に数える。メモの文と材料、レシピの人数・材料は、編集ボタンのポップアップから書き換えられる
// 編集ボタンのポップアップと、人数・材料・メモのダイアログは plan-edit.js の部品(集計と共用)。パネルから献立の1件を渡して開き、返された1件でパネルを書き換える
// 候補の枠の先頭には「ここで在庫確認」「ここまで買い物」の目印を1枚ずつ常に出す(DBには持たない)。掴んで各日付の帯へ置くと保存し、
// 同じ種類の前の目印は日付によらず外れる。置いた目印は帯の間を動かせ、候補へ戻すと外れる。目印は日付の見出しの件数に数えない
// 戻る・進むで来たときは、離れたときの表示モードと開閉(期間が同じときだけ)を ctx.state から戻し、読み込み後にスクロール位置を戻す

import { setupPlanEdit, occurrencesOf } from "/plan-edit.js";

export const title = "献立";

export const css = String.raw`
.period { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1rem; }
.period-options { display: flex; justify-content: space-between; align-items: center; }
#meal-toggle button[aria-pressed="true"] { background: #e7f0fa; color: #1a5fb4; }
/* 時間帯がオフの帯は出さない。親の属性に空白区切りで持つので、期間を変えて帯を作り直しても残る */
#day-areas[data-hidden-meals~="breakfast"] .plan-meal-row[data-meal="breakfast"],
#day-areas[data-hidden-meals~="lunch"] .plan-meal-row[data-meal="lunch"],
#day-areas[data-hidden-meals~="dinner"] .plan-meal-row[data-meal="dinner"] { display: none; }
#day-areas[data-hidden-meals~="breakfast"][data-hidden-meals~="lunch"][data-hidden-meals~="dinner"] .plan-day { display: none; }
/* オフの時間帯の件数。0件は薄く、1件以上は隠れた帯にパネルがあるので赤で出す */
#day-areas[data-hidden-meals~="breakfast"] .plan-day-count[data-meal="breakfast"].plan-day-count-zero,
#day-areas[data-hidden-meals~="lunch"] .plan-day-count[data-meal="lunch"].plan-day-count-zero,
#day-areas[data-hidden-meals~="dinner"] .plan-day-count[data-meal="dinner"].plan-day-count-zero { opacity: 0.35; }
#day-areas[data-hidden-meals~="breakfast"] .plan-day-count[data-meal="breakfast"]:not(.plan-day-count-zero),
#day-areas[data-hidden-meals~="lunch"] .plan-day-count[data-meal="lunch"]:not(.plan-day-count-zero),
#day-areas[data-hidden-meals~="dinner"] .plan-day-count[data-meal="dinner"]:not(.plan-day-count-zero) { color: #c00; }
.plan-area h2 { margin: 1.5rem 0 0.5rem; font-size: 1.1rem; }
.plan-area-heading { display: flex; align-items: center; }
#memo-add { margin-left: auto; }
.plan-area-toggle { width: 100%; justify-content: flex-start; gap: 0.5rem; padding: 0 0.5rem; font: inherit; color: inherit; background: transparent; border: none; }
#day-areas .plan-area-toggle[aria-current="date"] { background: #eef8df; }
.plan-day-counts { margin-left: auto; display: flex; gap: 0.75rem; font-weight: normal; }
.plan-day-count { display: inline-flex; align-items: center; gap: 0.2rem; }
.plan-list { list-style: none; margin: 0; padding: 0.5rem; display: flex; flex-direction: column; gap: 0.5rem; min-height: 3rem; border: 1px solid #ccc; border-radius: 8px; }
.plan-panel { display: flex; align-items: center; background: #fff; border: 1px solid #999; border-radius: 8px; }
.plan-grip { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; flex: none; color: #999; }
.plan-panel-link, .plan-panel-body { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.5rem; min-height: 44px; padding: 0 0.5rem 0 0; color: inherit; text-decoration: none; border-radius: 0; }
.plan-edit { flex: none; border: none; border-radius: 0 8px 8px 0; background: transparent; }
.plan-panel-link:active { background: #f0f0f0; }
@media (hover: hover) {
  .plan-panel-link:hover { background: #f0f0f0; }
}
/* 表示モード(画面の要素 .page の data-mode)。閲覧と一括交換では候補の区画・掴む部分・編集ボタンを出さない。
   一括交換はパネルの中身を閲覧と同じ見せ方にし、帯の中のパネルを1枚につないで左端に帯ごとの掴む部分を出し、毎日の区画を隠す。
   閲覧は縮小画像やリンクの背景がパネルの角丸の角にかかるので切る(編集は入る位置の横線がパネルの外に出るので切らない) */
.page:is([data-mode="view"], [data-mode="bulk"]) :is(#candidates-area, .plan-grip, .plan-edit) { display: none; }
.page:is([data-mode="view"], [data-mode="bulk"]) .plan-panel { overflow: hidden; }
.page[data-mode="bulk"] #daily-area { display: none; }
/* 人数の表示はリンクの中にあるので、リンクの高さいっぱいに伸ばし、あるパネルだけリンクの右の余白を外して、右端(個別編集では編集ボタンの手前)まで塗る */
.plan-panel-link > span.plan-servings, :is(.plan-panel-link, .plan-panel-body) > span.plan-ingredients-mark { align-self: stretch; }
.plan-panel-link:has(> span.plan-servings, > span.plan-ingredients-mark:not([hidden])),
.plan-panel-body:has(> span.plan-ingredients-mark:not([hidden])) { padding-right: 0; }
.plan-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.period-options-left { display: flex; gap: 0.5rem; }
#mode-toggle { padding: 0 0.6rem; gap: 0.1rem; }
.plan-thumb { width: 44px; height: 44px; flex: none; object-fit: cover; }
.plan-thumb-placeholder { display: flex; align-items: center; justify-content: center; background: #eee; color: #999; }
.plan-servings { flex: none; display: inline-flex; align-items: center; gap: 0.2rem; padding: 0 0.5rem; font: inherit; border: none; border-radius: 0; background: transparent; }
.plan-panel .plan-servings.changed, .plan-panel .plan-ingredients-mark { color: #1e6b2e; background: #e3f4e3; }
.plan-ingredients-mark { flex: none; display: inline-flex; align-items: center; padding: 0 0.5rem; }
.plan-ingredients-mark:not([hidden]) + .plan-servings { margin-left: -0.5rem; }
.plan-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plan-grip { touch-action: none; cursor: grab; }
.plan-panel.plan-dragging { opacity: 0.4; }
.plan-panel, .plan-list { position: relative; }
.plan-ghost { position: fixed; margin: 0; z-index: 10; pointer-events: none; list-style: none; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25); }
.plan-day { border: 1px solid #ccc; border-radius: 8px; overflow: hidden; }
.plan-meal { border: none; border-radius: 0; }
.plan-meal-row { display: flex; }
.plan-meal-row > .plan-meal { flex: 1; min-width: 0; }
.plan-meal-row[data-meal="breakfast"] { background: #e7f1f8; }
.plan-meal-row[data-meal="lunch"] { background: #fff1db; }
.plan-meal-row[data-meal="dinner"] { background: #efe6ee; }
/* 一括交換の帯を掴む部分。DOMでは ul の後ろに置き、orderで左端に出す(空の帯では :empty + で隠す)。
   帯の余白の中で、つないだパネルの左端に付けて1枚の枠に見せる(外枠の色はパネルと同じ。パネルとの間に線は入れない) */
.plan-bulk-grip { display: none; order: -1; width: 44px; flex: none; align-items: center; justify-content: center; color: #999; touch-action: none; cursor: grab; margin: 0.5rem 0 0.5rem 0.5rem; background: #fff; border: 1px solid #999; border-right: none; border-radius: 8px 0 0 8px; }
.plan-meal-row[data-meal="breakfast"] .plan-bulk-grip { border-color: #5995c0; }
.plan-meal-row[data-meal="lunch"] .plan-bulk-grip { border-color: #d99426; }
.plan-meal-row[data-meal="dinner"] .plan-bulk-grip { border-color: #af6aa7; }
.page[data-mode="bulk"] .plan-bulk-grip { display: flex; }
.page[data-mode="bulk"] .plan-meal:empty + .plan-bulk-grip { display: none; }
/* 一括交換では帯の中のパネルを薄いグレーの区切り線で1枚につなぐ(空の帯は個別編集と同じ見た目のまま。パネルのある帯は最低の高さを外し、掴む部分とパネルの高さをそろえる) */
.page[data-mode="bulk"] .plan-meal:not(:empty) { padding-left: 0; gap: 0; min-height: 0; }
.page[data-mode="bulk"] .plan-meal > .plan-panel { border-radius: 0; border-left: none; }
.page[data-mode="bulk"] .plan-meal > .plan-panel + .plan-panel { border-top: none; }
.page[data-mode="bulk"] .plan-meal > .plan-panel:not(:last-child) { border-bottom-color: #ddd; }
.page[data-mode="bulk"] .plan-meal > .plan-panel:first-child { border-top-right-radius: 8px; }
.page[data-mode="bulk"] .plan-meal > .plan-panel:last-child { border-bottom-right-radius: 8px; }
.plan-meal-row.drop-target { box-shadow: inset 0 0 0 2px #3b82f6; }
.plan-meal-row.plan-dragging > * { opacity: 0.4; }
/* 一括交換の写しは、掴む部分とつないだパネルの範囲だけにする(地の色・余白を外し、影と角丸はその範囲に付く) */
.plan-ghost.plan-meal-row[data-meal] { background: transparent; border-radius: 8px; overflow: hidden; }
.plan-ghost .plan-meal { padding: 0; }
.plan-ghost .plan-bulk-grip { margin: 0; }
.plan-meal[data-meal="breakfast"] > .plan-panel { border-color: #5995c0; }
.plan-meal[data-meal="lunch"] > .plan-panel { border-color: #d99426; }
.plan-meal[data-meal="dinner"] > .plan-panel { border-color: #af6aa7; }
/* 空の帯・空の毎日・空の候補の背景のアイコン。文字コードは同梱の tabler-icons.min.css の ti-haze / ti-sun-high / ti-moon / ti-calendar-plus の値を写したもの */
.plan-meal:empty::before, #daily-list:empty::before { margin: auto; font-family: "tabler-icons"; font-size: 2rem; line-height: 1; color: rgba(0, 0, 0, 0.15); pointer-events: none; }
.plan-meal[data-meal="breakfast"]:empty::before { content: "\efaa"; content: "\efaa" / ""; }
.plan-meal[data-meal="lunch"]:empty::before { content: "\f236"; content: "\f236" / ""; }
.plan-meal[data-meal="dinner"]:empty::before { content: "\eaf8"; content: "\eaf8" / ""; }
#daily-list:empty::before { content: "\efaa\2002\f236\2002\eaf8"; content: "\efaa\2002\f236\2002\eaf8" / ""; white-space: nowrap; }
/* 候補の枠は目印が常にあるので、目印のほかに何も無いとき(候補の行が0件)に、目印の下の残りの場所にアイコンを出す */
#candidates:not(:has(> :not(.plan-marker-source)))::before { order: 1; content: "\ebba"; content: "\ebba" / ""; margin: auto; font-family: "tabler-icons"; font-size: 2rem; line-height: 1; color: rgba(0, 0, 0, 0.15); pointer-events: none; }
/* 在庫確認・買い物の目印。種類ごとの濃い背景に白系の文字とアイコンで、外枠は時間帯によらず背景と同じ色(ドラッグ中の写しも同じ) */
.plan-marker[data-marker="inventory"] { --marker-color: #0f6e68; }
.plan-marker[data-marker="shopping"] { --marker-color: #b4530f; }
.plan-panel.plan-marker { background: var(--marker-color); color: #fff; }
.plan-list > .plan-panel.plan-marker, .plan-ghost.plan-marker,
.page[data-mode="bulk"] .plan-meal > .plan-panel.plan-marker:not(:last-child) { border-color: var(--marker-color); }
.plan-marker .plan-grip { color: rgba(255, 255, 255, 0.75); }
.plan-marker .plan-thumb-placeholder { background: transparent; color: #fff; }
.plan-marker .plan-panel-body { padding-right: 0.5rem; }
.plan-list:not(.plan-meal).drop-target { background: #e8f1ff; border-color: #3b82f6; }
.plan-meal.drop-target { box-shadow: inset 0 0 0 2px #3b82f6; }
.plan-panel.drop-before::before, .plan-list.drop-end::after { content: ""; position: absolute; left: 0; right: 0; height: 3px; border-radius: 2px; background: #3b82f6; }
.plan-panel.drop-before::before { top: -6px; }
.plan-list.drop-end::after { bottom: -6px; }
.plan-meal.drop-end::after { bottom: 2px; }
.plan-meal.drop-end:empty::after { top: 2px; bottom: auto; }
/* 読み込み中のスケルトン。パネル1枚(掴む部分の高さ+上下の枠線)の高さ */
.plan-skeleton { height: 46px; }
/* 一括交換に切り替えても、スケルトンだけの帯は空の帯と同じ見た目にし、掴む部分を出さない */
.page[data-mode="bulk"] .plan-meal:has(> .plan-skeleton) { padding-left: 0.5rem; min-height: 3rem; }
.page[data-mode="bulk"] .plan-meal:has(> .plan-skeleton) + .plan-bulk-grip { display: none; }
#page-title { margin: 1rem 0 0; }
`;

export const html = `
<header>
  <button type="button" id="menu-button" class="icon-only" aria-label="メニュー" title="メニュー"><i class="ti ti-menu-2" aria-hidden="true"></i></button>
  <nav id="page-nav" class="button-group page-nav" aria-label="画面の切り替え">
    <a class="button icon-only" href="/quick-summary" aria-label="クイックサマリ" title="クイックサマリ"><i class="ti ti-bolt" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/plans" aria-current="page" aria-label="献立" title="献立"><i class="ti ti-calendar-week" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/recipes" aria-label="レシピ" title="レシピ"><i class="ti ti-book-2" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/inventory" aria-label="在庫" title="在庫"><i class="ti ti-fridge" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/summary" aria-label="集計" title="集計"><i class="ti ti-receipt" aria-hidden="true"></i></a>
  </nav>
</header>

<dialog id="main-menu" class="menu" aria-label="メニュー"><ul><li><a class="button" id="import-link" href="/import">レシピを取り込む</a></li><li><a class="button" id="stats-link" href="/stats">統計を表示する</a></li></ul></dialog>

<main>
  <h1 id="page-title" class="page-title"><i class="ti ti-calendar-week page-title-icon" aria-hidden="true"></i>献立</h1>
  <div class="period">
    <div id="period-range" class="period-range" role="group" aria-label="期間">
      <button type="button" class="period-prev icon-only" aria-label="前の期間" title="前の期間"><i class="ti ti-arrow-left" aria-hidden="true"></i></button>
      <span class="period-text">
        <span class="period-start-wrap">
          <button type="button" class="period-start" title="開始日を選ぶ"></button>
          <input type="date" class="period-start-input" title="開始日を選ぶ" tabindex="-1" aria-hidden="true">
        </span>
        <span>から</span>
        <button type="button" class="period-days" title="日数を変える"></button>
        <input type="number" class="period-days-input" min="1" max="31" step="1" inputmode="numeric" enterkeyhint="done" aria-label="日数" hidden>
        <span>日間</span>
      </span>
      <button type="button" class="period-next icon-only" aria-label="次の期間" title="次の期間"><i class="ti ti-arrow-right" aria-hidden="true"></i></button>
    </div>
    <div class="period-options">
      <div class="period-options-left">
        <button type="button" id="collapse-all" class="icon-only" aria-label="すべて折り畳み" title="すべて折り畳み"><i class="ti ti-chevrons-up" aria-hidden="true"></i></button>
        <button type="button" id="mode-toggle" aria-label="表示モード: 閲覧" title="表示モード: 閲覧"><i id="mode-icon" class="ti ti-eye" aria-hidden="true"></i><i class="ti ti-repeat" aria-hidden="true"></i></button>
      </div>
      <div id="meal-toggle" class="button-group" role="group" aria-label="表示する時間帯">
        <button type="button" class="icon-only" data-meal="breakfast" aria-pressed="true" aria-label="朝" title="朝"><i class="ti ti-haze" aria-hidden="true"></i></button>
        <button type="button" class="icon-only" data-meal="lunch" aria-pressed="true" aria-label="昼" title="昼"><i class="ti ti-sun-high" aria-hidden="true"></i></button>
        <button type="button" class="icon-only" data-meal="dinner" aria-pressed="true" aria-label="夜" title="夜"><i class="ti ti-moon" aria-hidden="true"></i></button>
      </div>
    </div>
  </div>

  <p class="error" id="plans-error"></p>
  <p id="plans-loading" class="skeleton-label" role="status">読み込み中</p>

  <section class="plan-area" id="candidates-area" aria-labelledby="candidates-title">
    <h2 class="plan-area-heading"><span id="candidates-title">候補</span><button type="button" id="memo-add" class="icon-only" aria-label="メモを追加" title="メモを追加"><i class="ti ti-note" aria-hidden="true"></i></button></h2>
    <p class="error" id="candidates-error"></p>
    <ul class="plan-list" id="candidates" data-date="" data-meal="candidate"><li class="skeleton plan-skeleton" aria-hidden="true"></li></ul>
  </section>

  <section class="plan-area plan-target" id="daily-area" aria-labelledby="daily-title">
    <h2><button type="button" id="daily-toggle" class="plan-area-toggle" aria-expanded="true" aria-controls="daily-list"><i class="ti ti-chevron-down" aria-hidden="true"></i><span id="daily-title">毎日</span></button></h2>
    <p class="error"></p>
    <ul class="plan-list" id="daily-list" data-date=""><li class="skeleton plan-skeleton" aria-hidden="true"></li></ul>
  </section>

  <div id="day-areas"></div>
</main>
`;

export function mount(ctx) {
  const MEALS_KEY = "kondate.plans.meals";
  const MEALS = [["breakfast", "朝"], ["lunch", "昼"], ["dinner", "夜"]];
  const MEAL_ICONS = { breakfast: "ti-haze", lunch: "ti-sun-high", dinner: "ti-moon" };
  // 目印の種類ごとのアイコンと名前。候補に出す順(在庫確認・買い物)に並べる
  const MARKERS = [
    ["inventory", "ti-fridge", "ここで在庫確認"],
    ["shopping", "ti-shopping-cart", "ここまで買い物"],
  ];

  let shownMeals = new Set(MEALS.map(([meal]) => meal));

  let recipesById = new Map();
  let loadSeq = 0;
  let loading = false;
  let saving = false;
  let planDrag = null;

  // 保存値はオンの時間帯の配列。読めないとき・知らない時間帯や重なりがあるときは3つともオンのまま
  function loadShownMeals() {
    try {
      const saved = JSON.parse(localStorage.getItem(MEALS_KEY));
      const keys = MEALS.map(([meal]) => meal);
      if (Array.isArray(saved) && saved.every((m) => keys.includes(m)) && new Set(saved).size === saved.length) {
        shownMeals = new Set(saved);
      }
    } catch {
      // 読めないときは3つともオンのまま
    }
  }

  function saveShownMeals() {
    try {
      localStorage.setItem(MEALS_KEY, JSON.stringify(MEALS.map(([meal]) => meal).filter((meal) => shownMeals.has(meal))));
    } catch {
      // 保存できなくても画面は使える
    }
  }

  // 帯の出し分けはCSSが #day-areas の data-hidden-meals で行う(期間を変えて帯を作り直しても残る)
  function applyShownMeals() {
    $("day-areas").dataset.hiddenMeals = MEALS.map(([meal]) => meal).filter((meal) => !shownMeals.has(meal)).join(" ");
    for (const button of document.querySelectorAll("#meal-toggle button")) {
      button.setAttribute("aria-pressed", String(shownMeals.has(button.dataset.meal)));
    }
  }

  // ドラッグ中は、掴んだときに測った置き先の位置がずれるので切り替えない
  function setupMealToggle() {
    for (const button of document.querySelectorAll("#meal-toggle button")) {
      button.addEventListener("click", () => {
        if (planDrag) return;
        const meal = button.dataset.meal;
        if (shownMeals.has(meal)) shownMeals.delete(meal);
        else shownMeals.add(meal);
        saveShownMeals();
        applyShownMeals();
      });
    }
  }

  // 表示モード。切り替えボタンを押すたびに配列の次へ移り、最後の次は先頭に戻る。新しく開くたびに先頭(閲覧)から始め、端末には覚えない
  // (戻る・進むで来たときだけ、離れたときのモードを ctx.state から戻す)。
  // 見た目の出し分けはCSSが画面の要素(ctx.root)の data-mode で行う(切り替えでパネルを作り直さない)
  const MODES = [
    { key: "view", label: "閲覧", icon: "ti-eye" },
    { key: "edit", label: "個別編集", icon: "ti-pencil" },
    { key: "bulk", label: "一括交換", icon: "ti-edit-bulk" },
  ];
  let mode = MODES[0];

  function applyMode() {
    ctx.root.dataset.mode = mode.key;
    const button = $("mode-toggle");
    button.setAttribute("aria-label", "表示モード: " + mode.label);
    button.title = "表示モード: " + mode.label;
    $("mode-icon").className = "ti " + mode.icon;
    updateCollapseAll();
  }

  // ドラッグ中は、掴む部分や候補の区画が消えて掴んだときに測った置き先の位置がずれるので切り替えない
  function setupModeToggle() {
    $("mode-toggle").addEventListener("click", () => {
      if (planDrag) return;
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      applyMode();
    });
  }

  // 開いたときだけ各日付の帯に入れるスケルトンのパネル。献立の読み込みで帯を空にするときに消える
  function createSkeletonPanel() {
    const li = document.createElement("li");
    li.className = "skeleton plan-skeleton";
    li.setAttribute("aria-hidden", "true");
    return li;
  }

  // withSkeleton は開いたときだけ。期間を変えたとき・復元のときに作り直す区画には入れない
  function renderDayAreas(withSkeleton = false) {
    const { start: periodStart, days: periodDays } = periodPicker.period();
    const areas = [];
    for (let i = 0; i < periodDays; i++) {
      const section = document.createElement("section");
      section.className = "plan-area plan-target";
      section.setAttribute("aria-labelledby", "day-title-" + i);
      const h2 = document.createElement("h2");
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "plan-area-toggle";
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-controls", "day-body-" + i);
      toggle.dataset.date = toIsoDate(addDays(periodStart, i));
      const chevron = document.createElement("i");
      chevron.className = "ti ti-chevron-down";
      chevron.setAttribute("aria-hidden", "true");
      const date = document.createElement("span");
      date.className = "plan-day-date";
      date.id = "day-title-" + i;
      date.textContent = formatDay(addDays(periodStart, i));
      const counts = document.createElement("span");
      counts.className = "plan-day-counts";
      for (const [meal] of MEALS) {
        const count = document.createElement("span");
        count.className = "plan-day-count";
        count.dataset.meal = meal;
        const icon = document.createElement("i");
        icon.className = "ti " + MEAL_ICONS[meal];
        icon.setAttribute("aria-hidden", "true");
        count.append(icon, document.createElement("span"));
        counts.appendChild(count);
      }
      toggle.append(chevron, date, counts);
      toggle.addEventListener("click", () => toggleArea(toggle));
      h2.appendChild(toggle);
      const error = document.createElement("p");
      error.className = "error";
      const day = document.createElement("div");
      day.className = "plan-day";
      day.id = "day-body-" + i;
      for (const [meal, label] of MEALS) {
        const row = document.createElement("div");
        row.className = "plan-meal-row";
        row.dataset.meal = meal;
        const list = document.createElement("ul");
        list.className = "plan-list plan-meal";
        list.dataset.date = toIsoDate(addDays(periodStart, i));
        list.dataset.meal = meal;
        list.setAttribute("aria-label", label);
        if (withSkeleton) list.appendChild(createSkeletonPanel());
        const grip = document.createElement("span");
        grip.className = "plan-bulk-grip";
        grip.setAttribute("aria-hidden", "true");
        const gripIcon = document.createElement("i");
        gripIcon.className = "ti ti-grip-vertical";
        grip.appendChild(gripIcon);
        grip.addEventListener("pointerdown", startPlanDrag);
        row.append(list, grip);
        day.appendChild(row);
      }
      section.append(h2, error, day);
      areas.push(section);
    }
    $("day-areas").replaceChildren(...areas);
    updateDayCounts();
    updateCollapseAll();
    markToday();
  }

  // 端末の今日の日付の見出しにだけ aria-current="date" を付ける(見た目はCSSが付ける)。期間に今日が無ければどれにも付けない。
  // 変わるのは色だけで見出しの大きさは変わらないので、ドラッグ中でも付け替える
  function markToday() {
    const today = toIsoDate(new Date());
    for (const toggle of document.querySelectorAll("#day-areas .plan-area-toggle")) {
      if (toggle.dataset.date === today) toggle.setAttribute("aria-current", "date");
      else toggle.removeAttribute("aria-current");
    }
  }

  // 毎日と各日付の見出しのボタンで、パネルの枠(各日付は朝・昼・夜の帯)だけを畳む。エラー欄は畳まない。畳んだ状態は覚えない。
  // ドラッグ中は、掴んだときに測った置き先の位置がずれるので開閉しない
  function toggleArea(toggle) {
    if (planDrag) return;
    setAreaExpanded(toggle, toggle.getAttribute("aria-expanded") !== "true");
    updateCollapseAll();
  }

  // 見出しのボタン1つの開閉を当てる。目印のアイコンは見出しの最初の .ti(各日付の件数のアイコンより前にある)
  function setAreaExpanded(toggle, expanded) {
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.querySelector(".ti").className = "ti " + (expanded ? "ti-chevron-down" : "ti-chevron-right");
    $(toggle.getAttribute("aria-controls")).hidden = !expanded;
  }

  // 一括交換では毎日の区画を出さないので、一括開閉は各日付だけにする(見えない毎日を開閉しない)
  function collapseTargets() {
    return document.querySelectorAll(mode.key === "bulk" ? "#day-areas .plan-area-toggle" : ".plan-area-toggle");
  }

  // 毎日と各日付の見出しのボタン(候補は畳まない)のどれか1つでも開いているか
  function anyAreaExpanded() {
    return [...collapseTargets()].some((t) => t.getAttribute("aria-expanded") === "true");
  }

  // 一括開閉ボタンの名前とアイコンを、今の開閉から求め直す(状態は別に持たない)
  function updateCollapseAll() {
    const anyOpen = anyAreaExpanded();
    const label = anyOpen ? "すべて折り畳み" : "すべて展開";
    const button = $("collapse-all");
    button.setAttribute("aria-label", label);
    button.title = label;
    button.querySelector(".ti").className = "ti " + (anyOpen ? "ti-chevrons-up" : "ti-chevrons-down");
  }

  // どれか開いていれば全部畳み、全部畳まれていれば全部開く。ドラッグ中は見出しと同じく開閉しない
  function setupCollapseAll() {
    $("collapse-all").addEventListener("click", () => {
      if (planDrag) return;
      const expand = !anyAreaExpanded();
      for (const toggle of collapseTargets()) setAreaExpanded(toggle, expand);
      updateCollapseAll();
    });
  }

  // 各日付の見出しの件数と読み上げ名を、帯の中身から数え直す(畳んだ日付も数える)
  function updateDayCounts() {
    for (const section of document.querySelectorAll("#day-areas .plan-area")) {
      const toggle = section.querySelector(".plan-area-toggle");
      let label = section.querySelector(".plan-day-date").textContent;
      for (const [meal, name] of MEALS) {
        // スケルトンと目印を数えないよう、レシピとメモのパネルだけを数える
        const n = section.querySelectorAll('.plan-meal[data-meal="' + meal + '"] > .plan-panel:not(.plan-marker)').length;
        const count = toggle.querySelector('.plan-day-count[data-meal="' + meal + '"]');
        count.querySelector("span").textContent = String(n);
        count.classList.toggle("plan-day-count-zero", n === 0);
        label += " " + name + n + "件";
      }
      toggle.setAttribute("aria-label", label);
    }
  }

  // レシピのパネルとメモのパネルの共通部分。planIdは行のid。候補・毎日・各日付のすべてのパネルに付ける。
  // nameは編集ボタンの読み上げ名、contentsは掴む部分と編集ボタンの間に入れる要素
  function createPanelBase(planId, name, ...contents) {
    const li = document.createElement("li");
    li.className = "plan-panel";
    li.dataset.planId = planId;

    const grip = document.createElement("span");
    grip.className = "plan-grip";
    grip.setAttribute("aria-hidden", "true");
    const gripIcon = document.createElement("i");
    gripIcon.className = "ti ti-grip-vertical";
    grip.appendChild(gripIcon);
    grip.addEventListener("pointerdown", startPlanDrag);

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "plan-edit icon-only";
    edit.title = "「" + name + "」を編集";
    edit.setAttribute("aria-label", edit.title);
    edit.setAttribute("aria-haspopup", "dialog");
    const editIcon = document.createElement("i");
    editIcon.className = "ti ti-pencil";
    editIcon.setAttribute("aria-hidden", "true");
    edit.appendChild(editIcon);
    edit.addEventListener("click", () => {
      if (loading || saving || planDrag) return;
      const memo = isMemoPanel(li);
      planEdit.open(planOf(li), memo ? null : recipesById.get(Number(li.dataset.recipeId)), edit);
    });

    li.append(grip, ...contents, edit);
    return li;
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

  function createRecipePanel(recipe, plan) {
    const link = document.createElement("a");
    link.className = "plan-panel-link";
    link.href = "/recipe?plan_id=" + plan.id;
    link.target = "_blank";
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
    link.appendChild(createIngredientsMark("材料を変更"));
    // レシピの人数が0(未設定)のときは、元の人数が無く量を換算できないので人数は出さない
    if (recipe.servings > 0) link.appendChild(createServingsView());
    const li = createPanelBase(plan.id, recipe.name, link);
    li.dataset.recipeId = recipe.id;
    li.dataset.servings = plan.servings ?? "";
    li.dataset.ingredientChanges = JSON.stringify(plan.ingredient_changes);
    if (recipe.servings > 0) renderServings(li);
    renderIngredientsMark(li);
    return li;
  }

  // 人数の表示(全モード共通)。押せない表示で、リンクの中に入れる(パネルのどこを押しても詳細へ移る)。表示はrenderServingsが決める。
  // リンクの中の要素のaria-labelは読まれないので、読み上げ名は見えない文字で持つ
  function createServingsView() {
    const view = document.createElement("span");
    view.className = "plan-servings";
    const icon = document.createElement("i");
    icon.className = "ti ti-user";
    icon.setAttribute("aria-hidden", "true");
    const number = document.createElement("span");
    number.className = "plan-servings-number";
    number.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "plan-sr-only";
    view.append(icon, number, label);
    return view;
  }

  // 献立の人数(li.dataset.servings。空ならレシピの人数に従う)。無ければnull
  function planServingsOf(li) {
    return li.dataset.servings === "" ? null : Number(li.dataset.servings);
  }

  function recipeServingsOf(li) {
    return recipesById.get(Number(li.dataset.recipeId)).servings;
  }

  // 人数の表示の数字・色・title・読み上げ名を、献立の人数とレシピの人数から求め直す
  function renderServings(li) {
    const view = li.querySelector(".plan-servings");
    if (!view) return;
    const recipeCount = recipeServingsOf(li);
    const own = planServingsOf(li);
    const shown = own ?? recipeCount;
    const changed = own !== null && own !== recipeCount;
    const label = changed ? shown + "人分、" + recipeCount + "人分から変更" : shown + "人分";
    const title = changed ? recipeCount + "人分から変更" : shown + "人分";
    view.querySelector(".plan-servings-number").textContent = String(shown);
    view.classList.toggle("changed", changed);
    view.title = title;
    view.querySelector(".plan-sr-only").textContent = "、" + label;
  }

  // 目印のパネル。planIdは置いた目印の行のid。候補に常に出す目印はplanIdを持たず、plan-marker-source を付ける。
  // メモと同じく押しても何も起きず、フォーカスも来ない。編集ボタン・人数・材料の印は付けない。読み上げ名は中の名前の文字
  function createMarkerPanel(kind, planId = null) {
    const [, iconClass, label] = MARKERS.find(([k]) => k === kind);
    const li = document.createElement("li");
    li.className = "plan-panel plan-marker";
    li.dataset.marker = kind;
    if (planId === null) li.classList.add("plan-marker-source");
    else li.dataset.planId = planId;
    const grip = document.createElement("span");
    grip.className = "plan-grip";
    grip.setAttribute("aria-hidden", "true");
    const gripIcon = document.createElement("i");
    gripIcon.className = "ti ti-grip-vertical";
    grip.appendChild(gripIcon);
    grip.addEventListener("pointerdown", startPlanDrag);
    const body = document.createElement("span");
    body.className = "plan-panel-body";
    body.appendChild(createThumbPlaceholder(iconClass));
    const name = document.createElement("span");
    name.className = "plan-name";
    name.textContent = label;
    body.appendChild(name);
    li.append(grip, body);
    return li;
  }

  // 候補の枠の先頭の目印。作るのは一度だけで、献立を読み直しても同じ要素を入れ直す
  const markerSources = MARKERS.map(([kind]) => createMarkerPanel(kind));

  // 候補の枠で、候補の目印より後ろ(候補の行の先頭)の要素。無ければnull
  function firstCandidateRow() {
    return $("candidates").children[markerSources.length] || null;
  }

  // メモのパネルは移る先が無いので、リンクにもボタンにもしない。押しても何も起きない。
  // 材料を設定した印は本体の右端に置く。ingredientChangesは応答の ingredient_changes(メモでは removed は常に空)
  function createMemoPanel(memo, planId, ingredientChanges) {
    const body = document.createElement("span");
    body.className = "plan-panel-body";
    body.appendChild(createThumbPlaceholder("ti-note"));
    const name = document.createElement("span");
    name.className = "plan-name";
    body.append(name, createIngredientsMark("材料を設定"));
    const li = createPanelBase(planId, memo, body);
    li.dataset.ingredientChanges = JSON.stringify(ingredientChanges);
    setMemoText(li, memo);
    renderIngredientsMark(li);
    return li;
  }

  // メモのパネルの文と、それを出すtitle・編集ボタンの読み上げ名を揃えて書き換える
  function setMemoText(li, memo) {
    li.dataset.memo = memo;
    const body = li.querySelector(".plan-panel-body");
    body.title = memo;
    body.querySelector(".plan-name").textContent = memo;
    const edit = li.querySelector(".plan-edit");
    edit.title = "「" + memo + "」を編集";
    edit.setAttribute("aria-label", edit.title);
  }

  function ingredientChangesOf(li) {
    return JSON.parse(li.dataset.ingredientChanges);
  }

  function isMemoPanel(li) {
    return "memo" in li.dataset;
  }

  // 材料の変更が効いているか。追加が1件以上あるか、レシピに今ある組を削除状態にしているとき。
  // レシピに無い組は集計・詳細と同じく無視する。メモは削除状態を持たないので追加だけで決まる。番号の数え方は材料のダイアログと同じ plan-edit.js の occurrencesOf
  function ingredientsChanged(li) {
    const changes = ingredientChangesOf(li);
    if (changes.added.length > 0) return true;
    if (isMemoPanel(li)) return false;
    const recipe = recipesById.get(Number(li.dataset.recipeId));
    const occurrences = occurrencesOf(recipe.ingredients);
    return recipe.ingredients.some((i, index) =>
      changes.removed.some((r) => r.name === i.name && r.occurrence === occurrences[index]));
  }

  // 材料の印(全モード共通)。レシピのパネルは人数と同じくリンクの中に、メモのパネルは本体の中に入れ、読み上げ名は見えない文字で持つ。
  // textはtitleと読み上げ名の文(レシピは「材料を変更」、メモは「材料を設定」)。要素は常に作り、出す・出さないはhiddenだけで切り替える
  function createIngredientsMark(text) {
    const mark = document.createElement("span");
    mark.className = "plan-ingredients-mark";
    mark.title = text;
    mark.hidden = true;
    const icon = document.createElement("i");
    icon.className = "ti ti-carrot";
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "plan-sr-only";
    label.textContent = "、" + text;
    mark.append(icon, label);
    return mark;
  }

  function renderIngredientsMark(li) {
    li.querySelector(".plan-ingredients-mark").hidden = !ingredientsChanged(li);
  }

  // パネルが表す献立の1件(APIの応答の形のうち、編集の部品が使うもの)
  function planOf(li) {
    const memo = isMemoPanel(li);
    return {
      id: Number(li.dataset.planId),
      recipe_id: memo ? null : Number(li.dataset.recipeId),
      memo: memo ? li.dataset.memo : null,
      servings: memo ? null : planServingsOf(li),
      ingredient_changes: ingredientChangesOf(li),
    };
  }

  // 置いた行のパネル(ドラッグ中の写しは除く)。無ければnull
  function panelOfPlan(id) {
    return document.querySelector('.plan-list > .plan-panel[data-plan-id="' + id + '"]');
  }

  // 編集の部品が保存した1件でパネルを書き換える
  function applySavedPlan(plan) {
    const li = panelOfPlan(plan.id);
    if (!li) return;
    li.dataset.ingredientChanges = JSON.stringify(plan.ingredient_changes);
    if (plan.memo !== null) {
      setMemoText(li, plan.memo);
    } else {
      li.dataset.servings = plan.servings ?? "";
      renderServings(li);
    }
    renderIngredientsMark(li);
  }

  // 編集の部品の「削除する」で外している最中のパネルを元へ戻す処理。行のidごとに持つ
  const pendingRemovals = new Map();

  // 編集の部品。献立の行の編集ボタンと候補の「メモを追加」から開く。
  // 「削除する」は、送る前にパネルを取り除いてフォーカスを詰めてきたパネルの編集ボタンへ移し、失敗したら元の位置へ戻す
  function setupPlanEditForPanels() {
    return setupPlanEdit({
      root: ctx.root,
      signal: ctx.signal,
      canOperate: () => !(loading || saving || planDrag),
      setBusy: (busy) => {
        saving = busy;
      },
      onSaved: applySavedPlan,
      onAdded: (plan) => {
        $("candidates").insertBefore(createMemoPanel(plan.memo, plan.id, plan.ingredient_changes), firstCandidateRow());
        $("candidates-error").textContent = "";
      },
      onDeleting: (plan) => {
        const li = panelOfPlan(plan.id);
        if (!li) return;
        const next = li.nextElementSibling || li.previousElementSibling;
        pendingRemovals.set(plan.id, detachPanel(li));
        // 隣が目印なら編集ボタンが無いのでフォーカスを移さない
        next?.querySelector(".plan-edit")?.focus();
      },
      onDeleted: (id) => {
        pendingRemovals.delete(id);
      },
      onDeleteFailed: (plan, err) => {
        const restore = pendingRemovals.get(plan.id);
        pendingRemovals.delete(plan.id);
        restore?.("外せませんでした", err);
      },
      memoFallbackFocus: $("memo-add"),
    });
  }

  let plansLoaded = false; // 一度でも読み込めたか

  // refresh=true は画面を移っていない読み直し。読み込めていれば、失敗しても前の表示を残す
  async function loadPlans(refresh = false) {
    const seq = ++loadSeq;
    loading = true;
    const keep = refresh && plansLoaded;
    if (!keep) {
      $("candidates-error").textContent = "";
      $("plans-error").textContent = "";
    }
    const { start, days } = periodPicker.period();
    const from = toIsoDate(start);
    const to = toIsoDate(addDays(start, days - 1));
    const [recipesRes, plansRes] = await Promise.allSettled([
      api("GET", "/api/recipes"),
      api("GET", "/api/plans?from=" + from + "&to=" + to),
    ]);
    if (seq !== loadSeq || ctx.signal.aborted) return;
    loading = false;
    $("plans-loading").hidden = true;
    const failed = plansRes.status === "rejected" || recipesRes.status === "rejected";
    if (keep && failed) {
      const reason = plansRes.status === "rejected" ? plansRes.reason : recipesRes.reason;
      $("plans-error").textContent = "献立を読み込めませんでした: " + reason.message;
      return;
    }
    plansLoaded = !failed;
    $("candidates-error").textContent = "";
    $("plans-error").textContent = "";

    recipesById = recipesRes.status === "fulfilled" ? new Map(recipesRes.value.map((r) => [r.id, r])) : new Map();

    const lists = new Map();
    for (const list of document.querySelectorAll(".plan-list")) {
      list.replaceChildren();
      lists.set(list.dataset.date + "/" + (list.dataset.meal || ""), list);
    }
    $("candidates").append(...markerSources);
    if (plansRes.status === "rejected" || recipesRes.status === "rejected") {
      const reason = plansRes.status === "rejected" ? plansRes.reason : recipesRes.reason;
      $("plans-error").textContent = "献立を読み込めませんでした: " + reason.message;
      updateDayCounts();
      ctx.restoreScroll();
      return;
    }
    for (const plan of plansRes.value) {
      const list = lists.get((plan.date ?? "") + "/" + (plan.meal ?? ""));
      if (!list) continue;
      if (plan.marker !== null) {
        list.appendChild(createMarkerPanel(plan.marker, plan.id));
        continue;
      }
      if (plan.memo !== null) {
        list.appendChild(createMemoPanel(plan.memo, plan.id, plan.ingredient_changes));
        continue;
      }
      const recipe = recipesById.get(plan.recipe_id);
      if (recipe) list.appendChild(createRecipePanel(recipe, plan));
    }
    updateDayCounts();
    // 戻る・進むで来たときのスクロール位置は、中身が出て高さが決まってから戻す(初めの読み込みのときだけ効く)
    ctx.restoreScroll();
  }

  // パネルの掴む部分のドラッグ。候補のパネルは毎日・各日付へ動かし(候補からは消える)、置いたパネルは並べ替え・移動と、
  // 候補の区画への移動ができる。Pointer Eventsで受ける(HTML5のドラッグ&ドロップはタッチ端末で動かないため)。
  // 動かしている間はパネルの写しだけを動かし、エリアの中身は動かさない(入れ替えるとエリアの位置が変わり、
  // 入る位置の計算も見た目も跳ぶため)。置き先と位置は、掴んだときに測った位置から決める。
  function startPlanDrag(e) {
    if (loading || saving || planDrag || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    const handle = e.currentTarget;
    // 一括交換は帯ごと(行)を動かす。以降の panel は動かすもの(パネル、または帯の行)
    const bulk = handle.classList.contains("plan-bulk-grip");
    const panel = bulk ? handle.closest(".plan-meal-row") : handle.closest(".plan-panel");
    const bulkList = bulk ? panel.querySelector(".plan-meal") : null;
    if (bulk && bulkList.children.length === 0) return;
    // 一括交換の写しは、掴む部分とつないだパネルの範囲だけにする(帯の地の色と余白は写さない)
    let ghostRect = panel.getBoundingClientRect();
    if (bulk) {
      const grip = handle.getBoundingClientRect();
      const first = bulkList.firstElementChild.getBoundingClientRect();
      ghostRect = { left: grip.left, top: grip.top, width: first.right - grip.left, height: grip.height };
    }
    const placed = !bulk && panel.parentElement !== $("candidates");
    // 目印(候補の目印と置いた目印)は毎日を置き先にしない
    const marker = !bulk && panel.classList.contains("plan-marker");
    // 置き先は毎日と、各日付の表示している朝・昼・夜の帯。後ろに区画ごとの予備を置き、日付の見出しやエラー欄の上で
    // 離したときは区画の表示している最初の帯の先頭に入れる
    const measure = (rect, list) => ({
      section: list.closest(".plan-area"),
      list,
      left: rect.left + window.scrollX,
      right: rect.right + window.scrollX,
      top: rect.top + window.scrollY,
      bottom: rect.bottom + window.scrollY,
      centers: Array.from(list.children).map((li) => {
        const r = li.getBoundingClientRect();
        return r.top + window.scrollY + r.height / 2;
      }),
    });
    // 畳んだ毎日・日付は枠の大きさが0で入った先も見えないので、枠も区画も置き先にしない。オフの帯も同じ
    const folded = (el) => el.closest(".plan-area").querySelector(".plan-area-toggle")?.getAttribute("aria-expanded") === "false";
    const shown = (list) => !list.classList.contains("plan-meal") || shownMeals.has(list.dataset.meal);
    // 一括交換の置き先は各日付の帯だけ。測る範囲は掴む部分の列も含めた行全体
    const dayOnly = bulk || marker;
    const targets = Array.from(document.querySelectorAll(dayOnly ? "#day-areas .plan-meal" : ".plan-target .plan-list"))
      .filter((list) => !folded(list) && shown(list))
      .map((list) => measure(bulk ? list.parentElement.getBoundingClientRect() : list.getBoundingClientRect(), list));
    for (const section of document.querySelectorAll(dayOnly ? "#day-areas .plan-target" : ".plan-target")) {
      if (folded(section)) continue;
      const first = Array.from(section.querySelectorAll(".plan-list")).find(shown);
      if (first) targets.push(measure(section.getBoundingClientRect(), first)); // 3つともオフの日付は区画も置き先にしない
    }
    if (placed) {
      // 置いたパネルのときだけ候補の区画も置き先に加える(候補の中での並べ替えは作らない)
      const candidates = $("candidates");
      targets.push(measure(candidates.getBoundingClientRect(), candidates));
      targets.push(measure($("candidates-area").getBoundingClientRect(), candidates));
    }

    const ghost = panel.cloneNode(true);
    ghost.classList.add("plan-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.width = ghostRect.width + "px";
    ghost.style.height = ghostRect.height + "px";
    ctx.root.appendChild(ghost);
    panel.classList.add("plan-dragging");

    planDrag = {
      pointerId: e.pointerId,
      handle,
      panel,
      ghost,
      offsetX: e.clientX - ghostRect.left,
      offsetY: e.clientY - ghostRect.top,
      clientX: e.clientX,
      clientY: e.clientY,
      targets,
      bulk,
      list: bulkList,
      drop: null,
      frame: 0,
    };
    handle.setPointerCapture(e.pointerId);
    handle.addEventListener("pointermove", onPlanDragMove);
    handle.addEventListener("pointerup", onPlanDragUp);
    handle.addEventListener("pointercancel", onPlanDragCancel);
    handle.addEventListener("lostpointercapture", onPlanDragCancel);
    window.addEventListener("scroll", updatePlanDrag);
    updatePlanDrag();
    planDrag.frame = requestAnimationFrame(autoScrollPlanDrag);
  }

  function onPlanDragMove(e) {
    if (e.pointerId !== planDrag.pointerId) return;
    planDrag.clientX = e.clientX;
    planDrag.clientY = e.clientY;
    updatePlanDrag();
  }

  function onPlanDragUp(e) {
    if (e.pointerId === planDrag.pointerId) endPlanDrag(true);
  }

  function onPlanDragCancel(e) {
    if (e.pointerId === planDrag.pointerId) endPlanDrag(false);
  }

  function clearDropMarks() {
    for (const el of document.querySelectorAll(".drop-target, .drop-before, .drop-end")) {
      el.classList.remove("drop-target", "drop-before", "drop-end");
    }
  }

  function updatePlanDrag() {
    const d = planDrag;
    d.ghost.style.left = d.clientX - d.offsetX + "px";
    d.ghost.style.top = d.clientY - d.offsetY + "px";

    const x = d.clientX + window.scrollX;
    const y = d.clientY + window.scrollY;
    const target = d.targets.find((t) => x >= t.left && x <= t.right && y >= t.top && y <= t.bottom);
    clearDropMarks();
    if (!target || (d.bulk && target.list === d.list)) {
      d.drop = null;
      return;
    }
    if (d.bulk) {
      // 入れ替えは帯の中の位置に意味が無いので、横線は出さず帯全体に縁を付ける
      target.list.parentElement.classList.add("drop-target");
      d.drop = { target };
      return;
    }
    target.list.classList.add("drop-target");
    if (target.list === $("candidates") && d.panel.classList.contains("plan-marker")) {
      // 置いた目印を候補へ戻すときは外すだけで、候補の中の位置は無いので横線を出さない
      d.drop = { target, index: null };
      return;
    }
    let index = target.centers.filter((c) => c < y).length;
    // 候補の行は候補の目印より前に入れない
    if (target.list === $("candidates")) index = Math.max(index, markerSources.length);
    d.drop = { target, index };
    const before = target.list.children[index];
    if (before) before.classList.add("drop-before");
    else target.list.classList.add("drop-end");
  }

  // 表示領域の上端・下端に近づけている間、近いほど速くスクロールする
  function autoScrollPlanDrag() {
    const speed = autoScrollSpeed(planDrag.clientY);
    if (speed !== 0) window.scrollBy(0, speed); // scrollイベントがupdatePlanDragを呼ぶ
    planDrag.frame = requestAnimationFrame(autoScrollPlanDrag);
  }

  function endPlanDrag(commit) {
    const d = planDrag;
    cancelAnimationFrame(d.frame);
    window.removeEventListener("scroll", updatePlanDrag);
    d.handle.removeEventListener("pointermove", onPlanDragMove);
    d.handle.removeEventListener("pointerup", onPlanDragUp);
    d.handle.removeEventListener("pointercancel", onPlanDragCancel);
    d.handle.removeEventListener("lostpointercapture", onPlanDragCancel);
    if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);
    d.ghost.remove();
    d.panel.classList.remove("plan-dragging");
    clearDropMarks();
    planDrag = null;
    if (!commit || !d.drop) return;
    if (d.bulk) swapMeals(d.list, d.drop.target.list);
    else if (d.panel.classList.contains("plan-marker-source")) placeMarker(d.panel.dataset.marker, d.drop.target, d.drop.index);
    else if (d.drop.index === null) removePlan(d.panel, "動かせませんでした");
    else movePlan(d.panel, d.drop.target, d.drop.index);
  }

  // 候補の目印を帯のindex番目に置いてすぐ出し、保存する。候補の目印はそのまま残す。成功したら同じ種類の前の目印を画面から取り除き、
  // 失敗したら置いたパネルを取り除いて候補の見出しの下に理由を出す。
  // APIは同じ種類の前の行を消してから入れるので、前の目印が同じ帯の手前にあれば送る位置を1つ前にする
  async function placeMarker(kind, target, index) {
    const old = document.querySelector('#day-areas .plan-marker[data-marker="' + kind + '"]');
    const sendIndex = old && old.parentElement === target.list && Array.prototype.indexOf.call(target.list.children, old) < index ? index - 1 : index;
    const panel = createMarkerPanel(kind, "");
    $("candidates-error").textContent = "";
    target.section.querySelector(".error").textContent = "";
    target.list.insertBefore(panel, target.list.children[index] || null);
    saving = true;
    try {
      const res = await api("POST", "/api/plans", {
        date: dateOf(target.list),
        meal: mealOf(target.list),
        marker: kind,
        index: sendIndex,
      });
      panel.dataset.planId = res.id;
      for (const el of document.querySelectorAll('#day-areas .plan-marker[data-marker="' + kind + '"]')) {
        if (el !== panel) el.remove();
      }
    } catch (err) {
      if (ctx.signal.aborted) return;
      panel.remove();
      $("candidates-error").textContent = "動かせませんでした: " + err.message;
    } finally {
      saving = false;
    }
  }

  // 一括交換。2つの帯の中身をすぐ入れ替えて保存し、失敗したら元に戻して、移動元の日付の見出しの下に理由を出す。
  // 移動先が空なら移すだけになる(APIも同じ)
  async function swapMeals(fromList, toList) {
    if (fromList === toList) return;
    const fromError = fromList.closest(".plan-area").querySelector(".error");
    const toError = toList.closest(".plan-area").querySelector(".error");
    fromError.textContent = "";
    toError.textContent = "";
    const fromPanels = [...fromList.children];
    const toPanels = [...toList.children];
    fromList.replaceChildren(...toPanels);
    toList.replaceChildren(...fromPanels);
    updateDayCounts();
    saving = true;
    try {
      await api("POST", "/api/plans/swap", {
        from: { date: fromList.dataset.date, meal: fromList.dataset.meal },
        to: { date: toList.dataset.date, meal: toList.dataset.meal },
      });
    } catch (err) {
      fromList.replaceChildren(...fromPanels);
      toList.replaceChildren(...toPanels);
      updateDayCounts();
      fromError.textContent = "入れ替えられませんでした: " + err.message;
    } finally {
      saving = false;
    }
  }

  function dateOf(list) {
    return list.dataset.date === "" ? null : list.dataset.date;
  }

  function mealOf(list) {
    return list.dataset.meal || null;
  }

  // 候補から毎日・帯へ、置いたパネルを毎日・帯・候補へすぐ動かして保存し、保存に失敗したら元の位置へ戻す。
  // indexは掴んだパネルを含む並びでの位置なので、保存には動かすパネルを除いた並びでの位置を送る
  async function movePlan(panel, target, index) {
    const fromList = panel.parentElement;
    const fromIndex = Array.prototype.indexOf.call(fromList.children, panel);
    const sameList = fromList === target.list;
    if (sameList && (index === fromIndex || index === fromIndex + 1)) return;
    // 候補の行の位置は候補の目印を数えない(候補の中の並べ替えは無いので sameList にはならない)
    const sendIndex = target.list === $("candidates") ? index - markerSources.length
      : sameList && index > fromIndex ? index - 1 : index;
    const fromError = fromList.closest(".plan-area").querySelector(".error");
    const toError = target.section.querySelector(".error");
    fromError.textContent = "";
    toError.textContent = "";
    const origNext = panel.nextSibling;
    target.list.insertBefore(panel, target.list.children[index] || null);
    updateDayCounts();
    saving = true;
    try {
      await api("PUT", "/api/plans/" + panel.dataset.planId, {
        date: dateOf(target.list),
        meal: mealOf(target.list),
        index: sendIndex,
      });
    } catch (err) {
      fromList.insertBefore(panel, origNext);
      updateDayCounts();
      fromError.textContent = "動かせませんでした: " + err.message;
    } finally {
      saving = false;
    }
  }

  // パネルをすぐ取り除き、元の区画の見出しの下のエラー欄を消す。戻り値は、元の位置へ戻してそのエラー欄に「failText: 理由」を出す関数。
  // 編集の部品の「削除する」と、置いた目印を候補へ戻すドラッグで使う
  function detachPanel(panel) {
    const fromList = panel.parentElement;
    const origNext = panel.nextSibling;
    const fromError = fromList.closest(".plan-area").querySelector(".error");
    fromError.textContent = "";
    panel.remove();
    updateDayCounts();
    return (failText, err) => {
      fromList.insertBefore(panel, origNext);
      updateDayCounts();
      fromError.textContent = failText + ": " + err.message;
    };
  }

  // パネルをすぐ取り除いて献立から外し、失敗したら元の位置へ戻して、元の区画の見出しの下に「failText: 理由」を出す。候補には足さない。
  // 置いた目印を候補へ戻すドラッグから呼ぶ
  async function removePlan(panel, failText) {
    const restore = detachPanel(panel);
    saving = true;
    try {
      await api("DELETE", "/api/plans/" + panel.dataset.planId);
    } catch (err) {
      restore(failText, err);
    } finally {
      saving = false;
    }
  }

  setupPageNav($("page-nav"));
  setupMainMenu($("menu-button"), $("main-menu"), "left", ctx.signal);
  const periodPicker = setupPeriodPicker($("period-range"), () => {
    renderDayAreas();
    loadPlans();
  }, ctx.signal);
  setupMealToggle();
  setupCollapseAll();
  setupModeToggle();
  const saved = ctx.state;
  if (saved) mode = MODES.find((m) => m.key === saved.mode) || MODES[0];
  applyMode();
  const planEdit = setupPlanEditForPanels();
  $("memo-add").addEventListener("click", () => planEdit.openMemoAdd($("memo-add")));
  $("daily-toggle").addEventListener("click", () => toggleArea($("daily-toggle")));
  loadShownMeals();
  applyShownMeals();
  renderDayAreas(true);
  if (saved) restoreExpanded(saved);
  loadPlans();

  // 今の期間を比べるための文字列
  function periodKey() {
    const { start, days } = periodPicker.period();
    return toIsoDate(start) + "/" + days;
  }

  // 戻る・進むで来たときに戻す開閉。毎日は常に、各日付は離れたときと期間が同じときだけ戻す
  // (期間を変えたときは区画を作り直してすべて開くのと同じ扱いにする)
  function restoreExpanded(state) {
    setAreaExpanded($("daily-toggle"), state.dailyExpanded);
    if (state.period === periodKey()) {
      for (const toggle of document.querySelectorAll("#day-areas .plan-area-toggle")) {
        if (state.collapsedDates.includes(toggle.dataset.date)) setAreaExpanded(toggle, false);
      }
    }
    updateCollapseAll();
  }

  // 画面を離れるとき。ドラッグ中なら置かずに終える(写し・自動スクロール・windowのリスナーを残さない)。
  // 表示モードと開閉を履歴の項目に覚え、戻る・進むで来たときに戻す
  ctx.onCleanup(() => {
    if (planDrag) endPlanDrag(false);
    ctx.saveState({
      mode: mode.key,
      period: periodKey(),
      dailyExpanded: $("daily-toggle").getAttribute("aria-expanded") === "true",
      collapsedDates: [...document.querySelectorAll('#day-areas .plan-area-toggle[aria-expanded="false"]')].map((t) => t.dataset.date),
    });
  });

  // 殻の文書ごと戻るでキャッシュから復元されたとき(旧HTMLの画面から戻ったときなど)、ほかの画面で変えた期間と、詳細で変えた名前・画像や削除を反映する。
  // 期間が変わっていなければ日付の区画は作り直さず(開閉の状態を残す)、失敗しても読み込めていれば前の表示を残す。
  // 変わっていれば期間を変えたときと同じ扱い。今日の見出しは毎回合わせ直す
  ctx.listen(window, "pageshow", (e) => {
    if (e.persisted) {
      const periodChanged = periodPicker.reload();
      if (periodChanged) renderDayAreas();
      loadPlans(!periodChanged);
    }
    markToday();
  });
  // タブやアプリから戻って表示されたとき、開いたまま日付をまたいでいても今日の見出しを合わせ直し、別のタブでの変更を反映する。
  // 期間・開閉・表示モード・時間帯はそのまま
  ctx.listen(document, "visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    markToday();
    if (loading || saving || planDrag || centerDialogOpen()) return;
    loadPlans(true);
  });
}
