# Mindgarden — your second brain

A calm, local-first space to capture ideas, quotes, links, and passing thoughts. Mindgarden runs entirely in your browser: no account, server, or build step required.

## Run it

Open `index.html` in a modern browser, or serve this directory with any static file server:

```bash
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

## Features

- **Quick capture** — jot down an idea from the main page or use the full note editor.
- **Organize** — add topics to notes and create topic filters.
- **Find** — search note titles, content, and topics; sort by newest or oldest.
- **Pin** — keep important thoughts close at hand.
- **Own your data** — notes stay in browser `localStorage`; export and import JSON backups from the sidebar.
- **Keyboard shortcuts** — `⌘/Ctrl + K` to search and `⌘/Ctrl + N` to create a note.
- **Responsive layout** — works on desktop and mobile.

## Data and privacy

Your notes are stored only in the browser profile where you use the app. Clearing browser storage will remove them, so use **Export your notes** regularly to keep a backup. Importing a backup replaces the notes currently stored in that browser. Google Fonts are loaded from Google when an internet connection is available; the app itself has no backend or analytics.

## Tech

Plain HTML, CSS, and JavaScript. No dependencies, build process, or external service needed to save notes.
