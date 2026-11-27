const API_BASE_URL = "https://tp-final-utn-films-backend.onrender.com";

const state = {
  token: localStorage.getItem("utn_films_token") || "",
  userName: localStorage.getItem("utn_films_user") || "",
  films: [],
};

const authSection = document.querySelector("#authSection");
const dashboardSection = document.querySelector("#dashboardSection");
const userControls = document.querySelector("#userControls");
const userGreeting = document.querySelector("#userGreeting");
const logoutBtn = document.querySelector("#logoutBtn");

const tabLogin = document.querySelector("#tabLogin");
const tabRegister = document.querySelector("#tabRegister");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");

const searchTitle = document.querySelector("#searchTitle");
const filterGenre = document.querySelector("#filterGenre");
const clearFiltersBtn = document.querySelector("#clearFiltersBtn");
const openCreateModalBtn = document.querySelector("#openCreateModalBtn");
const filmsGrid = document.querySelector("#filmsGrid");
const filmsStatus = document.querySelector("#filmsStatus");

const filmModal = document.querySelector("#filmModal");
const modalTitle = document.querySelector("#modalTitle");
const closeModalBtn = document.querySelector("#closeModalBtn");
const cancelModalBtn = document.querySelector("#cancelModalBtn");
const filmForm = document.querySelector("#filmForm");
const filmIdInput = document.querySelector("#filmId");
const filmTitleInput = document.querySelector("#filmTitle");
const filmYearInput = document.querySelector("#filmYear");
const filmGenreInput = document.querySelector("#filmGenre");
const filmDirectorInput = document.querySelector("#filmDirector");
const filmPosterInput = document.querySelector("#filmPoster");
const filmSynopsisInput = document.querySelector("#filmSynopsis");

const toast = document.querySelector("#toast");
let toastTimeout;

const showToast = (message, type = "success") => {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toastTimeout = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3500);
};

const getAuthHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${state.token}`,
});

const saveSession = (token, name) => {
  state.token = token;
  state.userName = name;
  localStorage.setItem("utn_films_token", token);
  localStorage.setItem("utn_films_user", name);
};

const clearSession = () => {
  state.token = "";
  state.userName = "";
  state.films = [];
  localStorage.removeItem("utn_films_token");
  localStorage.removeItem("utn_films_user");
  renderView();
};

const renderView = () => {
  if (state.token) {
    authSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    userControls.classList.remove("hidden");
    userGreeting.textContent = state.userName
      ? `Hola, ${state.userName}`
      : "Sesión activa";
    loadFilms();
  } else {
    authSection.classList.remove("hidden");
    dashboardSection.classList.add("hidden");
    userControls.classList.add("hidden");
  }
};

document.querySelectorAll(".toggle-password").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.target);
    const eye = btn.querySelector(".icon-eye");
    const eyeOff = btn.querySelector(".icon-eye-off");
    const isPassword = input.type === "password";

    input.type = isPassword ? "text" : "password";
    eye.classList.toggle("hidden", isPassword);
    eyeOff.classList.toggle("hidden", !isPassword);
  });
});

tabLogin.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");
});

tabRegister.addEventListener("click", () => {
  tabRegister.classList.add("active");
  tabLogin.classList.remove("active");
  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.querySelector("#loginEmail").value.trim();
  const password = document.querySelector("#loginPassword").value;

  try {
    const res = await fetch(`${API_BASE_URL}/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const result = await res.json();

    if (!res.ok) {
      throw new Error(
        result.message || result.error || "Error al iniciar sesión",
      );
    }

    const token = result.data?.token || result.token;
    const name =
      result.data?.user?.name || result.user?.name || email.split("@")[0];

    saveSession(token, name);
    loginForm.reset();
    showToast("Sesión iniciada correctamente");
    renderView();
  } catch (error) {
    showToast(error.message, "error");
  }
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.querySelector("#registerName").value.trim();
  const email = document.querySelector("#registerEmail").value.trim();
  const password = document.querySelector("#registerPassword").value;

  try {
    const res = await fetch(`${API_BASE_URL}/users/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const result = await res.json();

    if (!res.ok) {
      const detail = Array.isArray(result.details)
        ? result.details[0]?.message
        : null;
      throw new Error(
        detail ||
          result.message ||
          result.error ||
          "No se pudo completar el registro",
      );
    }

    registerForm.reset();
    tabLogin.click();
    document.querySelector("#loginEmail").value = email;
    showToast("Cuenta creada. Ahora podés iniciar sesión.");
  } catch (error) {
    showToast(error.message, "error");
  }
});

logoutBtn.addEventListener("click", () => {
  clearSession();
  showToast("Sesión cerrada");
});

const extractFilmsList = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result.data)) return result.data;
  if (Array.isArray(result.data?.films)) return result.data.films;
  if (Array.isArray(result.films)) return result.films;
  return [];
};

const loadFilms = async () => {
  const titleQuery = searchTitle.value.trim();
  const genreQuery = filterGenre.value;

  const params = new URLSearchParams();
  if (titleQuery) params.append("title", titleQuery);
  if (genreQuery) params.append("genre", genreQuery);

  const endpoint = params.toString()
    ? `${API_BASE_URL}/films/search?${params.toString()}`
    : `${API_BASE_URL}/films`;

  filmsStatus.textContent = "Cargando películas...";
  filmsStatus.classList.remove("hidden");
  filmsGrid.innerHTML = "";

  try {
    const res = await fetch(endpoint, { headers: getAuthHeaders() });

    if (res.status === 401) {
      clearSession();
      showToast("Tu sesión expiró. Volvé a ingresar.", "error");
      return;
    }

    const result = await res.json();

    if (!res.ok) {
      throw new Error(
        result.message || result.error || "Error al obtener las películas",
      );
    }

    const films = extractFilmsList(result);
    state.films = films;
    renderFilms(films);
  } catch (error) {
    filmsStatus.textContent = error.message;
    showToast(error.message, "error");
  }
};

const renderFilms = (films) => {
  filmsGrid.innerHTML = "";

  if (!films.length) {
    filmsStatus.textContent = "No se encontraron películas para mostrar.";
    filmsStatus.classList.remove("hidden");
    return;
  }

  filmsStatus.classList.add("hidden");

  films.forEach((film) => {
    const card = document.createElement("article");
    card.className = "film-card";

    const posterHtml = film.posterUrl
      ? `<img src="${film.posterUrl}" alt="${film.title}" class="film-poster" onerror="this.outerHTML='<div class=\\'film-poster-placeholder\\'>${film.title}</div>'">`
      : `<div class="film-poster-placeholder">${film.title}</div>`;

    card.innerHTML = `
      ${posterHtml}
      <div class="film-body">
        <div class="film-meta">
          <span class="badge-genre">${film.genre}</span>
          <span class="film-year">${film.year}</span>
        </div>
        <h3 class="film-title">${film.title}</h3>
        <p class="film-director">${film.director ? `Dir. ${film.director}` : "Director sin especificar"}</p>
        <p class="film-synopsis">${film.synopsis || "Sin sinopsis registrada."}</p>
        <div class="film-actions">
          <button type="button" class="btn btn-secondary btn-sm edit-btn" data-id="${film._id}">Editar</button>
          <button type="button" class="btn btn-danger btn-sm delete-btn" data-id="${film._id}">Eliminar</button>
        </div>
      </div>
    `;

    filmsGrid.appendChild(card);
  });
};

let searchDebounce;
searchTitle.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadFilms, 300);
});

filterGenre.addEventListener("change", loadFilms);

clearFiltersBtn.addEventListener("click", () => {
  searchTitle.value = "";
  filterGenre.value = "";
  loadFilms();
});

const openCreateModal = () => {
  filmForm.reset();
  filmIdInput.value = "";
  modalTitle.textContent = "Nueva película";
  filmModal.classList.remove("hidden");
};

const openEditModal = (film) => {
  filmIdInput.value = film._id;
  filmTitleInput.value = film.title || "";
  filmYearInput.value = film.year || "";
  filmGenreInput.value = (film.genre || "").toLowerCase();
  filmDirectorInput.value = film.director || "";
  filmPosterInput.value = film.posterUrl || "";
  filmSynopsisInput.value = film.synopsis || "";
  modalTitle.textContent = "Editar película";
  filmModal.classList.remove("hidden");
};

const closeModal = () => {
  filmModal.classList.add("hidden");
};

openCreateModalBtn.addEventListener("click", openCreateModal);
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

filmModal.addEventListener("click", (e) => {
  if (e.target === filmModal) closeModal();
});

filmForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = filmIdInput.value;
  const payload = {
    title: filmTitleInput.value.trim(),
    year: Number(filmYearInput.value),
    genre: filmGenreInput.value,
  };

  const director = filmDirectorInput.value.trim();
  const posterUrl = filmPosterInput.value.trim();
  const synopsis = filmSynopsisInput.value.trim();

  if (director) payload.director = director;
  if (posterUrl) payload.posterUrl = posterUrl;
  if (synopsis) payload.synopsis = synopsis;

  const isEditing = Boolean(id);
  const url = isEditing
    ? `${API_BASE_URL}/films/${id}`
    : `${API_BASE_URL}/films`;
  const method = isEditing ? "PATCH" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });

    const result = await res.json();

    if (!res.ok) {
      const detail = Array.isArray(result.details)
        ? result.details[0]?.message
        : null;
      throw new Error(
        detail ||
          result.message ||
          result.error ||
          "No se pudo guardar la película",
      );
    }

    closeModal();
    showToast(
      isEditing ? "Película actualizada" : "Película creada correctamente",
    );
    loadFilms();
  } catch (error) {
    showToast(error.message, "error");
  }
});

filmsGrid.addEventListener("click", async (e) => {
  const editBtn = e.target.closest(".edit-btn");
  const deleteBtn = e.target.closest(".delete-btn");

  if (editBtn) {
    const film = state.films.find((item) => item._id === editBtn.dataset.id);
    if (film) openEditModal(film);
  }

  if (deleteBtn) {
    const id = deleteBtn.dataset.id;
    if (!confirm("¿Seguro que querés eliminar esta película?")) return;

    try {
      const res = await fetch(`${API_BASE_URL}/films/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const result = await res.json();

      if (!res.ok) {
        throw new Error(
          result.message || result.error || "No se pudo eliminar la película",
        );
      }

      showToast("Película eliminada");
      loadFilms();
    } catch (error) {
      showToast(error.message, "error");
    }
  }
});

renderView();
