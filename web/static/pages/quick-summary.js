// クイックサマリの画面

export const title = "クイックサマリ";

export const css = `
  /* パネル・日の枠・帯の見た目は 献立の画面(pages/plans.js)の閲覧と同じ(同じクラス名で写している。直すときは両方を直す) */
  .plan-list { list-style: none; margin: 0; padding: 0.5rem; display: flex; flex-direction: column; gap: 0.5rem; min-height: 3rem; border: 1px solid #ccc; border-radius: 8px; }
  .plan-panel { display: flex; align-items: center; background: #fff; border: 1px solid #999; border-radius: 8px; overflow: hidden; }
  .plan-panel-link, .plan-panel-body { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.5rem; min-height: 44px; padding: 0 0.5rem 0 0; color: inherit; text-decoration: none; border-radius: 0; }
  .plan-panel-link:active { background: #f0f0f0; }
  @media (hover: hover) {
    .plan-panel-link:hover { background: #f0f0f0; }
  }
  .plan-panel-link > span.plan-servings, :is(.plan-panel-link, .plan-panel-body) > span.plan-ingredients-mark { align-self: stretch; }
  .plan-panel-link:has(> span.plan-servings, > span.plan-ingredients-mark),
  .plan-panel-body:has(> span.plan-ingredients-mark) { padding-right: 0; }
  .plan-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .plan-thumb { width: 44px; height: 44px; flex: none; object-fit: cover; }
  .plan-thumb-placeholder { display: flex; align-items: center; justify-content: center; background: #eee; color: #999; }
  .plan-servings { flex: none; display: inline-flex; align-items: center; gap: 0.2rem; padding: 0 0.5rem; font: inherit; border: none; border-radius: 0; background: transparent; }
  .plan-panel .plan-servings.changed, .plan-panel .plan-ingredients-mark { color: #1e6b2e; background: #e3f4e3; }
  .plan-ingredients-mark { flex: none; display: inline-flex; align-items: center; padding: 0 0.5rem; }
  .plan-ingredients-mark + .plan-servings { margin-left: -0.5rem; }
  .plan-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .plan-day { border: 1px solid #ccc; border-radius: 8px; overflow: hidden; }
  .plan-meal { border: none; border-radius: 0; }
  .plan-meal[data-meal="breakfast"] { background: #e7f1f8; }
  .plan-meal[data-meal="lunch"] { background: #fff1db; }
  .plan-meal[data-meal="dinner"] { background: #efe6ee; }
  .plan-meal[data-meal="breakfast"] > .plan-panel { border-color: #5995c0; }
  .plan-meal[data-meal="lunch"] > .plan-panel { border-color: #d99426; }
  .plan-meal[data-meal="dinner"] > .plan-panel { border-color: #af6aa7; }
  .plan-marker[data-marker="inventory"] { --marker-color: #0f6e68; }
  .plan-marker[data-marker="shopping"] { --marker-color: #b4530f; }
  .plan-panel.plan-marker { background: var(--marker-color); color: #fff; }
  .plan-list > .plan-panel.plan-marker { border-color: var(--marker-color); }
  .plan-marker .plan-thumb-placeholder { background: transparent; color: #fff; }
  .plan-marker .plan-panel-body { padding-right: 0.5rem; }

  /* この画面だけの指定。見出しは押せず、献立の見出しのボタンと同じ高さ・文字の位置にそろえる */
  .quick-heading { display: flex; align-items: center; min-height: 44px; box-sizing: border-box; margin: 1.5rem 0 0.5rem; padding: 0 0.5rem; font-size: 1.1rem; }
  .quick-empty { margin: 0; padding: 1rem; text-align: center; color: #999; }
  /* 前日準備。行はチェックのトグルにし、薄い横線で区切る */
  .quick-heading h2 { margin: 0; font-size: inherit; }
  .prep-heading { padding-right: 0; }
  #prep-edit { margin-left: auto; }
  .prep-list { list-style: none; margin: 0; padding: 0; }
  .prep-check { display: flex; justify-content: flex-start; width: 100%; padding: 0.5rem; border: none; border-radius: 0; background: transparent; color: inherit; text-align: left; }
  .prep-check .ti { flex: none; font-size: 1.5rem; }
  .prep-check-text { min-width: 0; overflow-wrap: anywhere; }
  .prep-check[aria-checked="true"] { color: #999; }
  .prep-check[aria-checked="true"] .prep-check-text { text-decoration: line-through; }
  .prep-check[aria-disabled="true"] { cursor: default; }
  .prep-list li + li { border-top: 1px solid #ddd; }
  .prep-empty { margin: 0; padding: 0.5rem; color: #999; }
  #prep-dialog-title { margin: 0 0 0.5rem; font-size: 1.1rem; }
  #prep-add { margin-bottom: 1rem; }
  .prep-text { flex: 1; min-width: 0; }
  #page-title { margin: 1rem 0 0; }
  /* スケルトンの帯の大きさ。読み込み後の毎日(パネル1枚)・今日と明日(パネル2枚分)・前日準備(2行)のおおよその高さ */
  .quick-skeleton-title { width: 6em; height: 1.1rem; }
  .quick-skeleton-daily { height: calc(44px + 1rem); }
  .quick-skeleton-day { height: calc(88px + 1.5rem); }
  .quick-skeleton-prep { width: 70%; height: 1.2rem; margin: 0.9rem 0.5rem; }
`;

