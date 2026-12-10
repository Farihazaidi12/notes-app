# Papertrail Notes

A lightweight notes app built with Node.js and Express. Create, open, edit, delete, and search notes in a clean browser interface. Notes are saved as JSON on the server, so they remain available after restarting the app.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

For development with automatic server restarts:

```bash
npm run dev
```

To use a different port, set the `PORT` environment variable before starting the server.

## Features

- Create and save notes with a title and body
- Open saved notes by selecting a note card
- Edit notes and save changes
- Delete notes with a confirmation prompt
- Search notes by title or content
- Persist notes in `data/notes.json`

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/notes` | List notes, newest edits first |
| `GET` | `/api/notes/:id` | Get one note |
| `POST` | `/api/notes` | Create a note |
| `PUT` | `/api/notes/:id` | Update a note |
| `DELETE` | `/api/notes/:id` | Delete a note |

Create and update requests expect JSON with a non-empty `title` and string `content`:

```json
{
  "title": "A thought",
  "content": "Something worth remembering."
}
```

The `data/notes.json` file is created automatically when the first note is saved.
