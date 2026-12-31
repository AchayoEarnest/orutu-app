package main

import (
	"database/sql"
	"os"
	"path/filepath"
	"testing"
)

func TestMigrateKeepsLibraryAndBacksUp(t *testing.T) {
	path := filepath.Join(t.TempDir(), "test.db")
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	db.SetMaxOpenConns(1)
	t.Cleanup(func() { db.Close() })

	// A library made before versioning existed.
	_, err = db.Exec(migrations[0])
	if err == nil {
		_, err = db.Exec("INSERT INTO songs(path,title,artist,album,liked) VALUES('a','A','B','C',1)")
	}
	if err != nil {
		t.Fatal(err)
	}
	if err = migrate(db, path, migrations); err != nil {
		t.Fatal(err)
	}
	if _, err = os.Stat(path + ".v0.bak"); err != nil {
		t.Fatal("no backup:", err)
	}

	// A broken step must change nothing.
	broken := append(append([]string{}, migrations...), "DELETE FROM songs; NOT SQL")
	if migrate(db, path, broken) == nil {
		t.Fatal("expected an error")
	}
	var liked, version int
	if err = db.QueryRow("SELECT count(*) FROM songs WHERE liked=1").Scan(&liked); err != nil {
		t.Fatal(err)
	}
	if err = db.QueryRow("PRAGMA user_version").Scan(&version); err != nil {
		t.Fatal(err)
	}
	if liked != 1 || version != len(migrations) {
		t.Fatalf("liked=%d version=%d", liked, version)
	}
}
