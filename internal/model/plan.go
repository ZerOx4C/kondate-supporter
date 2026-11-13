package model

// Plan は献立に置いたレシピかメモの1件。レシピの行はMemoがnil、メモの行はRecipeIDがnilで、どちらか一方だけを持つ。
// Dateは"YYYY-MM-DD"で、nilなら全期間で共通の「毎日」か「候補」。
// Mealは"breakfast"・"lunch"・"dinner"・"candidate"のどれかで、毎日ならnil。
// "candidate"は日付がnilの行だけが取り、献立の候補を表す。
// Servingsは献立だけの人数(1〜99)で、nilならレシピの人数に従う。メモの行は常にnil。
// IngredientChangesは献立だけの材料の変更で、メモの行は常に空。
type Plan struct {
	ID                int64                 `json:"id"`
	Date              *string               `json:"date"`
	Meal              *string               `json:"meal"`
	RecipeID          *int64                `json:"recipe_id"`
	Memo              *string               `json:"memo"`
	Servings          *int64                `json:"servings"`
	IngredientChanges PlanIngredientChanges `json:"ingredient_changes"`
}

// PlanIngredientChanges は献立の行の材料の変更。Removedは削除状態にしたレシピの材料、Addedは追加した材料で、
// どちらも無ければ空配列。Removedは名前・番号順、Addedは保存した順。
type PlanIngredientChanges struct {
	Removed []RemovedIngredient `json:"removed"`
	Added   []Ingredient        `json:"added"`
}

// RemovedIngredient は削除状態にしたレシピの材料。Occurrenceは、レシピの材料のうち同じ名前の行の中で
// 並び順の何番目か(0始まり)を表す。レシピにその組が無ければ効かない。
type RemovedIngredient struct {
	Name       string `json:"name"`
	Occurrence int64  `json:"occurrence"`
}
