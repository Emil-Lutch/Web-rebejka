const STORAGE_KEY = 'cinema_booking_v1';
const API_URL = 'https://api.tvmaze.com/shows?page=0';
const POST_URL = 'https://jsonplaceholder.typicode.com/posts';
const MAX_SEATS = 5;
const TOTAL_SEATS = 24;

let movies = [];
let state = loadState();

const searchInput = document.getElementById('searchInput');
const genreSelect = document.getElementById('genreSelect');
const sortSelect = document.getElementById('sortSelect');
const reloadBtn = document.getElementById('reloadBtn');
const statusText = document.getElementById('statusText');
const moviesList = document.getElementById('moviesList');
const selectedMovieEl = document.getElementById('selectedMovie');
const sessionSelect = document.getElementById('sessionSelect');
const seatsGrid = document.getElementById('seatsGrid');
const seatsCount = document.getElementById('seatsCount');
const totalPriceEl = document.getElementById('totalPrice');
const bookingForm = document.getElementById('bookingForm');
const nameInput = document.getElementById('nameInput');
const emailInput = document.getElementById('emailInput');
const submitBtn = document.getElementById('submitBtn');
const formMessage = document.getElementById('formMessage');

// 1. Получение и первичная обработка данных с API
async function fetchMovies() {
  statusText.textContent = 'Загрузка афиши...';
  reloadBtn.disabled = true;

  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error('Ошибка сервера: ' + response.status);
    }

    const rawData = await response.json();
    movies = rawData.slice(0, 20).map((item) => {
      const rating = item.rating && item.rating.average ? item.rating.average : 7.0;
      const basePrice = rating >= 8 ? 400 : 300;
      return {
        id: item.id,
        title: item.name || 'Без названия',
        genres: Array.isArray(item.genres) ? item.genres : [],
        rating: rating,
        price: basePrice,
        image: item.image ? item.image.medium : ''
      };
    });

    statusText.textContent = '';
    renderMovies();
    renderBookingPanel();
  } catch (error) {
    statusText.textContent = 'Не удалось загрузить афишу: ' + error.message;
  } finally {
    reloadBtn.disabled = false;
  }
}

// 4. Алгоритмы фильтрации, сортировки и расчётов
function getFilteredMovies() {
  const query = searchInput.value.trim().toLowerCase();
  const genre = genreSelect.value;
  const sortBy = sortSelect.value;

  const filtered = movies.filter((movie) => {
    const matchesTitle = movie.title.toLowerCase().includes(query);
    const matchesGenre = genre === 'all' || movie.genres.includes(genre);
    return matchesTitle && matchesGenre;
  });

  filtered.sort((a, b) => {
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    if (sortBy === 'price') return a.price - b.price;
    return b.rating - a.rating;
  });

  return filtered;
}

function getSelectedMovie() {
  return movies.find((m) => m.id === state.movieId) || null;
}

function calculateTotalPrice() {
  const movie = getSelectedMovie();
  if (!movie || state.seats.length === 0) return 0;

  const sessionBonus = (state.session === '19:00' || state.session === '22:00') ? 50 : 0;
  return state.seats.length * (movie.price + sessionBonus);
}

// 2. Динамическое формирование интерфейса
function renderMovies() {
  const list = getFilteredMovies();
  moviesList.innerHTML = '';

  if (list.length === 0) {
    moviesList.innerHTML = '<p>Фильмы не найдены.</p>';
    return;
  }

  for (const movie of list) {
    const card = document.createElement('article');
    card.className = 'card';
    if (movie.id === state.movieId) {
      card.classList.add('active');
    }

    const img = document.createElement('img');
    img.src = movie.image;
    img.alt = movie.title;

    const title = document.createElement('h3');
    title.textContent = movie.title;

    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = `Рейтинг: ${movie.rating} | ${movie.price} ₽`;

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = movie.id === state.movieId ? 'Выбран' : 'Выбрать';
    button.addEventListener('click', () => selectMovie(movie.id));

    card.append(img, title, meta, button);
    moviesList.appendChild(card);
  }
}

