package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestImportSkipsDuplicates(t *testing.T) {
	// Point the user config folder at a temporary one, so real data is untouched.
	dir := t.TempDir()
	for _, key := range []string{"HOME", "XDG_CONFIG_HOME", "AppData"} {
		t.Setenv(key, dir)
	}
	app, err := NewApp()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { app.db.Close() })

	path := filepath.Join(dir, "My Song.mp3")
	if err := os.WriteFile(path, []byte("not really audio"), 0o600); err != nil {
		t.Fatal(err)
	}
	var r ImportResult
	app.add(path, &r)
	app.add(path, &r)
	if r.Added != 1 || r.Skipped != 1 || r.Failed != 0 {
		t.Fatalf("unexpected result: %+v", r)
	}
	songs, err := app.Songs()
	if err != nil || len(songs) != 1 || songs[0].Title != "My Song" {
		t.Fatalf("unexpected songs: %+v, %v", songs, err)
	}
}
