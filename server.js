const express = require("express");
const path = require("node:path");
const notes = require("./note");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

function validateNote(req, res, next) {
  const { title, content } = req.body || {};

  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "A note title is required." });
  }

  if (title.trim().length > 120) {
    return res.status(400).json({ error: "The title must be 120 characters or fewer." });
  }

  if (typeof content !== "string") {
    return res.status(400).json({ error: "Note content must be text." });
  }

  next();
}

app.get("/api/notes", (req, res, next) => {
  try {
    res.json(notes.listNotes());
  } catch (error) {
    next(error);
  }
});

app.get("/api/notes/:id", (req, res, next) => {
  try {
    const note = notes.getNote(req.params.id);
    if (!note) {
      return res.status(404).json({ error: "Note not found." });
    }

    res.json(note);
  } catch (error) {
    next(error);
  }
});

app.post("/api/notes", validateNote, (req, res, next) => {
  try {
    res.status(201).json(notes.createNote(req.body));
  } catch (error) {
    next(error);
  }
});

app.put("/api/notes/:id", validateNote, (req, res, next) => {
  try {
    const note = notes.updateNote(req.params.id, req.body);
    if (!note) {
      return res.status(404).json({ error: "Note not found." });
    }

    res.json(note);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/notes/:id", (req, res, next) => {
  try {
    if (!notes.deleteNote(req.params.id)) {
      return res.status(404).json({ error: "Note not found." });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({ error: "Something went wrong while handling your request." });
});

app.listen(port, () => {
  console.log(`Notes app is running at http://localhost:${port}`);
});
