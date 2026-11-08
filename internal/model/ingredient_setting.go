package model

// IngredientSetting は材料名ごとの集計の設定。Unitは集計で表示する単位(量の書式)で、nilなら選んでいない。
type IngredientSetting struct {
	Name string  `json:"name"`
	Unit *string `json:"unit"`
}
