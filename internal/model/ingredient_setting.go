package model

// IngredientSetting は材料名ごとの集計の設定。Unitは集計で表示する単位(量の書式)で、nilなら選んでいない。
// SortOrderは集計の表示順で、小さいほど上。設定の行が無い材料も0とみなす。
// Hiddenは集計で非表示にするか。設定の行が無い材料はfalseとみなす。
type IngredientSetting struct {
	Name      string  `json:"name"`
	Unit      *string `json:"unit"`
	SortOrder int     `json:"sort_order"`
	Hidden    bool    `json:"hidden"`
}

// IngredientSortOrder は材料名ごとの集計の表示順の保存1件分。
type IngredientSortOrder struct {
	Name      string `json:"name"`
	SortOrder int    `json:"sort_order"`
}
