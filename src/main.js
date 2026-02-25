const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const favoritesListEl = document.getElementById("favoritesList");

let searchResults = [];
let favorites = loadFavorites();

renderFavorites();

searchForm.addEventListener("submit", onSearchSubmit);
resultsEl.addEventListener("click", onResultsClick);
favoritesListEl.addEventListener("click", onFavoritesClick);

async function onSearchSubmit(event) {
    event.preventDefault();

    const query = searchInput.value.trim();

    if (!query) {
        setStatus("Введите запрос");
        resultsEl.innerHTML = "";
        return;
    }

    setStatus("Loading...");
    resultsEl.innerHTML = "";

    try {
        const response = await fetch('https://openlibrary.org/search.json?q=' + encodeURIComponent(query));

        if (!response.ok) {
            throw new Error("API response was not ok");
        }

        const data = await response.json();
        const docs = data.docs || [];

        if (docs.length === 0) {
            searchResults = [];
            renderResults();
            setStatus("Ничего не найдено");
            return;
        }

        searchResults = docs.slice(0, 20).map(mapBook);
        renderResults();
        setStatus(`Найдено: ${searchResults.length}`);
    } catch (error) {
        console.error(error);
        setStatus("Ошибка сети");
        resultsEl.innerHTML = "";
    }
}

function onResultsClick(event) {
    const button = event.target.closest("button[data-action='add']");
    if (!button) return;

    const bookId = button.dataset.id;
    const book = searchResults.find((item) => item.id === bookId);

    if (!book) return;

    const alreadyExists = favorites.some((item) => item.id === book.id);
    if (alreadyExists) return;

    favorites.push(book);
    saveFavorites(favorites);
    renderFavorites();
    renderResults();
}

function onFavoritesClick(event) {
    const button = event.target.closest("button[data-action='remove']");
    if (!button) return;

    const bookId = button.dataset.id;
    favorites = favorites.filter((item) => item.id !== bookId);

    saveFavorites(favorites);
    renderFavorites();
    renderResults();
}

function mapBook(doc) {
    const id =
        doc.key ||
        `${doc.title || "no-title"}-${(doc.author_name || []).join(",")}-${doc.first_publish_year || ""}`;

    return {
        id,
        title: doc.title || "Без названия",
        authors:
            Array.isArray(doc.author_name) && doc.author_name.length > 0
                ? doc.author_name.join(", ")
                : "Автор неизвестен",
        year: doc.first_publish_year || "—",
        coverId: doc.cover_i || null,
    };
}

function getCoverUrl(coverId) {
    if (!coverId) return "";
    return `https://covers.openlibrary.org/b/id/${coverId}.jpg`;
}

function renderResults() {
    if (searchResults.length === 0) {
        resultsEl.innerHTML = "";
        return;
    }

    resultsEl.innerHTML = searchResults
        .map((book) => {
            const isFavorite = favorites.some((fav) => fav.id === book.id);

            return `
        <article class="book-card">
          ${book.coverId
                ? `<img class="book-cover" src="${getCoverUrl(book.coverId)}" alt="${book.title}">`
                : `<div class="no-cover">Нет обложки</div>`}

          <h3 class="book-title">${book.title}</h3>
          <p class="book-meta"><strong>Автор:</strong> ${book.authors}</p>
          <p class="book-meta"><strong>Год:</strong> ${book.year}</p>

          <button
            type="button"
            data-action="add"
            data-id="${book.id}"
            ${isFavorite ? "disabled" : ""}
          >
            ${isFavorite ? "Уже в избранном" : "В избранное"}
          </button>
        </article>
      `;
        })
        .join("");
}

function renderFavorites() {
    if (favorites.length === 0) {
        favoritesListEl.innerHTML = `<p class="empty-text">Список пуст</p>`;
        return;
    }

    favoritesListEl.innerHTML = favorites
        .map((book) => {
            return `
        <div class="favorite-item">
          ${
                book.coverId
                    ? `<img src="${getCoverUrl(book.coverId)}" alt="${book.title}">`
                    : `<div class="small-no-cover">Нет обложки</div>`
            }

          <div>
            <p class="favorite-title">${book.title}</p>
            <p class="favorite-meta">${book.authors}</p>
          </div>

          <button type="button" data-action="remove" data-id="${book.id}">
            Удалить
          </button>
        </div>
      `;
        })
        .join("");
}

function setStatus(text) {
    statusEl.textContent = text;
}

function loadFavorites() {
    try {
        const raw = localStorage.getItem('favoriteBooks');
        if (!raw) return [];

        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return parsed;
    } catch (error) {
        console.error(error);
        return [];
    }
}

function saveFavorites(data) {
    localStorage.setItem('favoriteBooks', JSON.stringify(data));
}