export const html = `
<header>
  <button type="button" id="menu-button" class="icon-only" aria-label="メニュー" title="メニュー"><i class="ti ti-menu-2" aria-hidden="true"></i></button>
  <nav id="page-nav" class="button-group page-nav" aria-label="画面の切り替え">
    <a class="button icon-only" href="/quick-summary" aria-current="page" aria-label="クイックサマリ" title="クイックサマリ"><i class="ti ti-bolt" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/plans" aria-label="献立" title="献立"><i class="ti ti-calendar-week" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/recipes" aria-label="レシピ" title="レシピ"><i class="ti ti-book-2" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/inventory" aria-label="在庫" title="在庫"><i class="ti ti-fridge" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/summary" aria-label="集計" title="集計"><i class="ti ti-receipt" aria-hidden="true"></i></a>
  </nav>
</header>

<dialog id="main-menu" class="menu" aria-label="メニュー"><ul><li><a class="button" id="import-link" href="/import">レシピを取り込む</a></li><li><a class="button" id="stats-link" href="/stats">統計を表示する</a></li></ul></dialog>

<main>
  <h1 id="page-title" class="page-title"><i class="ti ti-bolt page-title-icon" aria-hidden="true"></i>クイックサマリ</h1>
  <p class="error" id="quick-error"></p>

  <div id="quick-skeleton" role="status">
    <span class="skeleton-label">読み込み中</span>
    <div aria-hidden="true">
      <div class="quick-heading"><span class="skeleton quick-skeleton-title"></span></div>
      <span class="skeleton quick-skeleton-daily"></span>
      <div class="quick-heading"><span class="skeleton quick-skeleton-title"></span></div>
      <span class="skeleton quick-skeleton-day"></span>
      <div class="quick-heading"><span class="skeleton quick-skeleton-title"></span></div>
      <span class="skeleton quick-skeleton-prep"></span>
      <span class="skeleton quick-skeleton-prep"></span>
      <div class="quick-heading"><span class="skeleton quick-skeleton-title"></span></div>
      <span class="skeleton quick-skeleton-day"></span>
    </div>
  </div>

  <section id="daily-area" aria-labelledby="daily-title" hidden>
    <h2 class="quick-heading" id="daily-title">毎日</h2>
    <ul class="plan-list" id="daily-list"></ul>
  </section>

  <section id="today-area" aria-labelledby="today-title" hidden>
    <h2 class="quick-heading" id="today-title"></h2>
    <div class="plan-day" id="today-day"></div>
  </section>

  <section id="prep-area" aria-labelledby="prep-title" hidden>
    <div class="quick-heading prep-heading">
      <h2 id="prep-title">前日準備</h2>
      <button type="button" id="prep-edit" class="icon-only" aria-label="前日準備を編集" title="前日準備を編集" disabled><i class="ti ti-pencil" aria-hidden="true"></i></button>
    </div>
    <p class="error" id="prep-error"></p>
    <ul id="prep-list" class="prep-list" aria-labelledby="prep-title" hidden></ul>
    <p id="prep-empty" class="prep-empty" hidden>前日準備はありません</p>
  </section>

  <section id="tomorrow-area" aria-labelledby="tomorrow-title" hidden>
    <h2 class="quick-heading" id="tomorrow-title"></h2>
    <div class="plan-day" id="tomorrow-day"></div>
  </section>
</main>

<dialog id="prep-dialog" aria-labelledby="prep-dialog-title">
  <form id="prep-form" class="dialog-inner">
    <h2 id="prep-dialog-title">前日準備</h2>
    <p class="error" id="prep-dialog-error"></p>
    <ul id="prep-rows" class="ingredient-rows" aria-label="前日準備"></ul>
    <button type="button" id="prep-add" class="ingredient-add"><i class="ti ti-plus" aria-hidden="true"></i>前日準備を追加</button>
    <div class="actions">
      <button type="submit" id="prep-save" class="primary"><i class="ti ti-device-floppy" aria-hidden="true"></i>保存</button>
      <button type="button" id="prep-cancel">キャンセル</button>
    </div>
  </form>
</dialog>
`;

