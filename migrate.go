package main

import (
	"database/sql"
	"errors"
	"fmt"
	"io/fs"
	"os"
)

// Each entry upgrades the database by one version. Add new ones at the end and never edit old ones.
var migrations = []string{
	`CREATE TABLE IF NOT EXISTS songs(
		id INTEGER PRIMARY KEY, path TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
		artist TEXT NOT NULL, album TEXT NOT NULL, liked INTEGER NOT NULL DEFAULT 0)`,
}

// migrate backs up an existing library, then applies each missing step in its own transaction.
func migrate(db *sql.DB, path string, steps []string) error {
	var version, tables int
	if err := db.QueryRow("PRAGMA user_version").Scan(&version); err != nil {
		return err
	}
	if version >= len(steps) {
		return nil
	}
	if err := db.QueryRow("SELECT count(*) FROM sqlite_master WHERE type='table'").Scan(&tables); err != nil {
		return err
	}
	if tables > 0 {
		backup := fmt.Sprintf("%s.v%d.bak", path, version)
		if _, err := os.Stat(backup); errors.Is(err, fs.ErrNotExist) {
			if _, err := db.Exec("VACUUM INTO ?", backup); err != nil {
				return fmt.Errorf("backup: %w", err)
			}
		}
	}
	for i := version; i < len(steps); i++ {
		tx, err := db.Begin()
		if err != nil {
			return err
		}
		if _, err = tx.Exec(steps[i]); err == nil {
			_, err = tx.Exec(fmt.Sprintf("PRAGMA user_version = %d", i+1))
		}
		if err != nil {
			tx.Rollback()
			return fmt.Errorf("migration %d: %w", i+1, err)
		}
		if err = tx.Commit(); err != nil {
			return err
		}
	}
	return nil
}
