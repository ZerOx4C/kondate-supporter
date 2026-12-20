// 献立の行の編集の部品。編集ボタンのポップアップと、そこから開く人数・材料・メモのダイアログ。献立と集計の画面(pages/plans.js・pages/summary.js)が import する ES module。
// ダイアログの要素はこのファイルのJSが作り、画面の要素(options.root)の中に置く(見た目は base.css)。状態は setupPlanEdit を呼ぶたびに作る閉じた変数だけに持ち、
// 要素は options.root の中から探すので、同じ文書で画面を作り直しても前の画面の部品とぶつからない。部品はパネルのDOMではなく、献立に置いた1件のJSON(APIの応答の形)と
// レシピ(メモならnull)を受けて開き、保存・削除の結果をコールバックで画面へ返す。画面の要素IDと画面の状態は参照しない

// レシピの材料それぞれの、同じ名前の中で並び順の何番目か(0始まり。数の無い行も数える)。
// 材料のダイアログと献立の材料の印で使う。数え方は pages/summary.js・pages/recipe.js・pages/quick-summary.js とそろえる(変えるときは4か所を直す)
export function occurrencesOf(ingredients) {
  const seen = new Map();
  return ingredients.map((i) => {
    const n = seen.get(i.name) ?? 0;
    seen.set(i.name, n + 1);
    return n;
  });
}

// 材料変更のダイアログでレシピの材料の量を出す文字列。詳細(?plan_id=)の閲覧表示と同じ規則にする
// (直すときは pages/recipe.js の planScale・scaleQuantity・renderViewIngredients も直す)。
// 献立の人数がレシピと違い、レシピの人数が0より大きいときだけ「献立の人数÷レシピの人数」倍にして小数第1位に丸める
function planAmountText(format, quantity, recipeServings, planServings) {
  const changed = planServings !== null && recipeServings > 0 && planServings !== recipeServings;
  const scaled = quantity !== null && changed ? quantity * planServings / recipeServings : quantity;
  return formatAmount(format, quantityText(scaled, changed));
}

