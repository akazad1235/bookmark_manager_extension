const titleInput = document.getElementById("titleInput");
const urlInput = document.getElementById("urlInput");
const dateInput = document.getElementById("dateInput");
const categoryInput = document.getElementById("categoryInput");

const saveManualBtn = document.getElementById("saveManual");
const saveCurrentBtn = document.getElementById("saveCurrent");

const searchInput = document.getElementById("searchInput");
const filterDate = document.getElementById("filterDate");
const filterCategory = document.getElementById("filterCategory");
const clearFiltersBtn = document.getElementById("clearFilters");
const sortInput = document.getElementById("sortInput");

const exportBtn = document.getElementById("exportBtn");
const bookmarkList = document.getElementById("bookmarkList");
const bookmarkCount = document.getElementById("bookmarkCount");

const addPageBtn = document.getElementById("addPageBtn");
const listPageBtn = document.getElementById("listPageBtn");
const addPage = document.getElementById("addPage");
const listPage = document.getElementById("listPage");

const searchInput2 = document.getElementById("searchInput2");
const filterDate2 = document.getElementById("filterDate2");
const filterCategory2 = document.getElementById("filterCategory2");
const clearFilters2Btn = document.getElementById("clearFilters2");
const sortInput2 = document.getElementById("sortInput2");
const exportBtn2 = document.getElementById("exportBtn2");
const bookmarkList2 = document.getElementById("bookmarkList2");
const bookmarkCount2 = document.getElementById("bookmarkCount2");

const toast = document.getElementById("toast");

const confirmModal = document.getElementById("confirmModal");
const confirmMessage = document.getElementById("confirmMessage");
const confirmCancel = document.getElementById("confirmCancel");
const confirmOk = document.getElementById("confirmOk");

const editModal = document.getElementById("editModal");
const editTitleInput = document.getElementById("editTitleInput");
const editUrlInput = document.getElementById("editUrlInput");
const editDateInput = document.getElementById("editDateInput");
const editCategoryInput = document.getElementById("editCategoryInput");
const editCancel = document.getElementById("editCancel");
const editSave = document.getElementById("editSave");

let editingBookmarkId = null;

dateInput.value = getTodayDate();

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function generateId() {
  return "bm_" + Date.now() + "_" + Math.random().toString(36).substring(2);
}

function normalizeUrl(url) {
  url = String(url || "").trim();

  if (!url) {
    return "";
  }

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }

  return url;
}

function showToast(message, type) {
  toast.textContent = message;
  toast.style.display = "block";

  if (type === "error") {
    toast.style.background = "#d93025";
  } else if (type === "warning") {
    toast.style.background = "#f29900";
  } else {
    toast.style.background = "#188038";
  }

  setTimeout(function () {
    toast.style.display = "none";
  }, 1800);
}

function showConfirm(message, onOk) {
  confirmMessage.textContent = message;
  confirmModal.style.display = "flex";

  confirmOk.onclick = function () {
    confirmModal.style.display = "none";
    onOk();
  };

  confirmCancel.onclick = function () {
    confirmModal.style.display = "none";
  };
}

function getBookmarks(callback) {
  chrome.storage.local.get(["bookmarks"], function (result) {
    let bookmarks = result.bookmarks || [];

    if (!Array.isArray(bookmarks)) {
      bookmarks = convertOldBookmarksToArray(bookmarks);

      chrome.storage.local.set({ bookmarks }, function () {
        callback(bookmarks);
      });

      return;
    }

    bookmarks = bookmarks.map(function (item) {
      return cleanBookmark(item);
    });

    chrome.storage.local.set({ bookmarks }, function () {
      callback(bookmarks);
    });
  });
}

function cleanBookmark(item) {
  return {
    id: item.id || generateId(),
    title: item.title || "Untitled",
    url: normalizeUrl(item.url || ""),
    visitDate: item.visitDate || getTodayDate(),
    category: item.category || "Other",
    savedAt: item.savedAt || new Date().toLocaleString(),
    createdAt: item.createdAt || Date.now()
  };
}

function convertOldBookmarksToArray(oldBookmarks) {
  const converted = [];

  Object.keys(oldBookmarks).forEach(function (dateKey) {
    const items = oldBookmarks[dateKey];

    if (Array.isArray(items)) {
      items.forEach(function (item) {
        converted.push({
          id: item.id || generateId(),
          title: item.title || "Untitled",
          url: normalizeUrl(item.url || ""),
          visitDate: item.visitDate || dateKey,
          category: item.category || "Other",
          savedAt: item.savedAt || new Date().toLocaleString(),
          createdAt: item.createdAt || Date.now()
        });
      });
    }
  });

  return converted;
}

