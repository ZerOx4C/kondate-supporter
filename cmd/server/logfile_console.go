//go:build !windowsgui

package main

// setupLogOutput は何もしない。make run・preview・Dockerは標準エラー(コンソール)へ出す。
func setupLogOutput(dbPath string) {}