function renderSeats() {
  seatsGrid.innerHTML = '';

  for (let i = 1; i <= TOTAL_SEATS; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seat';
    btn.textContent = String(i);

    if (state.seats.includes(i)) {
      btn.classList.add('selected');
    }

    btn.addEventListener('click', () => toggleSeat(i));
    seatsGrid.appendChild(btn);
  }
}

function renderBookingPanel() {
  const movie = getSelectedMovie();
  selectedMovieEl.textContent = movie
    ? `${movie.title} (${movie.price} ₽)`
    : 'Выберите фильм из афиши';

  sessionSelect.value = state.session;
  seatsCount.textContent = String(state.seats.length);
  totalPriceEl.textContent = String(calculateTotalPrice());
  renderSeats();
}

// 6. Сохранение и восстановление через localStorage
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    formMessage.textContent = 'Не удалось сохранить выбор локально.';
  }
}

function loadState() {
  const defaultState = { movieId: null, session: '12:00', seats: [] };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaultState;
    const parsed = JSON.parse(saved);
    return {
      movieId: parsed.movieId || null,
      session: parsed.session || '12:00',
      seats: Array.isArray(parsed.seats) ? parsed.seats : []
    };
  } catch (error) {
    return defaultState;
  }
}

// 3. Пользовательское взаимодействие и ограничения
function selectMovie(movieId) {
  state.movieId = movieId;
  formMessage.textContent = '';
  saveState();
  renderMovies();
  renderBookingPanel();
}

function toggleSeat(seatNumber) {
  const index = state.seats.indexOf(seatNumber);

  if (index !== -1) {
    state.seats.splice(index, 1);
    formMessage.textContent = '';
  } else {
    if (state.seats.length >= MAX_SEATS) {
      formMessage.textContent = `Ограничение: максимум ${MAX_SEATS} мест за одну бронь.`;
      return;
    }
    state.seats.push(seatNumber);
    state.seats.sort((a, b) => a - b);
    formMessage.textContent = '';
  }

  saveState();
  renderBookingPanel();
}

// 5. Отправка данных на сервер, асинхронность и обработка ошибок
bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const movie = getSelectedMovie();
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();

  if (!movie) {
    formMessage.textContent = 'Сначала выберите фильм.';
    return;
  }
  if (state.seats.length === 0) {
    formMessage.textContent = 'Выберите хотя бы одно место.';
    return;
  }
  if (name.length < 2) {
    formMessage.textContent = 'Введите имя (минимум 2 символа).';
    return;
  }
  if (!email.includes('@')) {
    formMessage.textContent = 'Введите корректный email.';
    return;
  }

  submitBtn.disabled = true;
  formMessage.textContent = 'Отправка брони...';

  try {
    const payload = {
      movie: movie.title,
      session: state.session,
      seats: state.seats,
      totalPrice: calculateTotalPrice(),
      customerName: name,
      email: email
    };

    const response = await fetch(POST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error('Код ответа ' + response.status);
    }

    const result = await response.json();
    formMessage.textContent = `Бронь оформлена! Номер заказа: ${result.id}`;

    state.seats = [];
    saveState();
    renderBookingPanel();
    bookingForm.reset();
  } catch (error) {
    formMessage.textContent = 'Ошибка при бронировании: ' + error.message;
  } finally {
    submitBtn.disabled = false;
  }
});

searchInput.addEventListener('input', renderMovies);
genreSelect.addEventListener('change', renderMovies);
sortSelect.addEventListener('change', renderMovies);
sessionSelect.addEventListener('change', () => {
  state.session = sessionSelect.value;
  saveState();
  renderBookingPanel();
});
reloadBtn.addEventListener('click', fetchMovies);

renderBookingPanel();
fetchMovies();