export function mount(ctx) {
  // クイックサマリ。毎日・今日・明日の献立を見るだけで並べる画面(置く・動かす・外す・編集の操作は無い)。
  // 前日準備は今日と明日の間の独立したエリアに出し、項目ごとにチェックを付けられる。付いて見えるのは、最後にチェックした時刻が今日(朝4時区切り)のものだけ。
  // 今日は朝4時区切り(端末の時刻から4時間引いた日付)。開いたときと、戻るでキャッシュから復元されたときに決め直して読み直す。
  // 開いたときだけ、献立と前日準備が届くまでスケルトンを出す(HTMLに直接書いてあり、JSでは出し直さない)。
  // パネルの見せ方は pages/plans.js の閲覧と同じ(pages/plans.js のパネルは編集の状態と結び付いているので写している。直すときは両方を直す)

  const MEALS = [["breakfast", "朝"], ["lunch", "昼"], ["dinner", "夜"]];
  const DAY_START_HOUR = 4;
  // 目印の種類ごとのアイコンと名前(pages/plans.js の MARKERS と同じ)
  const MARKERS = [
    ["inventory", "ti-fridge", "ここで在庫確認"],
    ["shopping", "ti-shopping-cart", "ここまで買い物"],
  ];

  let recipesById = new Map();
  let loadSeq = 0;

  // 朝4時区切りの今日(年月日だけのDate)。計算は年月日時の数で行う(ミリ秒を引くと夏時間で日付がずれるため)
  function summaryToday(now) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() - DAY_START_HOUR);
  }

  // 同じ名前の中で並び順の何番目か。数え方は plan-edit.js・pages/summary.js・recipe.js とそろえる(変えるときは4か所を直す)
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

  // textはtitleと読み上げ名の文(レシピは「材料を変更」、メモは「材料を設定」。pages/plans.js と同じ)
  function createIngredientsMark(text) {
    const mark = document.createElement("span");
    mark.className = "plan-ingredients-mark";
    mark.title = text;
    const icon = document.createElement("i");
    icon.className = "ti ti-carrot";
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "plan-sr-only";
    label.textContent = "、" + text;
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
    if (ingredientsChanged(recipe, plan.ingredient_changes)) link.appendChild(createIngredientsMark("材料を変更"));
    // レシピの人数が0(未設定)のときは、元の人数が無く量を換算できないので人数は出さない
    if (recipe.servings > 0) link.appendChild(createServingsView(recipe, plan));
    const li = document.createElement("li");
    li.className = "plan-panel";
    li.appendChild(link);
    return li;
  }

  // メモのパネルは移る先が無いので、リンクにもボタンにもしない。押しても何も起きない。
  // 材料を設定した(追加が1件以上ある)メモは、本体の右端に材料の印を出す
  function createMemoPanel(memo, changes) {
    const body = document.createElement("span");
    body.className = "plan-panel-body";
    body.title = memo;
    body.appendChild(createThumbPlaceholder("ti-note"));
    const name = document.createElement("span");
    name.className = "plan-name";
    name.textContent = memo;
    body.appendChild(name);
    if (changes.added.length > 0) body.appendChild(createIngredientsMark("材料を設定"));
    const li = document.createElement("li");
    li.className = "plan-panel";
    li.appendChild(body);
    return li;
  }

  // 在庫確認・買い物の目印のパネル。メモと同じく押しても何も起きない
  function createMarkerPanel(kind) {
    const [, iconClass, label] = MARKERS.find(([k]) => k === kind);
    const body = document.createElement("span");
    body.className = "plan-panel-body";
    body.appendChild(createThumbPlaceholder(iconClass));
    const name = document.createElement("span");
    name.className = "plan-name";
    name.textContent = label;
    body.appendChild(name);
    const li = document.createElement("li");
    li.className = "plan-panel plan-marker";
    li.dataset.marker = kind;
    li.appendChild(body);
    return li;
  }

  // レシピが読めた一覧に無い行は出さない(献立と同じ)
  function createPanel(plan) {
    if (plan.marker !== null) return createMarkerPanel(plan.marker);
    if (plan.memo !== null) return createMemoPanel(plan.memo, plan.ingredient_changes);
    const recipe = recipesById.get(plan.recipe_id);
    return recipe ? createRecipePanel(recipe, plan) : null;
  }

  // 朝・昼・夜の帯を、パネル(目印を含む)のある帯だけ並べる。1つも無ければ「献立がありません」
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

  // ---- 前日準備 ----
  // 前日準備は献立とは別に読む(片方の失敗でもう片方まで見えなくならないように)

  let prepTodos = [];
  let prepLoadSeq = 0;
  let prepLoading = true;
  let prepSaving = false;
  let prepToday = null; // チェックの判定に使う今日。今日と明日を決めたときの値
  const prepChecking = new Set(); // チェックを送信中の前日準備のid

  // 最後のチェックが今日のものか(時刻を端末の時刻に直し、朝4時区切りの日付で比べる)
  function isCheckedToday(todo) {
    if (todo.last_checked_at === null || prepToday === null) return false;
    return toIsoDate(summaryToday(new Date(todo.last_checked_at))) === toIsoDate(prepToday);
  }

  function updatePrepCheck(button, todo) {
    const checked = isCheckedToday(todo);
    button.setAttribute("aria-checked", String(checked));
    button.querySelector(".ti").className = "ti " + (checked ? "ti-square-check" : "ti-square");
    if (prepChecking.has(todo.id)) button.setAttribute("aria-disabled", "true");
    else button.removeAttribute("aria-disabled");
  }

  function createPrepCheck(todo) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "prep-check";
    button.setAttribute("role", "checkbox");
    button.dataset.id = todo.id;
    const icon = document.createElement("i");
    icon.className = "ti";
    icon.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.className = "prep-check-text";
    text.textContent = todo.text;
    button.append(icon, text);
    updatePrepCheck(button, todo);
    return button;
  }

  function prepCheckButton(id) {
    return $("prep-list").querySelector('.prep-check[data-id="' + id + '"]');
  }

  async function togglePrepCheck(id) {
    if (prepChecking.has(id)) return;
    $("prep-error").textContent = "";
    // 開いたまま朝4時をまたいでいたら、送らずに今日と明日を決め直す
    if (toIsoDate(summaryToday(new Date())) !== toIsoDate(prepToday)) {
      loadQuickSummary();
      return;
    }
    const index = prepTodos.findIndex((t) => t.id === id);
    if (index < 0) return;
    const before = prepTodos[index].last_checked_at;
    const checked = isCheckedToday(prepTodos[index]);
    // すぐ見た目を変える。外したときの本当の時刻は応答で直す(どちらも今日ではないので見た目は同じ)
    prepTodos[index] = { ...prepTodos[index], last_checked_at: checked ? null : new Date().toISOString() };
    prepChecking.add(id);
    updatePrepCheck(prepCheckButton(id), prepTodos[index]);
    try {
      const todo = await api(checked ? "DELETE" : "POST", "/api/prep-todos/" + id + "/check");
      if (ctx.signal.aborted) return;
      const i = prepTodos.findIndex((t) => t.id === id);
      if (i >= 0) prepTodos[i] = todo;
    } catch (err) {
      if (ctx.signal.aborted) return;
      const i = prepTodos.findIndex((t) => t.id === id);
      if (i >= 0) {
        prepTodos[i] = { ...prepTodos[i], last_checked_at: before };
        $("prep-error").textContent = "チェックを保存できませんでした: " + err.message;
      }
    } finally {
      prepChecking.delete(id);
      const i = prepTodos.findIndex((t) => t.id === id);
      const button = prepCheckButton(id);
      if (i >= 0 && button) updatePrepCheck(button, prepTodos[i]);
    }
  }

  function renderPrepTodos() {
    $("prep-list").replaceChildren(...prepTodos.map((t) => {
      const li = document.createElement("li");
      li.append(createPrepCheck(t));
      return li;
    }));
    $("prep-list").hidden = prepTodos.length === 0;
    $("prep-empty").hidden = prepTodos.length > 0;
  }

  let prepFetching = false; // 前日準備を読み込み中か(失敗後も true のままの prepLoading とは別)
  let prepLoaded = false; // 一度でも読み込めたか

  // refresh=true は画面を移っていない読み直し。読み込めていれば、失敗しても前の一覧を残す
  async function loadPrepTodos(refresh = false) {
    const seq = ++prepLoadSeq;
    const keep = refresh && prepLoaded;
    prepLoading = true;
    prepFetching = true;
    $("prep-edit").disabled = true;
    try {
      const todos = await api("GET", "/api/prep-todos");
      if (seq !== prepLoadSeq) return;
      prepFetching = false;
      prepTodos = todos;
      prepLoaded = true;
      $("prep-error").textContent = "";
      renderPrepTodos();
      prepLoading = false;
      $("prep-edit").disabled = false;
    } catch (err) {
      if (seq !== prepLoadSeq) return;
      prepFetching = false;
      if (keep) {
        // 古い一覧のまま丸ごと置き換えて保存すると別のタブでの変更を消すので、編集は押せないまま。チェックの見た目だけ今日に合わせる
        renderPrepTodos();
      } else {
        prepLoaded = false;
        $("prep-list").hidden = true;
        $("prep-empty").hidden = true;
      }
      $("prep-error").textContent = "前日準備を読み込めませんでした: " + err.message;
    }
  }

  function setupPrepDialog() {
    const dialog = $("prep-dialog");
    const list = $("prep-rows");
    const addButton = $("prep-add");
    const cancel = $("prep-cancel");
    const error = $("prep-dialog-error");
    let initial = "";

    const setDisabled = (disabled) => {
      for (const el of dialog.querySelectorAll("input, button")) el.disabled = disabled;
    };
    // 保存で捨てられる空の行は、未保存の変更の判定から除く
    const snapshot = () => JSON.stringify(Array.from(list.children)
      .map((li) => [li.dataset.id ?? null, li.querySelector(".prep-text").value.trim()])
      .filter(([, text]) => text !== ""));

    const close = () => {
      if (prepSaving) return;
      dialog.close();
      $("prep-edit").focus();
    };

    // 外すボタンと掴む部分の名前は、文のある行は「「文」を外す/動かす」、文の無い行は区別のため「N行目を外す/動かす」にする
    const updateLabels = () => {
      Array.from(list.children).forEach((li, index) => {
        const text = li.querySelector(".prep-text").value.trim();
        for (const [selector, verb] of [[".ingredient-remove", "外す"], [".ingredient-handle", "動かす"]]) {
          const label = text === "" ? (index + 1) + "行目を" + verb : "「" + text + "」を" + verb;
          const button = li.querySelector(selector);
          button.setAttribute("aria-label", label);
          button.title = label;
        }
      });
    };

    const createRow = (id, text) => {
      const li = document.createElement("li");
      li.className = "ingredient-row";
      if (id !== null) li.dataset.id = String(id);
      const input = document.createElement("input");
      input.type = "text";
      input.className = "prep-text";
      input.placeholder = "前日準備";
      input.setAttribute("aria-label", "前日準備");
      input.autocomplete = "off";
      input.enterKeyHint = "next";
      input.value = text;
      input.addEventListener("input", updateLabels);
      input.addEventListener("keydown", onEnter);
      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "icon-only ingredient-handle";
      handle.innerHTML = '<i class="ti ti-grip-vertical" aria-hidden="true"></i>';
      handle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown");
      handle.addEventListener("pointerdown", startDrag);
      handle.addEventListener("keydown", onHandleKey);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "icon-only ingredient-remove";
      remove.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
      remove.addEventListener("click", () => {
        const index = Array.from(list.children).indexOf(li);
        li.remove();
        updateLabels();
        // フォーカスを落とさず、詰めてきた同じ位置の行(末尾なら1つ前、無ければ「前日準備を追加」)へ移す
        const next = list.children[Math.min(index, list.children.length - 1)];
        (next ? next.querySelector(".ingredient-remove") : addButton).focus();
      });
      li.append(handle, input, remove);
      return li;
    };

    const addRow = () => {
      const li = createRow(null, "");
      list.append(li);
      updateLabels();
      return li;
    };

    // 日本語入力の変換を確定するEnterでは移らない。次の行へ移り、最後の行なら行を足す
    function onEnter(e) {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
      e.preventDefault(); // フォームの送信を止める
      const next = e.target.closest("li").nextElementSibling || addRow();
      next.querySelector(".prep-text").focus();
    }

    // 掴む部分のドラッグ(recipe.js の材料欄のドラッグを写している。直すときは見比べる)。
    // ダイアログを開いている間はページのスクロールを止めているので、位置の計算と自動スクロールはダイアログのスクロールで行う
    let drag = null;

    function startDrag(e) {
      if (prepSaving || drag || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      const handle = e.currentTarget;
      const rows = Array.from(list.children);
      const row = handle.closest("li");
      const rects = rows.map((li) => {
        const rect = li.getBoundingClientRect();
        return { top: rect.top + dialog.scrollTop, height: rect.height };
      });
      const index = rows.indexOf(row);
      handle.focus();
      handle.setPointerCapture(e.pointerId);
      drag = {
        handle, rows, row, index, rects, target: index,
        pointerId: e.pointerId,
        shift: rects[index].height + (parseFloat(getComputedStyle(list).rowGap) || 0),
        startY: e.clientY + dialog.scrollTop,
        clientY: e.clientY,
        frame: 0,
      };
      list.classList.add("sorting");
      row.classList.add("dragging");
      handle.addEventListener("pointermove", onDragMove);
      handle.addEventListener("pointerup", onDragUp);
      handle.addEventListener("pointercancel", onDragCancel);
      handle.addEventListener("lostpointercapture", onDragCancel);
      dialog.addEventListener("scroll", updateDrag);
      drag.frame = requestAnimationFrame(autoScrollDrag);
    }

    function onDragMove(e) {
      if (e.pointerId !== drag.pointerId) return;
      drag.clientY = e.clientY;
      updateDrag();
    }

    function onDragUp(e) {
      if (e.pointerId === drag.pointerId) endDrag(true);
    }

    function onDragCancel(e) {
      if (e.pointerId === drag.pointerId) endDrag(false);
    }

    function updateDrag() {
      const d = drag;
      const offset = d.clientY + dialog.scrollTop - d.startY;
      const center = d.rects[d.index].top + d.rects[d.index].height / 2 + offset;
      let target = 0;
      d.rows.forEach((li, j) => {
        if (j !== d.index && d.rects[j].top + d.rects[j].height / 2 < center) target++;
      });
      d.target = target;
      d.rows.forEach((li, j) => {
        if (j === d.index) {
          li.style.transform = "translateY(" + offset + "px)";
        } else if (j < d.index && j >= target) {
          li.style.transform = "translateY(" + d.shift + "px)";
        } else if (j > d.index && j <= target) {
          li.style.transform = "translateY(" + -d.shift + "px)";
        } else {
          li.style.transform = "";
        }
      });
    }

    function autoScrollDrag() {
      const speed = autoScrollSpeed(drag.clientY);
      if (speed !== 0) dialog.scrollBy(0, speed); // scrollイベントがupdateDragを呼ぶ
      drag.frame = requestAnimationFrame(autoScrollDrag);
    }

    // 動きのアニメーションを止めてからtransformを外す(順が逆だと、外す瞬間に行が元の位置へ戻って見える)
    function endDrag(commit) {
      const d = drag;
      cancelAnimationFrame(d.frame);
      dialog.removeEventListener("scroll", updateDrag);
      d.handle.removeEventListener("pointermove", onDragMove);
      d.handle.removeEventListener("pointerup", onDragUp);
      d.handle.removeEventListener("pointercancel", onDragCancel);
      d.handle.removeEventListener("lostpointercapture", onDragCancel);
      if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);
      list.classList.remove("sorting");
      for (const li of d.rows) li.style.transform = "";
      d.row.classList.remove("dragging");
      if (commit && d.target !== d.index) {
        const others = d.rows.filter((li) => li !== d.row);
        list.insertBefore(d.row, others[d.target] || null);
        updateLabels();
      }
      drag = null;
      d.handle.focus();
    }

    function onHandleKey(e) {
      if ((e.key !== "ArrowUp" && e.key !== "ArrowDown") || prepSaving || drag) return;
      e.preventDefault(); // ダイアログのスクロールを止める
      const row = e.currentTarget.closest("li");
      if (e.key === "ArrowUp") {
        if (row.previousElementSibling) list.insertBefore(row, row.previousElementSibling);
        else return;
      } else {
        if (row.nextElementSibling) list.insertBefore(row, row.nextElementSibling.nextElementSibling);
        else return;
      }
      updateLabels();
      e.currentTarget.focus(); // DOMの中で動かすとフォーカスが外れるブラウザがある
    }

    $("prep-edit").addEventListener("click", () => {
      if (prepLoading || prepSaving) return;
      error.textContent = "";
      setDisabled(false);
      const rows = prepTodos.map((t) => createRow(t.id, t.text));
      if (rows.length === 0) rows.push(createRow(null, ""));
      list.replaceChildren(...rows);
      updateLabels();
      initial = snapshot();
      dialog.showModal();
      cancel.focus();
    });
    addButton.addEventListener("click", () => addRow().querySelector(".prep-text").focus());
    cancel.addEventListener("click", close);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });

    $("prep-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (prepSaving) return;
      if (snapshot() === initial) {
        close();
        return;
      }
      prepSaving = true;
      error.textContent = "";
      setDisabled(true);
      try {
        const body = Array.from(list.children, (li) => ({
          id: li.dataset.id === undefined ? null : Number(li.dataset.id),
          text: li.querySelector(".prep-text").value,
        }));
        prepTodos = await api("PUT", "/api/prep-todos", body);
        if (ctx.signal.aborted) return;
        renderPrepTodos();
        prepSaving = false;
        close();
      } catch (err) {
        if (ctx.signal.aborted) return;
        error.textContent = "前日準備を保存できませんでした: " + err.message;
        prepSaving = false;
        setDisabled(false);
        $("prep-save").focus();
      }
    });
  }

  let loading = false;
  let quickLoaded = false; // 献立を一度でも読み込めたか

  // refresh=true は画面を移っていない読み直し。献立を読み込めていれば、失敗しても見出しと中身を前のまま残す
  async function loadQuickSummary(refresh = false) {
    const today = summaryToday(new Date());
    prepToday = today;
    const prepDone = loadPrepTodos(refresh);
    const seq = ++loadSeq;
    loading = true;
    const tomorrow = addDays(today, 1);
    const [recipesRes, plansRes] = await Promise.allSettled([
      api("GET", "/api/recipes"),
      api("GET", "/api/plans?from=" + toIsoDate(today) + "&to=" + toIsoDate(tomorrow)),
    ]);
    if (seq !== loadSeq) return;
    // スケルトンを出している間は、前日準備も届くまで待って一度に入れ替える(後から行が入って明日のエリアがずれないように)
    const skeleton = $("quick-skeleton");
    if (!skeleton.hidden) {
      await prepDone;
      if (seq !== loadSeq) return;
    }
    loading = false;
    skeleton.hidden = true;

    if (plansRes.status === "rejected" || recipesRes.status === "rejected") {
      const reason = plansRes.status === "rejected" ? plansRes.reason : recipesRes.reason;
      if (refresh && quickLoaded) {
        $("quick-error").textContent = "献立を読み込めませんでした: " + reason.message;
        return;
      }
      quickLoaded = false;
      // 前日準備は献立とは別のデータで日付によらないので、前日準備のエリアだけは出す
      for (const id of ["daily-area", "today-area", "tomorrow-area"]) $(id).hidden = true;
      $("prep-area").hidden = false;
      $("quick-error").textContent = "献立を読み込めませんでした: " + reason.message;
      return;
    }
    quickLoaded = true;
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
    $("prep-area").hidden = false;
    $("tomorrow-area").hidden = false;
  }

  setupPageNav($("page-nav"));
  setupMainMenu($("menu-button"), $("main-menu"), "left", ctx.signal);
  setupPrepDialog();
  $("prep-list").addEventListener("click", (e) => {
    const button = e.target.closest(".prep-check");
    if (button) togglePrepCheck(Number(button.dataset.id));
  });
  loadQuickSummary();
  // 戻るでキャッシュから復元されたとき、今日と明日を決め直して読み直す。失敗しても、読み込めていれば前の表示を残す
  ctx.listen(window, "pageshow", (e) => {
    if (e.persisted) loadQuickSummary(true);
  });
  // タブやアプリから戻ったとき、今日と明日を決め直し、献立と前日準備を読み直す
  ctx.listen(document, "visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (loading || prepFetching || prepSaving || prepChecking.size > 0 || centerDialogOpen()) return;
    loadQuickSummary(true);
  });
  // 画面を離れたあとに届いた読み込みの結果で、取り除いた画面を書かない
  ctx.onCleanup(() => {
    loadSeq++;
    prepLoadSeq++;
  });
}