// 部品を作り、ダイアログの要素を options.root の末尾に足す。options:
// - root: ダイアログを置く画面の要素(SPAの ctx.root)。画面を離れると要素ごと取り除かれる
// - signal: 画面を離れると中断される AbortSignal(ctx.signal)。中断の後に送信が終わっても、画面へのコールバックは呼ばない
// - canOperate(): 画面が今操作を受け付けるか(読み込み中・保存中・ドラッグ中でないか)。編集ボタンを押したときとポップアップの項目を押したときに見る
// - setBusy(busy): 部品が送信を始める(true)・終える(false)ときに呼ぶ。画面の保存中の状態に使う
// - onSaved(plan): 人数・材料・メモの保存が成功したとき、応答の1件を渡す。ダイアログを閉じる前に呼ぶ
// - onAdded(plan): メモの追加が成功したとき、応答の1件を渡す(openMemoAdd を使う画面だけ)。ダイアログを閉じる前に呼ぶ
// - onDeleting(plan): 「削除する」で送る直前に呼ぶ(無くてよい)。フォーカスはこの中で移す
// - onDeleted(id): 外すのが成功したとき
// - onDeleteFailed(plan, err): 外すのに失敗したとき
// - memoFallbackFocus: メモのダイアログを閉じるとき、開いたボタンが無くなっていたらフォーカスを移す要素(無くてよい)
// 戻り値の open(plan, recipe, opener) でポップアップを開き、openMemoAdd(opener) でメモを追加するダイアログを開く。
// opener は開いたボタンで、閉じたときにフォーカスを戻す
export function setupPlanEdit(options) {
  const root = options.root;
  const signal = options.signal;
  // 画面の要素の中から探す(文書全体の getElementById は使わない)
  const $ = (id) => root.querySelector("#" + id);
  const create = (html) => {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    const dialog = template.content.firstElementChild;
    root.appendChild(dialog);
    return dialog;
  };
  const save = '<i class="ti ti-device-floppy" aria-hidden="true"></i>保存';

  create(`
<dialog id="memo-dialog" aria-labelledby="memo-dialog-title">
  <form id="memo-form" class="dialog-inner">
    <h2 id="memo-dialog-title">メモを追加</h2>
    <p class="error" id="memo-error"></p>
    <input type="text" id="memo-input" placeholder="メモ" aria-label="メモ" autocomplete="off" enterkeyhint="done">
    <div class="actions">
      <button type="submit" id="memo-save" class="primary">${save}</button>
      <button type="button" id="memo-cancel">キャンセル</button>
    </div>
  </form>
</dialog>`);
  create(`
<dialog id="servings-dialog" aria-labelledby="servings-dialog-title">
  <form id="servings-form" class="dialog-inner">
    <h2 id="servings-dialog-title">献立の人数</h2>
    <p id="servings-recipe"></p>
    <p class="error" id="servings-error"></p>
    <div class="servings-stepper">
      <button type="button" id="servings-minus" class="icon-only" aria-label="1人減らす" title="1人減らす"><i class="ti ti-minus" aria-hidden="true"></i></button>
      <input type="text" id="servings-input" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="人数">
      <button type="button" id="servings-plus" class="icon-only" aria-label="1人増やす" title="1人増やす"><i class="ti ti-plus" aria-hidden="true"></i></button>
    </div>
    <div class="actions">
      <button type="submit" id="servings-save" class="primary">${save}</button>
      <button type="button" id="servings-reset">戻す</button>
      <button type="button" id="servings-cancel">キャンセル</button>
    </div>
  </form>
</dialog>`);
  create(`
<dialog id="ingredients-dialog" aria-labelledby="ingredients-dialog-title">
  <form id="ingredients-form" class="dialog-inner">
    <h2 id="ingredients-dialog-title">献立の材料</h2>
    <p class="error" id="ingredients-error"></p>
    <ul id="ingredients-recipe" class="ingredient-rows" aria-label="レシピの材料"></ul>
    <ul id="ingredients-added" class="ingredient-rows" aria-label="追加する材料"></ul>
    <button type="button" id="ingredients-add" class="ingredient-add"><i class="ti ti-plus" aria-hidden="true"></i>材料を追加</button>
    <datalist id="ingredient-name-options"></datalist>
    <div class="actions">
      <button type="submit" id="ingredients-save" class="primary">${save}</button>
      <button type="button" id="ingredients-cancel">キャンセル</button>
    </div>
  </form>
</dialog>`);
  create(`
<dialog id="plan-edit-dialog">
  <div class="dialog-inner plan-edit-actions">
    <button type="button" id="plan-edit-delete" class="danger"><i class="ti ti-trash" aria-hidden="true"></i>削除する</button>
    <button type="button" id="plan-edit-servings"><i class="ti ti-user" aria-hidden="true"></i>人数を変更する</button>
    <button type="button" id="plan-edit-ingredients"><i class="ti ti-carrot" aria-hidden="true"></i>材料を変更する</button>
    <button type="button" id="plan-edit-memo"><i class="ti ti-note" aria-hidden="true"></i>メモを変更する</button>
    <button type="button" id="plan-edit-memo-ingredients"><i class="ti ti-carrot" aria-hidden="true"></i>材料を設定する</button>
    <button type="button" id="plan-edit-cancel">キャンセル</button>
  </div>
</dialog>`);

  // 部品の送信中か。送信中はダイアログを閉じない
  let busy = false;
  const setBusy = (value) => {
    busy = value;
    options.setBusy(value);
  };
  const focusOpener = (opener) => {
    if (opener && opener.isConnected) opener.focus();
  };

  const memoDialog = setupMemoDialog();
  const servingsDialog = setupServingsDialog();
  const ingredientsDialog = setupIngredientsDialog();
  const editDialog = setupEditDialog();
  return {
    open: editDialog.open,
    openMemoAdd: (opener) => {
      if (!busy && options.canOperate()) memoDialog.open(null, opener);
    },
  };

  // 追加と書き換えで共用するメモのダイアログ。保存の結果を待ってから閉じ、失敗したら理由を出して入力を残す。
  // 送信中は閉じない。入力欄とキャンセルの無効化は開くたびに解き、保存ボタンはsyncSaveで決める。open は、追加ならnull、書き換えなら献立の1件を渡して開く
  function setupMemoDialog() {
    const dialog = $("memo-dialog");
    const input = $("memo-input");
    const saveButton = $("memo-save");
    const cancel = $("memo-cancel");
    const error = $("memo-error");

    const syncSave = () => {
      saveButton.disabled = input.value.trim() === "";
    };
    // 書き換え中の献立の1件。追加のときはnull
    let editing = null;
    let opener = null;
    const close = () => {
      if (busy) return;
      dialog.close();
      if (opener && opener.isConnected) opener.focus();
      else options.memoFallbackFocus?.focus();
    };

    const open = (plan, button) => {
      editing = plan;
      opener = button;
      $("memo-dialog-title").textContent = plan ? "メモを編集" : "メモを追加";
      input.value = plan ? plan.memo : "";
      error.textContent = "";
      input.disabled = false;
      cancel.disabled = false;
      syncSave();
      dialog.showModal();
      input.focus();
      if (plan) input.setSelectionRange(input.value.length, input.value.length);
    };

    input.addEventListener("input", syncSave);
    cancel.addEventListener("click", close);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    onOutsideTap(dialog, close);

    $("memo-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy || input.value.trim() === "") return;
      // 文が変わらない書き換えは送らずに閉じる
      if (editing && input.value.trim() === editing.memo) {
        close();
        return;
      }
      setBusy(true);
      error.textContent = "";
      input.disabled = true;
      saveButton.disabled = true;
      cancel.disabled = true;
      try {
        const res = editing
          ? await api("PUT", "/api/plans/" + editing.id + "/memo", { memo: input.value })
          : await api("POST", "/api/plans", { date: null, meal: "candidate", memo: input.value, index: 0 });
        if (signal.aborted) return;
        if (editing) options.onSaved(res);
        else options.onAdded(res);
        setBusy(false);
        close();
      } catch (err) {
        if (signal.aborted) return;
        error.textContent = "メモを" + (editing ? "保存" : "追加") + "できませんでした: " + err.message;
        input.disabled = false;
        cancel.disabled = false;
        syncSave();
        input.focus();
      } finally {
        if (busy) setBusy(false);
      }
    });
    return { open };
  }

  // 献立だけの人数を変えるダイアログ。保存の結果を待ってから閉じ、失敗したら理由を出して入力を残す。送信中は閉じない。
  // レシピと同じ人数の保存と「戻す」は、レシピに従う印のnullを送る。人数が変わらない保存は送らずに閉じる
  function setupServingsDialog() {
    const dialog = $("servings-dialog");
    const input = $("servings-input");
    const minus = $("servings-minus");
    const plus = $("servings-plus");
    const saveButton = $("servings-save");
    const reset = $("servings-reset");
    const cancel = $("servings-cancel");
    const error = $("servings-error");
    const controls = [input, minus, plus, saveButton, reset, cancel];
    let target = null;
    let recipeServings = 0;
    let opener = null;

    // 入力が0より大きく99以下の、小数第1位までの数ならその数、そうでなければ今の人数
    const base = () => {
      const n = servingsInputValue(input.value);
      const valid = typeof n === "number" && n > 0 && n <= 99 && Math.round(n * 10) / 10 === n;
      return valid ? n : target.servings ?? recipeServings;
    };
    // 「+」「-」は1ずつ増減させる。1増減すると範囲(0より大きく99以下)を出るときは押せなくする
    const stepped = (delta) => Math.round((base() + delta) * 10) / 10;
    const syncButtons = () => {
      saveButton.disabled = input.value.trim() === "";
      minus.disabled = stepped(-1) <= 0;
      plus.disabled = stepped(1) > 99;
    };
    const close = () => {
      if (busy) return;
      dialog.close();
      focusOpener(opener);
    };

    const open = (plan, recipe, button) => {
      target = plan;
      recipeServings = recipe.servings;
      opener = button;
      $("servings-recipe").textContent = "レシピは" + recipeServings + "人分";
      input.value = String(plan.servings ?? recipeServings);
      error.textContent = "";
      for (const c of controls) c.disabled = false;
      reset.disabled = plan.servings === null;
      syncButtons();
      dialog.showModal();
      input.focus();
      input.select();
    };

    const send = async (value) => {
      setBusy(true);
      error.textContent = "";
      for (const c of controls) c.disabled = true;
      try {
        const res = await api("PUT", "/api/plans/" + target.id + "/servings", { servings: value });
        if (signal.aborted) return;
        options.onSaved(res);
        setBusy(false);
        close();
      } catch (err) {
        if (signal.aborted) return;
        error.textContent = "人数を保存できませんでした: " + err.message;
        for (const c of controls) c.disabled = false;
        reset.disabled = target.servings === null;
        syncButtons();
        input.focus();
      } finally {
        if (busy) setBusy(false);
      }
    };

    const step = (delta) => {
      const next = stepped(delta);
      if (next <= 0 || next > 99) return;
      input.value = String(next);
      syncButtons();
    };
    minus.addEventListener("click", () => step(-1));
    plus.addEventListener("click", () => step(1));
    input.addEventListener("input", syncButtons);
    cancel.addEventListener("click", close);
    reset.addEventListener("click", () => {
      if (!busy) send(null);
    });
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    onOutsideTap(dialog, close);

    $("servings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const entered = servingsInputValue(input.value);
      if (busy || entered === "") return;
      const value = entered === recipeServings ? null : entered;
      if (value === target.servings) {
        close();
        return;
      }
      send(value);
    });
    return { open };
  }

  // 献立だけの材料を変えるダイアログ。レシピの材料は書き換えられない行で並べ、削除ボタンで削除状態を切り替える。
  // 足す材料は別のパネルに入力欄の行で並べる。メモで開いたときはレシピの材料の区画を出さず、削除状態は空で送る。保存の結果を待ってから閉じ、失敗したら理由を出して入力を残す。
  // 外側のタップでは閉じず、キャンセルとEscは確認なしで破棄する。送信中は閉じない。変わっていない保存は送らずに閉じる
  function setupIngredientsDialog() {
    const dialog = $("ingredients-dialog");
    const recipeList = $("ingredients-recipe");
    const addedList = $("ingredients-added");
    const addButton = $("ingredients-add");
    const saveButton = $("ingredients-save");
    const cancel = $("ingredients-cancel");
    const error = $("ingredients-error");
    let target = null;
    let opener = null;
    let initial = "";

    const setDisabled = (disabled) => {
      for (const el of dialog.querySelectorAll("input, button")) el.disabled = disabled;
    };
    const removedPairs = () => Array.from(recipeList.children)
      .filter((li) => li.querySelector(".ingredient-remove").getAttribute("aria-pressed") === "true")
      .map((li) => ({ name: li.dataset.name, occurrence: Number(li.dataset.occurrence) }));
    // 画面の順の追加分。どれも空の行も含める(サーバーの「材料N行目」を画面の行と合わせるため)
    const addedRows = () => Array.from(addedList.children, (li) => ({
      name: li.querySelector(".ingredient-name").value,
      amount: li.querySelector(".ingredient-amount").value,
      reference_amount: li.querySelector(".ingredient-reference").value,
    }));
    const isEmptyRow = (r) => r.name.trim() === "" && r.amount.trim() === "" && r.reference_amount.trim() === "";
    const snapshot = () => JSON.stringify([
      removedPairs().map((r) => r.name + "\u0000" + r.occurrence),
      addedRows().filter((r) => !isEmptyRow(r)).map((r) => [r.name.trim(), r.amount.trim(), r.reference_amount.trim()]),
    ]);

    const close = () => {
      if (busy) return;
      dialog.close();
      focusOpener(opener);
    };

    const createRecipeRow = (i, occurrence, removed, recipe, planServings) => {
      const li = document.createElement("li");
      li.className = "ingredient-row";
      li.dataset.name = i.name;
      li.dataset.occurrence = String(occurrence);
      const name = document.createElement("span");
      name.className = "ingredient-name";
      name.textContent = i.name;
      const amount = document.createElement("span");
      amount.className = "ingredient-amount";
      amount.textContent = planAmountText(i.format, i.quantity, recipe.servings, planServings);
      const reference = document.createElement("span");
      reference.className = "ingredient-reference";
      reference.textContent = i.reference_format === "" ? "" : planAmountText(i.reference_format, i.reference_quantity, recipe.servings, planServings);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "icon-only ingredient-remove";
      button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
      button.title = "「" + i.name + "」を削除";
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", String(removed));
      button.addEventListener("click", () => {
        button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
      });
      li.append(name, amount, reference, button);
      return li;
    };

    const updateAddedLabels = () => {
      Array.from(addedList.children).forEach((li, index) => {
        const name = li.querySelector(".ingredient-name").value.trim();
        const button = li.querySelector(".ingredient-remove");
        button.title = name === "" ? (index + 1) + "行目の材料を外す" : "「" + name + "」を外す";
        button.setAttribute("aria-label", button.title);
      });
    };

    const addAddedRow = (name = "", amount = "", reference = "") => {
      const li = document.createElement("li");
      li.className = "ingredient-row";
      const field = (cls, placeholder, label, value) => {
        const input = document.createElement("input");
        input.type = "text";
        input.className = cls;
        input.placeholder = placeholder;
        input.setAttribute("aria-label", label);
        input.autocomplete = "off";
        input.enterKeyHint = "next";
        input.value = value;
        input.addEventListener("keydown", onEnter);
        return input;
      };
      const nameInput = field("ingredient-name", "材料", "材料の名前", name);
      nameInput.setAttribute("list", "ingredient-name-options");
      nameInput.addEventListener("input", updateAddedLabels);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "icon-only ingredient-remove";
      button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
      button.addEventListener("click", () => {
        const index = Array.from(addedList.children).indexOf(li);
        li.remove();
        updateAddedLabels();
        const next = addedList.children[Math.min(index, addedList.children.length - 1)];
        (next ? next.querySelector(".ingredient-remove") : addButton).focus();
      });
      li.append(nameInput, field("ingredient-amount", "量", "量", amount), field("ingredient-reference", "参考量", "参考量", reference), button);
      addedList.append(li);
      updateAddedLabels();
      return li;
    };

    // 日本語入力の変換を確定するEnterでは移らない。名前→量→参考量→次の行の名前へ移り、最後の行なら行を足す
    function onEnter(e) {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
      e.preventDefault(); // フォームの送信を止める
      const li = e.target.closest("li");
      if (e.target.classList.contains("ingredient-name")) {
        li.querySelector(".ingredient-amount").focus();
      } else if (e.target.classList.contains("ingredient-amount")) {
        li.querySelector(".ingredient-reference").focus();
      } else if (li.nextElementSibling) {
        li.nextElementSibling.querySelector(".ingredient-name").focus();
      } else {
        addAddedRow().querySelector(".ingredient-name").focus();
      }
    }

    // recipe はレシピの行ならそのレシピ、メモの行ならnull
    const open = (plan, recipe, button) => {
      target = plan;
      opener = button;
      const changes = plan.ingredient_changes;
      error.textContent = "";
      setDisabled(false);
      recipeList.hidden = recipe === null;
      recipeList.replaceChildren();
      if (recipe !== null) {
        const occurrences = occurrencesOf(recipe.ingredients);
        recipeList.replaceChildren(...recipe.ingredients.map((i, index) => {
          const occurrence = occurrences[index];
          const removed = changes.removed.some((r) => r.name === i.name && r.occurrence === occurrence);
          return createRecipeRow(i, occurrence, removed, recipe, plan.servings);
        }));
      }
      addedList.replaceChildren();
      for (const i of changes.added) {
        addAddedRow(i.name, formatAmount(i.format, i.quantity), formatAmount(i.reference_format, i.reference_quantity));
      }
      initial = snapshot();
      dialog.showModal();
      cancel.focus();
      // 候補は入力の補助なので、取れなくても手で打てばよく、失敗は無視する
      api("GET", "/api/ingredient-names").then((names) => {
        $("ingredient-name-options").replaceChildren(...names.map((name) => {
          const option = document.createElement("option");
          option.value = name;
          return option;
        }));
      }, () => {});
    };

    addButton.addEventListener("click", () => addAddedRow().querySelector(".ingredient-name").focus());
    cancel.addEventListener("click", close);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });

    $("ingredients-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      if (snapshot() === initial) {
        close();
        return;
      }
      setBusy(true);
      error.textContent = "";
      setDisabled(true);
      try {
        const res = await api("PUT", "/api/plans/" + target.id + "/ingredient-changes", {
          removed: removedPairs(),
          added: addedRows(),
        });
        if (signal.aborted) return;
        options.onSaved(res);
        setBusy(false);
        close();
      } catch (err) {
        if (signal.aborted) return;
        error.textContent = "材料を保存できませんでした: " + err.message;
        setDisabled(false);
        saveButton.focus();
      } finally {
        if (busy) setBusy(false);
      }
    });
    return { open };
  }

  // 編集ボタンのポップアップ。見出しは無く、読み上げ名は開くたびに「「名前」を編集」にする。開いたときは何も起きない「キャンセル」にフォーカスを置く。
  // 項目を押すと、まずポップアップを閉じる。開いている間に開いたボタンが消えていたり、画面が操作を受け付けなかったりしたら何もしない
  function setupEditDialog() {
    const dialog = $("plan-edit-dialog");
    const del = $("plan-edit-delete");
    const servings = $("plan-edit-servings");
    const ingredients = $("plan-edit-ingredients");
    const memo = $("plan-edit-memo");
    const memoIngredients = $("plan-edit-memo-ingredients");
    const cancel = $("plan-edit-cancel");
    let target = null;
    let targetRecipe = null;
    let opener = null;

    const closeOnly = () => {
      dialog.close();
      focusOpener(opener);
    };
    // 項目を押したとき。閉じた上で、まだ操作できるときだけtrueを返す
    const take = () => {
      dialog.close();
      if (!opener.isConnected || busy || !options.canOperate()) {
        focusOpener(opener);
        return false;
      }
      return true;
    };

    // recipe はレシピの行ならそのレシピ、メモの行ならnull
    const open = (plan, recipe, button) => {
      if (busy || !options.canOperate()) return;
      target = plan;
      targetRecipe = recipe;
      opener = button;
      const isMemo = recipe === null;
      dialog.setAttribute("aria-label", "「" + (isMemo ? plan.memo : recipe.name) + "」を編集");
      servings.hidden = isMemo || recipe.servings <= 0;
      ingredients.hidden = isMemo;
      memo.hidden = !isMemo;
      memoIngredients.hidden = !isMemo;
      dialog.showModal();
      cancel.focus();
    };

    // 確認を出さずに外す。失敗の出し方は画面が決める
    del.addEventListener("click", async () => {
      if (!take()) return;
      const plan = target;
      options.onDeleting?.(plan);
      setBusy(true);
      try {
        await api("DELETE", "/api/plans/" + plan.id);
      } catch (err) {
        setBusy(false);
        if (signal.aborted) return;
        options.onDeleteFailed(plan, err);
        return;
      }
      setBusy(false);
      if (signal.aborted) return;
      options.onDeleted(plan.id);
    });
    servings.addEventListener("click", () => {
      if (take()) servingsDialog.open(target, targetRecipe, opener);
    });
    ingredients.addEventListener("click", () => {
      if (take()) ingredientsDialog.open(target, targetRecipe, opener);
    });
    memo.addEventListener("click", () => {
      if (take()) memoDialog.open(target, opener);
    });
    memoIngredients.addEventListener("click", () => {
      if (take()) ingredientsDialog.open(target, null, opener);
    });
    cancel.addEventListener("click", closeOnly);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeOnly();
    });
    onOutsideTap(dialog, closeOnly);
    return { open };
  }
}
