# Muziki
Offline desktop music player (Wails v2, Go, React, SQLite).

Status: first phase. This code has not yet been compiled or tested.

## Run and build
Needs Go 1.23+, Node 18+ and `go install github.com/wailsapp/wails/v2/cmd/wails@v2.9.2`.

    cd frontend && npm install && npm run build && cd ..
    go mod tidy
    wails doctor
    wails dev
    wails build      # run on macOS for .app, on Windows for .exe

If `go mod tidy` asks for a newer Go, upgrade Go.

## Working in this phase
File and folder import, duplicate skipping, library, search, liked songs, playback, seek, volume, shuffle, repeat, shortcuts, equalizer, playback speed, A-B repeat, sleep timer.

## Not built yet
Albums, artists and genres views; playlists; queue panel; history; artwork; metadata editing; lyrics; visualizer; tray; drag and drop; settings; session restore; Tailwind/shadcn/Zustand; tests; icons; DMG, MSI and CI.
# muziki-app
