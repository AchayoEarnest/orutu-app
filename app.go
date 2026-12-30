package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/dhowden/tag"
	"github.com/wailsapp/wails/v2/pkg/runtime"
	_ "modernc.org/sqlite"
)

type Song struct {
	ID     int64  `json:"id"`
	Title  string `json:"title"`
	Artist string `json:"artist"`
	Album  string `json:"album"`
	Liked  bool   `json:"liked"`
	Video  bool   `json:"video"`
}

type ImportResult struct {
	Added   int `json:"added"`
	Skipped int `json:"skipped"`
	Failed  int `json:"failed"`
}

type App struct {
	ctx  context.Context
	db   *sql.DB
	base string
}

var audioExt = map[string]bool{".mp3": true, ".wav": true, ".flac": true, ".ogg": true, ".aac": true, ".m4a": true, ".mp4": true, ".m4v": true, ".mov": true, ".webm": true}

func NewApp() (*App, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}
	dir = filepath.Join(dir, "Orutu")
	if err = os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", filepath.Join(dir, "orutu.db"))
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS songs(
		id INTEGER PRIMARY KEY, path TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
		artist TEXT NOT NULL, album TEXT NOT NULL, liked INTEGER NOT NULL DEFAULT 0)`)
	if err != nil {
		return nil, err
	}
	a := &App{db: db}
	return a, a.serve()
}

// serve streams audio over loopback with Range support, so seeking works.
func (a *App) serve() error {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return err
	}
	key := make([]byte, 16)
	if _, err = rand.Read(key); err != nil {
		return err
	}
	prefix := "/" + hex.EncodeToString(key) + "/"
	a.base = "http://" + l.Addr().String() + prefix
	mux := http.NewServeMux()
	mux.HandleFunc(prefix, func(w http.ResponseWriter, r *http.Request) {
		var path string
		id := strings.TrimPrefix(r.URL.Path, prefix)
		art := strings.HasPrefix(id, "art/")
		id = strings.TrimPrefix(id, "art/")
		if a.db.QueryRow("SELECT path FROM songs WHERE id=?", id).Scan(&path) != nil {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Access-Control-Allow-Origin", "*")
		if art {
			serveArt(w, r, path)
			return
		}
		http.ServeFile(w, r, path)
	})
	go http.Serve(l, mux)
	return nil
}

func (a *App) startup(ctx context.Context) { a.ctx = ctx }
func (a *App) shutdown(context.Context)    { a.db.Close() }
func (a *App) MediaBase() string           { return a.base }

func (a *App) Songs() ([]Song, error) {
	rows, err := a.db.Query("SELECT id,title,artist,album,liked,path FROM songs ORDER BY artist,album,title")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Song{}
	for rows.Next() {
		var s Song
		var p string
		if err = rows.Scan(&s.ID, &s.Title, &s.Artist, &s.Album, &s.Liked, &p); err != nil {
			return nil, err
		}
		switch strings.ToLower(filepath.Ext(p)) {
		case ".mp4", ".m4v", ".mov", ".webm":
			s.Video = true
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (a *App) ToggleLike(id int64) error {
	_, err := a.db.Exec("UPDATE songs SET liked=1-liked WHERE id=?", id)
	return err
}

func (a *App) ImportFiles() (r ImportResult, err error) {
	paths, err := runtime.OpenMultipleFilesDialog(a.ctx, runtime.OpenDialogOptions{
		Title:   "Import music",
		Filters: []runtime.FileFilter{{DisplayName: "Music and video", Pattern: "*.mp3;*.wav;*.flac;*.ogg;*.aac;*.m4a;*.mp4;*.m4v;*.mov;*.webm"}},
	})
	for _, p := range paths {
		a.add(p, &r)
	}
	return r, err
}

func (a *App) ImportFolder() (r ImportResult, err error) {
	dir, err := runtime.OpenDirectoryDialog(a.ctx, runtime.OpenDialogOptions{Title: "Import folder"})
	if err != nil || dir == "" {
		return r, err
	}
	err = filepath.WalkDir(dir, func(p string, d fs.DirEntry, e error) error {
		if e != nil {
			r.Failed++
		} else if !d.IsDir() && audioExt[strings.ToLower(filepath.Ext(p))] {
			a.add(p, &r)
		}
		return nil
	})
	return r, err
}

func or(v, fallback string) string {
	if strings.TrimSpace(v) == "" {
		return fallback
	}
	return v
}

func (a *App) add(path string, r *ImportResult) {
	f, err := os.Open(path)
	if err != nil {
		r.Failed++
		return
	}
	defer f.Close()
	var title, artist, album string
	if m, err := tag.ReadFrom(f); err == nil {
		title, artist, album = m.Title(), m.Artist(), m.Album()
	}
	name := strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))
	res, err := a.db.Exec("INSERT OR IGNORE INTO songs(path,title,artist,album) VALUES(?,?,?,?)",
		path, or(title, name), or(artist, "Unknown artist"), or(album, "Unknown album"))
	if err != nil {
		r.Failed++
	} else if n, _ := res.RowsAffected(); n == 0 {
		r.Skipped++
	} else {
		r.Added++
	}
}

// serveArt sends the embedded cover, or a cover image from the song's folder.
func serveArt(w http.ResponseWriter, r *http.Request, path string) {
	if f, err := os.Open(path); err == nil {
		defer f.Close()
		if m, err := tag.ReadFrom(f); err == nil && m.Picture() != nil {
			w.Header().Set("Content-Type", m.Picture().MIMEType)
			w.Write(m.Picture().Data)
			return
		}
	}
	for _, name := range []string{"cover.jpg", "folder.jpg", "cover.png", "Folder.jpg"} {
		img := filepath.Join(filepath.Dir(path), name)
		if _, err := os.Stat(img); err == nil {
			http.ServeFile(w, r, img)
			return
		}
	}
	http.NotFound(w, r)
}