saveManualBtn.addEventListener("click", function () {
  const title = titleInput.value.trim() || "Untitled";
  const url = urlInput.value.trim();
  const visitDate = dateInput.value;
  const category = categoryInput.value;

  if (!url) {
    showToast("Please enter a URL.", "error");
    return;
  }

  if (!visitDate) {
    showToast("Please select a visit/watch later date.", "error");
    return;
  }

  const bookmark = {
    id: generateId(),
    title: title,
    url: normalizeUrl(url),
    visitDate: visitDate,
    category: category,
    savedAt: new Date().toLocaleString(),
    createdAt: Date.now()
  };

  saveBookmark(bookmark);
});

saveCurrentBtn.addEventListener("click", function () {
  const visitDate = dateInput.value;
  const category = categoryInput.value;

  if (!visitDate) {
    showToast("Please select a visit/watch later date.", "error");
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    const tab = tabs[0];

    if (!tab || !tab.url) {
      showToast("No active tab found.", "error");
      return;
    }

    if (
      tab.url.startsWith("chrome://") ||
      tab.url.startsWith("chrome-extension://") ||
      tab.url.startsWith("edge://") ||
      tab.url.startsWith("about:")
    ) {
      showToast("This page cannot be saved.", "error");
      return;
    }

    const bookmark = {
      id: generateId(),
      title: titleInput.value.trim() || tab.title || "Untitled",
      url: tab.url,
      visitDate: visitDate,
      category: category,
      savedAt: new Date().toLocaleString(),
      createdAt: Date.now()
    };

    saveBookmark(bookmark);
  });
});

function saveBookmark(bookmark) {
  getBookmarks(function (bookmarks) {
    const duplicate = bookmarks.some(function (item) {
      return isSameBookmark(item, bookmark);
    });

    if (duplicate) {
      showToast("This URL is already saved with the same title, date, and category.", "warning");
      return;
    }

    bookmarks.push(bookmark);

    chrome.storage.local.set({ bookmarks: bookmarks }, function () {
      titleInput.value = "";
      urlInput.value = "";
      dateInput.value = getTodayDate();
      categoryInput.value = "Work";

      renderBookmarks();
      renderBookmarks2();

      showToast("Saved successfully.");
    });
  });
}

function isSameBookmark(a, b) {
  return (
    normalizeCompareText(a.title) === normalizeCompareText(b.title) &&
    normalizeCompareUrl(a.url) === normalizeCompareUrl(b.url) &&
    String(a.visitDate || "") === String(b.visitDate || "") &&
    normalizeCompareText(a.category) === normalizeCompareText(b.category)
  );
}

