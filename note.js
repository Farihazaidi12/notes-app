const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const dataDirectory = path.join(__dirname, "data");
const dataFile = path.join(dataDirectory, "notes.json");

function readNotes() {
  fs.mkdirSync(dataDirectory, { recursive: true });

  if (!fs.existsSync(dataFile)) {
    return [];
  }

  const contents = fs.readFileSync(dataFile, "utf8");
  const notes = JSON.parse(contents);

  if (!Array.isArray(notes)) {
    throw new Error("The notes data file must contain an array.");
  }

  return notes;
}

function writeNotes(notes) {
  fs.mkdirSync(dataDirectory, { recursive: true });
  fs.writeFileSync(dataFile, `${JSON.stringify(notes, null, 2)}\n`, "utf8");
}

function listNotes() {
  return readNotes().sort((first, second) =>
    second.updatedAt.localeCompare(first.updatedAt)
  );
}

function getNote(id) {
  return readNotes().find((note) => note.id === id) || null;
}

function createNote({ title, content }) {
  const now = new Date().toISOString();
  const note = {
    id: randomUUID(),
    title: title.trim(),
    content,
    createdAt: now,
    updatedAt: now,
  };

  const notes = readNotes();
  notes.push(note);
  writeNotes(notes);

  return note;
}

function updateNote(id, { title, content }) {
  const notes = readNotes();
  const note = notes.find((item) => item.id === id);

  if (!note) {
    return null;
  }

  note.title = title.trim();
  note.content = content;
  note.updatedAt = new Date().toISOString();
  writeNotes(notes);

  return note;
}

function deleteNote(id) {
  const notes = readNotes();
  const remainingNotes = notes.filter((note) => note.id !== id);

  if (remainingNotes.length === notes.length) {
    return false;
  }

  writeNotes(remainingNotes);
  return true;
}

module.exports = {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
};
