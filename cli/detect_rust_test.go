package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDetectRustManifest(t *testing.T) {
	root := t.TempDir()
	member := filepath.Join(root, "crates", "core")
	if err := os.MkdirAll(member, 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(member, "Cargo.toml"), []byte("[package]\nname = \"core\"\n"), 0644); err != nil {
		t.Fatal(err)
	}
	detected, err := Detect(root)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Join(detected.Scopes, ",") != "backend" || strings.Join(detected.Technologies, ",") != "rust" {
		t.Fatalf("%+v", detected)
	}
}