function normalizeCompareText(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeCompareUrl(value) {
  let url = normalizeUrl(value).trim().toLowerCase();

  if (url.endsWith("/")) {
    url = url.slice(0, -1);
  }

  return url;
}

function filterBookmarks(bookmarks, searchValue, dateValue, categoryValue, sortValue) {
  let filteredBookmarks = bookmarks.slice();

  const searchText = String(searchValue || "").toLowerCase().trim();
  const selectedDate = dateValue;
  const selectedCategory = categoryValue;
  const selectedSort = sortValue || "visitDateDesc";

  if (searchText) {
    filteredBookmarks = filteredBookmarks.filter(function (item) {
      const title = String(item.title || "").toLowerCase();
      const url = String(item.url || "").toLowerCase();
      const category = String(item.category || "").toLowerCase();

      return (
        title.includes(searchText) ||
        url.includes(searchText) ||
        category.includes(searchText)
      );
    });
  }

  if (selectedDate) {
    filteredBookmarks = filteredBookmarks.filter(function (item) {
      return String(item.visitDate || "") === selectedDate;
    });
  }

  if (selectedCategory) {
    filteredBookmarks = filteredBookmarks.filter(function (item) {
      return String(item.category || "") === selectedCategory;
    });
  }

  filteredBookmarks.sort(function (a, b) {
    const aDate = String(a.visitDate || "");
    const bDate = String(b.visitDate || "");
    const aCreated = Number(a.createdAt || 0);
    const bCreated = Number(b.createdAt || 0);
    const aTitle = String(a.title || "").toLowerCase();
    const bTitle = String(b.title || "").toLowerCase();
    const aUrl = String(a.url || "").toLowerCase();
    const bUrl = String(b.url || "").toLowerCase();

    if (selectedSort === "visitDateAsc") {
      return aDate.localeCompare(bDate) || bCreated - aCreated;
    }

    if (selectedSort === "visitDateDesc") {
      return bDate.localeCompare(aDate) || bCreated - aCreated;
    }

    if (selectedSort === "savedOldest") {
      return aCreated - bCreated;
    }

    if (selectedSort === "titleAsc") {
      return aTitle.localeCompare(bTitle) || bCreated - aCreated;
    }

    if (selectedSort === "urlAsc") {
      return aUrl.localeCompare(bUrl) || bCreated - aCreated;
    }

    return bCreated - aCreated;
  });

  return filteredBookmarks;
}

function renderBookmarks() {
  getBookmarks(function (bookmarks) {
    const filteredBookmarks = filterBookmarks(
      bookmarks,
      searchInput.value,
      filterDate.value,
      filterCategory.value,
      sortInput.value
    );

    bookmarkCount.textContent =
      "Showing " + filteredBookmarks.length + " of " + bookmarks.length + " saved URLs";

    renderBookmarkList(bookmarkList, filteredBookmarks, false);
  });
}

function renderBookmarks2() {
  getBookmarks(function (bookmarks) {
    const filteredBookmarks = filterBookmarks(
      bookmarks,
      searchInput2.value,
      filterDate2.value,
      filterCategory2.value,
      sortInput2.value
    );

    bookmarkCount2.textContent =
      "Showing " + filteredBookmarks.length + " of " + bookmarks.length + " saved URLs";

    renderBookmarkList(bookmarkList2, filteredBookmarks, true);
  });
}

function renderBookmarkList(container, bookmarks, isSecondList) {
  container.innerHTML = "";

  if (bookmarks.length === 0) {
    container.innerHTML = '<p class="empty">No bookmarks found.</p>';
    return;
  }

  bookmarks.forEach(function (item) {
    const div = document.createElement("div");
    div.className = "bookmark";

    const editClass = isSecondList ? "edit-btn-2" : "edit-btn";
    const deleteClass = isSecondList ? "delete-btn-2" : "delete-btn";

    div.innerHTML = `
      <div class="bookmark-top">
        <div class="bookmark-content">
          <span class="category-pill">${escapeHtml(item.category)}</span>

          <div class="title">${escapeHtml(item.title)}</div>

          <a class="url-text" href="${escapeAttribute(item.url)}" target="_blank" title="${escapeAttribute(item.url)}">
            ${escapeHtml(item.url)}
          </a>

          <div class="meta">
            Visit / Watch Date: ${escapeHtml(item.visitDate)}<br>
            Saved: ${escapeHtml(item.savedAt)}
          </div>
        </div>

        <div class="action-row">
          <button
            class="icon-btn edit ${editClass}"
            data-id="${escapeAttribute(item.id)}"
            type="button"
            title="Edit bookmark"
            aria-label="Edit bookmark"
          >
            ${getEditIcon()}
          </button>

          <button
            class="icon-btn delete ${deleteClass}"
            data-id="${escapeAttribute(item.id)}"
            type="button"
            title="Delete bookmark"
            aria-label="Delete bookmark"
          >
            ${getDeleteIcon()}
          </button>
        </div>
      </div>
    `;

    container.appendChild(div);
  });

  if (isSecondList) {
    addButtonEvents2();
  } else {
    addButtonEvents();
  }
}

function addButtonEvents() {
  document.querySelectorAll(".delete-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      const id = this.getAttribute("data-id");
      deleteBookmark(id);
    });
  });

  document.querySelectorAll(".edit-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      const id = this.getAttribute("data-id");
      editBookmark(id);
    });
  });
}

function addButtonEvents2() {
  document.querySelectorAll(".delete-btn-2").forEach(function (button) {
    button.addEventListener("click", function () {
      const id = this.getAttribute("data-id");
      deleteBookmark(id);
    });
  });

  document.querySelectorAll(".edit-btn-2").forEach(function (button) {
    button.addEventListener("click", function () {
      const id = this.getAttribute("data-id");
      editBookmark(id);
    });
  });
}

function deleteBookmark(id) {
  showConfirm("Delete this bookmark?", function () {
    getBookmarks(function (bookmarks) {
      bookmarks = bookmarks.filter(function (item) {
        return item.id !== id;
      });

      chrome.storage.local.set({ bookmarks: bookmarks }, function () {
        renderBookmarks();
        renderBookmarks2();
        showToast("Deleted successfully.");
      });
    });
  });
}

function editBookmark(id) {
  getBookmarks(function (bookmarks) {
    const bookmark = bookmarks.find(function (item) {
      return item.id === id;
    });

    if (!bookmark) {
      showToast("Bookmark not found.", "error");
      return;
    }

    editingBookmarkId = id;

    editTitleInput.value = bookmark.title || "";
    editUrlInput.value = bookmark.url || "";
    editDateInput.value = bookmark.visitDate || getTodayDate();
    editCategoryInput.value = bookmark.category || "Other";

    editModal.style.display = "flex";
  });
}

