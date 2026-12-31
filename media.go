package main

import (
	"crypto/sha256"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
)

// Formats the system web view cannot be relied on to play. FFmpeg converts them into a cache.
var (
	videoConvert = map[string]bool{".mkv": true, ".avi": true, ".wmv": true, ".flv": true, ".mpg": true, ".mpeg": true, ".m2ts": true, ".3gp": true, ".ogv": true, ".vob": true, ".webm": true}
	audioConvert = map[string]bool{".wma": true, ".aif": true, ".aiff": true, ".ape": true, ".opus": true, ".ogg": true, ".wv": true, ".amr": true, ".ac3": true, ".dts": true, ".mka": true}
	locks        sync.Map
)

func init() {
	for _, set := range []map[string]bool{videoConvert, audioConvert} {
		for ext := range set {
			audioExt[ext] = true
		}
	}
}

func mediaPattern() string {
	var all []string
	for ext := range audioExt {
		all = append(all, "*"+ext)
	}
	return strings.Join(all, ";")
}

// Apps opened from the Dock do not get the Terminal's PATH, so check Homebrew's folders too.
func tool(name string) (string, error) {
	if p, err := exec.LookPath(name); err == nil {
		return p, nil
	}
	for _, dir := range []string{"/opt/homebrew/bin", "/usr/local/bin"} {
		if p, err := exec.LookPath(filepath.Join(dir, name)); err == nil {
			return p, nil
		}
	}
	return "", errors.New("install FFmpeg to play this format")
}

func cachePath(path string) (string, error) {
	info, err := os.Stat(path)
	if err != nil {
		return "", errors.New("the file is missing or has been moved")
	}
	dir, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	ext := ".m4a"
	if videoConvert[strings.ToLower(filepath.Ext(path))] {
		ext = ".mp4"
	}
	sum := sha256.Sum256([]byte(fmt.Sprint(path, info.Size(), info.ModTime().UnixNano())))
	return filepath.Join(dir, "Orutu", fmt.Sprintf("%x%s", sum[:16], ext)), nil
}

// playable returns the converted copy if there is one, otherwise the original.
func playable(path string) string {
	if out, err := cachePath(path); err == nil {
		if _, err := os.Stat(out); err == nil {
			return out
		}
	}
	return path
}

// Prepare converts a file before it is played, if its format needs it.
func (a *App) Prepare(id int64) error {
	var path string
	if err := a.db.QueryRow("SELECT path FROM songs WHERE id=?", id).Scan(&path); err != nil {
		return err
	}
	out, err := cachePath(path)
	if err != nil {
		return err
	}
	ext := strings.ToLower(filepath.Ext(path))
	if !videoConvert[ext] && !audioConvert[ext] {
		return nil
	}
	lock, _ := locks.LoadOrStore(out, &sync.Mutex{})
	lock.(*sync.Mutex).Lock()
	defer lock.(*sync.Mutex).Unlock()
	if _, err := os.Stat(out); err == nil {
		return nil
	}
	ffmpeg, err := tool("ffmpeg")
	if err != nil {
		if ext == ".webm" || ext == ".ogg" || ext == ".opus" {
			return nil // the web view may manage these by itself
		}
		return err
	}
	if err := os.MkdirAll(filepath.Dir(out), 0o700); err != nil {
		return err
	}
	video := []string{"-vn"}
	if videoConvert[ext] {
		video = []string{"-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p"}
		// H.264 can be copied as it is, which is far faster than re-encoding.
		if probe, err := tool("ffprobe"); err == nil {
			info, _ := exec.Command(probe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,pix_fmt", "-of", "csv=p=0", path).Output()
			if strings.TrimSpace(string(info)) == "h264,yuv420p" {
				video = []string{"-c:v", "copy"}
			}
		}
	}
	tmp := out + ".part" + filepath.Ext(out)
	args := append([]string{"-y", "-v", "error", "-i", path}, video...)
	args = append(args, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", tmp)
	if msg, err := exec.Command(ffmpeg, args...).CombinedOutput(); err != nil {
		os.Remove(tmp)
		return fmt.Errorf("conversion failed: %s", strings.TrimSpace(string(msg)))
	}
	return os.Rename(tmp, out)
}

// Remove takes one item out of the library. The file itself stays on disk.
func (a *App) Remove(id int64) error {
	_, err := a.db.Exec("DELETE FROM songs WHERE id=?", id)
	return err
}

func (a *App) ClearLibrary() error {
	_, err := a.db.Exec("DELETE FROM songs")
	return err
}
