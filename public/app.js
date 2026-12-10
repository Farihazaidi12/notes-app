const notesGrid = document.querySelector("#notes-grid");
const emptyState = document.querySelector("#empty-state");
const modal = document.querySelector("#note-modal");
const noteForm = document.querySelector("#note-form");
const titleInput = document.querySelector("#note-title");
const contentInput = document.querySelector("#note-content");
const searchInput = document.querySelector("#search-input");
const toast = document.querySelector("#toast");

let notes = [];
let editingId = null;
let toastTimeout;

const cardAccents = ["#9ab58c", "#d0a47c", "#8da9ad", "#c5a1a1", "#b2a1c5"];

document.querySelector("#current-date").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date()).toUpperCase();

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function relativeDate(value) {
  const ageInHours = (Date.now() - new Date(value).getTime()) / 3_600_000;
  if (ageInHours < 1) return "Just now";
  if (ageInHours < 24) return `${Math.floor(ageInHours)}h ago`;
  if (ageInHours < 48) return "Yesterday";
  return `${Math.floor(ageInHours / 24)}d ago`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || "Something went wrong. Please try again.");
  }

  return response.status === 204 ? null : response.json();
}

function renderNotes() {
  const query = searchInput.value.trim().toLowerCase();
  const visibleNotes = notes.filter((note) =>
    `${note.title}\n${note.content}`.toLowerCase().includes(query)
  );
  const total = notes.length;

  document.querySelector("#note-count").textContent = total;
  document.querySelector("#tab-count").textContent = total;
  notesGrid.innerHTML = visibleNotes.map((note) => {
    const index = notes.indexOf(note) % cardAccents.length;
    const preview = note.content.trim() || "No additional details.";
    return `
      <article class="note-card" data-note-id="${escapeHtml(note.id)}" tabindex="0" style="--card-accent: ${cardAccents[index]}">
        <div class="card-top">
          <span class="note-date">${escapeHtml(formatDate(note.createdAt))}</span>
          <div class="card-actions">
            <button class="icon-button edit-button" type="button" aria-label="Edit ${escapeHtml(note.title)}" title="Edit">✎</button>
            <button class="icon-button delete-button" type="button" aria-label="Delete ${escapeHtml(note.title)}" title="Delete">×</button>
          </div>
        </div>
        <h2>${escapeHtml(note.title)}</h2>
        <p class="note-preview">${escapeHtml(preview)}</p>
        <div class="card-footer">
          <span class="note-tag">Personal</span>
          <span class="note-updated">${escapeHtml(relativeDate(note.updatedAt))}</span>
        </div>
      </article>`;
  }).join("");

  const hasVisibleNotes = visibleNotes.length > 0;
  notesGrid.hidden = !hasVisibleNotes;
  emptyState.hidden = hasVisibleNotes;

  if (!hasVisibleNotes) {
    const searching = Boolean(query);
    document.querySelector("#empty-title").textContent = searching
      ? "No notes found."
      : "Your page is a blank canvas.";
    document.querySelector("#empty-description").textContent = searching
      ? "Try another search, or create a new note."
      : "Start with a thought, a reminder, or anything you want to remember.";
    document.querySelector("#empty-new-button").hidden = searching;
  }
}

async function loadNotes() {
  try {
    notes = await request("/api/notes");
    renderNotes();
  } catch (error) {
    showToast(error.message);
    document.querySelector("#empty-title").textContent = "We couldn't load your notes.";
    document.querySelector("#empty-description").textContent = error.message;
    emptyState.hidden = false;
    notesGrid.hidden = true;
  }
}

function openEditor(note = null) {
  editingId = note ? note.id : null;
  document.querySelector("#dialog-mode").textContent = note ? "EDIT NOTE" : "NEW NOTE";
  document.querySelector("#save-button").innerHTML = note
    ? 'Save changes <span aria-hidden="true">↗</span>'
    : 'Save note <span aria-hidden="true">↗</span>';
  titleInput.value = note ? note.title : "";
  contentInput.value = note ? note.content : "";
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  window.setTimeout(() => titleInput.focus(), 30);
}

function closeEditor() {
  modal.hidden = true;
  document.body.style.overflow = "";
  editingId = null;
}

async function deleteNote(note) {
  if (!window.confirm(`Delete "${note.title}"? This can't be undone.`)) return;

  try {
    await request(`/api/notes/${encodeURIComponent(note.id)}`, { method: "DELETE" });
    notes = notes.filter((item) => item.id !== note.id);
    renderNotes();
    showToast("Note deleted");
  } catch (error) {
    showToast(error.message);
  }
}

document.querySelectorAll("#new-note-button, #heading-new-button, #empty-new-button")
  .forEach((button) => button.addEventListener("click", () => openEditor()));

document.querySelector("#close-modal-button").addEventListener("click", closeEditor);
document.querySelector("#cancel-button").addEventListener("click", closeEditor);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeEditor();
});

noteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const noteData = {
    title: titleInput.value.trim(),
    content: contentInput.value,
  };

  try {
    const savedNote = await request(
      editingId ? `/api/notes/${encodeURIComponent(editingId)}` : "/api/notes",
      {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(noteData),
      }
    );
    if (editingId) {
      notes = notes.map((note) => note.id === savedNote.id ? savedNote : note);
    } else {
      notes = [savedNote, ...notes];
    }
    closeEditor();
    renderNotes();
    showToast(editingId ? "Changes saved" : "Note saved");
  } catch (error) {
    showToast(error.message);
  }
});

notesGrid.addEventListener("click", (event) => {
  const card = event.target.closest(".note-card");
  if (!card) return;
  const note = notes.find((item) => item.id === card.dataset.noteId);
  if (!note) return;

  if (event.target.closest(".delete-button")) {
    deleteNote(note);
  } else {
    openEditor(note);
  }
});

notesGrid.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches(".note-card")) {
    event.preventDefault();
    const note = notes.find((item) => item.id === event.target.dataset.noteId);
    if (note) openEditor(note);
  }
});

searchInput.addEventListener("input", renderNotes);

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
    event.preventDefault();
    openEditor();
  } else if (event.key === "/" && !modal.hidden && document.activeElement === searchInput) {
    event.preventDefault();
    searchInput.focus();
  } else if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  } else if (event.key === "Escape" && !modal.hidden) {
    closeEditor();
  }
});

loadNotes();