editCancel.addEventListener("click", function () {
  editModal.style.display = "none";
  editingBookmarkId = null;
});

editSave.addEventListener("click", function () {
  if (!editingBookmarkId) {
    return;
  }

  getBookmarks(function (bookmarks) {
    const bookmark = bookmarks.find(function (item) {
      return item.id === editingBookmarkId;
    });

    if (!bookmark) {
      showToast("Bookmark not found.", "error");
      editModal.style.display = "none";
      editingBookmarkId = null;
      return;
    }

    if (!editUrlInput.value.trim()) {
      showToast("Please enter a URL.", "error");
      return;
    }

    const updatedBookmark = {
      id: bookmark.id,
      title: editTitleInput.value.trim() || "Untitled",
      url: normalizeUrl(editUrlInput.value),
      visitDate: editDateInput.value || getTodayDate(),
      category: editCategoryInput.value || "Other",
      savedAt: bookmark.savedAt,
      createdAt: bookmark.createdAt
    };

    const duplicate = bookmarks.some(function (item) {
      return item.id !== editingBookmarkId && isSameBookmark(item, updatedBookmark);
    });

    if (duplicate) {
      showToast("Another saved URL already has the same title, URL, date, and category.", "warning");
      return;
    }

    bookmark.title = updatedBookmark.title;
    bookmark.url = updatedBookmark.url;
    bookmark.visitDate = updatedBookmark.visitDate;
    bookmark.category = updatedBookmark.category;

    chrome.storage.local.set({ bookmarks: bookmarks }, function () {
      editModal.style.display = "none";
      editingBookmarkId = null;

      renderBookmarks();
      renderBookmarks2();

      showToast("Updated successfully.");
    });
  });
});

searchInput.addEventListener("input", function () {
  renderBookmarks();
});

filterDate.addEventListener("input", function () {
  renderBookmarks();
});

filterDate.addEventListener("change", function () {
  renderBookmarks();
});

filterCategory.addEventListener("change", function () {
  renderBookmarks();
});

sortInput.addEventListener("change", function () {
  renderBookmarks();
});

clearFiltersBtn.addEventListener("click", function () {
  searchInput.value = "";
  filterDate.value = "";
  filterCategory.value = "";
  sortInput.value = "visitDateDesc";

  renderBookmarks();
});

exportBtn.addEventListener("click", function () {
  exportBookmarks();
});

addPageBtn.addEventListener("click", function () {
  addPageBtn.classList.add("active");
  listPageBtn.classList.remove("active");

  addPage.classList.add("active");
  listPage.classList.remove("active");

  renderBookmarks();
  renderBookmarks2();
});

listPageBtn.addEventListener("click", function () {
  listPageBtn.classList.add("active");
  addPageBtn.classList.remove("active");

  listPage.classList.add("active");
  addPage.classList.remove("active");

  renderBookmarks2();
});

searchInput2.addEventListener("input", function () {
  renderBookmarks2();
});

filterDate2.addEventListener("input", function () {
  renderBookmarks2();
});

filterDate2.addEventListener("change", function () {
  renderBookmarks2();
});

filterCategory2.addEventListener("change", function () {
  renderBookmarks2();
});

sortInput2.addEventListener("change", function () {
  renderBookmarks2();
});

clearFilters2Btn.addEventListener("click", function () {
  searchInput2.value = "";
  filterDate2.value = "";
  filterCategory2.value = "";
  sortInput2.value = "visitDateDesc";

  renderBookmarks2();
});

exportBtn2.addEventListener("click", function () {
  exportBookmarks();
});

function exportBookmarks() {
  getBookmarks(function (bookmarks) {
    const data = JSON.stringify(bookmarks, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const downloadUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "date-wise-bookmarks.json";
    link.click();

    URL.revokeObjectURL(downloadUrl);
    showToast("Export started.");
  });
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, function (char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char];
  });
}

function escapeAttribute(text) {
  return String(text).replace(/"/g, "&quot;");
}

function getEditIcon() {
  return `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 17.25V21h3.75L18.81 9.94l-3.75-3.75L4 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.96 1.96 3.75 3.75 2.13-1.79z"></path>
    </svg>
  `;
}

function getDeleteIcon() {
  return `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM8 9h8v10H8V9zm7.5-5l-1-1h-5l-1 1H5v2h14V4z"></path>
    </svg>
  `;
}

function initialLoad() {
  searchInput.value = "";
  filterDate.value = "";
  filterCategory.value = "";
  sortInput.value = "visitDateDesc";

  searchInput2.value = "";
  filterDate2.value = "";
  filterCategory2.value = "";
  sortInput2.value = "visitDateDesc";

  renderBookmarks();
  renderBookmarks2();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialLoad);
} else {
  initialLoad();
}
