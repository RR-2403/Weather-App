const state = {
  unit: "C", // 'C' or 'F'
  data: null,
  location: null,
  particles: [],
  animFrame: null,
};

// ---- WMO Weather Code Mapping ----
const WMO = {
  0: { label: "Clear Sky", icon: "☀️", class: "sunny" },
  1: { label: "Mainly Clear", icon: "🌤️", class: "sunny" },
  2: { label: "Partly Cloudy", icon: "⛅", class: "cloudy" },
  3: { label: "Overcast", icon: "☁️", class: "cloudy" },
  45: { label: "Foggy", icon: "🌫️", class: "foggy" },
  48: { label: "Icy Fog", icon: "🌫️", class: "foggy" },
  51: { label: "Light Drizzle", icon: "🌦️", class: "rainy" },
  53: { label: "Drizzle", icon: "🌦️", class: "rainy" },
  55: { label: "Heavy Drizzle", icon: "🌧️", class: "rainy" },
  61: { label: "Slight Rain", icon: "🌧️", class: "rainy" },
  63: { label: "Moderate Rain", icon: "🌧️", class: "rainy" },
  65: { label: "Heavy Rain", icon: "🌧️", class: "rainy" },
  71: { label: "Slight Snow", icon: "🌨️", class: "snowy" },
  73: { label: "Moderate Snow", icon: "❄️", class: "snowy" },
  75: { label: "Heavy Snow", icon: "❄️", class: "snowy" },
  77: { label: "Snow Grains", icon: "🌨️", class: "snowy" },
  80: { label: "Slight Showers", icon: "🌦️", class: "rainy" },
  81: { label: "Rain Showers", icon: "🌧️", class: "rainy" },
  82: { label: "Violent Showers", icon: "⛈️", class: "stormy" },
  85: { label: "Snow Showers", icon: "🌨️", class: "snowy" },
  86: { label: "Heavy Snow Shower", icon: "❄️", class: "snowy" },
  95: { label: "Thunderstorm", icon: "⛈️", class: "stormy" },
  96: { label: "Thunderstorm + Hail", icon: "⛈️", class: "stormy" },
  99: { label: "Heavy Thunderstorm", icon: "🌩️", class: "stormy" },
};

function getWMO(code) {
  return WMO[code] || { label: "Unknown", icon: "🌡️", class: "cloudy" };
}

// ---- Temperature Conversion ----
function toDisplay(c) {
  if (state.unit === "F") return Math.round((c * 9) / 5 + 32);
  return Math.round(c);
}
function unitLabel() {
  return state.unit === "F" ? "°F" : "°C";
}

// ---- DOM Refs ----
const $ = (id) => document.getElementById(id);
const cityInput = $("cityInput");
const searchBtn = $("searchBtn");
const locationBtn = $("locationBtn");
const loadingEl = $("loadingState");
const errorEl = $("errorState");
const errorMsg = $("errorMsg");
const mainEl = $("mainContent");
const splashEl = $("splashState");
const timeEl = $("currentTime");

// ---- Clock ----
function updateClock() {
  const now = new Date();
  timeEl.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
setInterval(updateClock, 1000);
updateClock();

// ---- UI State Switchers ----
function showLoading() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  mainEl.classList.add("hidden");
  splashEl.classList.add("hidden");
}
function showError(msg) {
  loadingEl.classList.add("hidden");
  errorEl.classList.remove("hidden");
  mainEl.classList.add("hidden");
  splashEl.classList.add("hidden");
  errorMsg.textContent = msg;
}
function showMain() {
  loadingEl.classList.add("hidden");
  errorEl.classList.add("hidden");
  mainEl.classList.remove("hidden");
  splashEl.classList.add("hidden");
}

// ---- Geocoding via Nominatim ----
async function geocode(cityName) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cityName)}&format=json&limit=1`;
  const res = await fetch(url, { headers: { "Accept-Language": "en" } });
  if (!res.ok) throw new Error("Geocoding failed");
  const data = await res.json();
  if (!data.length) throw new Error(`City "${cityName}" not found.`);
  return {
    lat: parseFloat(data[0].lat),
    lon: parseFloat(data[0].lon),
    city: data[0].display_name.split(",")[0].trim(),
    country: data[0].display_name.split(",").slice(-1)[0].trim(),
    full: data[0].display_name,
  };
}

// ---- Reverse Geocode ----
async function reverseGeocode(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
  const res = await fetch(url, { headers: { "Accept-Language": "en" } });
  if (!res.ok) throw new Error("Reverse geocoding failed");
  const data = await res.json();
  const addr = data.address || {};
  return {
    lat,
    lon,
    city: addr.city || addr.town || addr.village || addr.county || "Unknown",
    country: addr.country || "",
    full: data.display_name,
  };
}

// ---- Fetch Weather (Open-Meteo) ----
async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "precipitation",
      "cloud_cover",
      "surface_pressure",
      "visibility",
      "uv_index",
      "is_day",
    ].join(","),
    hourly: [
      "temperature_2m",
      "weather_code",
      "precipitation_probability",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "sunrise",
      "sunset",
      "precipitation_probability_max",
    ].join(","),
    timezone: "auto",
    forecast_days: 7,
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error("Weather fetch failed");
  return res.json();
}

// ---- Wind Direction Label ----
function windDirLabel(deg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

// ---- Format Time ----
function fmtTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function fmtDay(iso) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString([], { weekday: "long" });
}
function isToday(iso) {
  const d = new Date(iso + "T12:00:00");
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

// ---- Render UI ----
function render() {
  const { data, location } = state;
  if (!data || !location) return;

  const cur = data.current;
  const wmo = getWMO(cur.weather_code);

  // Set weather theme class
  document.body.className = `weather-${wmo.class}`;

  // Location
  $("cityName").textContent = location.city;
  $("countryName").textContent = location.country;

  // Temperature
  $("tempValue").textContent = `${toDisplay(cur.temperature_2m)}${unitLabel()}`;
  $("feelsLike").textContent =
    `${toDisplay(cur.apparent_temperature)}${unitLabel()}`;

  // Description & icon
  $("weatherDesc").textContent = wmo.label;
  $("heroIcon").textContent = wmo.icon;

  // Stats
  $("humidity").textContent = `${cur.relative_humidity_2m}%`;
  $("windSpeed").textContent = `${Math.round(cur.wind_speed_10m)} km/h`;
  $("uvIndex").textContent = cur.uv_index ?? "—";
  $("precipitation").textContent = `${cur.precipitation} mm`;

  const sunrise = data.daily.sunrise[0];
  const sunset = data.daily.sunset[0];
  $("sunrise").textContent = fmtTime(sunrise);
  $("sunset").textContent = fmtTime(sunset);

  // Info bar
  $("windDir").textContent =
    `${windDirLabel(cur.wind_direction_10m)} (${cur.wind_direction_10m}°)`;
  $("visibility").textContent = `${(cur.visibility / 1000).toFixed(1)} km`;
  $("pressure").textContent = `${cur.surface_pressure} hPa`;
  $("cloudCover").textContent = `${cur.cloud_cover}%`;

  // Hourly forecast (next 24 hours)
  renderHourly(data);

  // Daily forecast
  renderDaily(data);

  // Particles
  startParticles(wmo.class);

  showMain();
}

function renderHourly(data) {
  const container = $("hourlyContainer");
  container.innerHTML = "";
  const now = new Date();
  const nowHour = now.getHours();
  const times = data.hourly.time;
  const temps = data.hourly.temperature_2m;
  const codes = data.hourly.weather_code;
  const precip = data.hourly.precipitation_probability;

  // Find starting index
  let startIdx = times.findIndex((t) => {
    const d = new Date(t);
    return d >= now;
  });
  if (startIdx < 0) startIdx = 0;

  for (let i = startIdx; i < Math.min(startIdx + 25, times.length); i++) {
    const t = new Date(times[i]);
    const isNow = i === startIdx;
    const card = document.createElement("div");
    card.className = `hourly-card${isNow ? " active" : ""}`;
    const wmo = getWMO(codes[i]);
    card.innerHTML = `
      <span class="hourly-time">${isNow ? "Now" : t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      <span class="hourly-icon">${wmo.icon}</span>
      <span class="hourly-temp">${toDisplay(temps[i])}${unitLabel()}</span>
      ${precip[i] > 0 ? `<span class="hourly-precip">${precip[i]}%💧</span>` : ""}
    `;
    container.appendChild(card);
  }
}

function renderDaily(data) {
  const container = $("dailyContainer");
  container.innerHTML = "";
  const days = data.daily.time;
  const codes = data.daily.weather_code;
  const maxT = data.daily.temperature_2m_max;
  const minT = data.daily.temperature_2m_min;
  const precip = data.daily.precipitation_probability_max;

  // Find global min/max for bar scaling
  const globalMax = Math.max(...maxT);
  const globalMin = Math.min(...minT);
  const range = globalMax - globalMin || 1;

  days.forEach((day, i) => {
    const wmo = getWMO(codes[i]);
    const barWidth = (((maxT[i] - globalMin) / range) * 100).toFixed(0);
    const row = document.createElement("div");
    row.className = "daily-row";
    row.innerHTML = `
      <span class="daily-day${isToday(day) ? " today" : ""}">${isToday(day) ? "Today" : fmtDay(day)}</span>
      <span class="daily-icon">${wmo.icon}</span>
      <div class="temp-bar-wrap">
        <div class="temp-bar-bg">
          <div class="temp-bar-fill" style="width: ${barWidth}%"></div>
        </div>
      </div>
      <div class="daily-temps">
        <span class="daily-high">${toDisplay(maxT[i])}°</span>
        <span class="daily-low">${toDisplay(minT[i])}°</span>
      </div>
      <span class="daily-precip">${precip[i]}%💧</span>
    `;
    container.appendChild(row);
  });
}

// ---- Canvas Background ----
const canvas = $("bgCanvas");
const ctx = canvas.getContext("2d");
let stars = [];

function initCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  stars = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.2 + 0.2,
    a: Math.random(),
    speed: Math.random() * 0.003 + 0.001,
    phase: Math.random() * Math.PI * 2,
  }));
}

function drawBackground() {
  const w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Deep space gradient
  const grad = ctx.createRadialGradient(w * 0.5, 0, 0, w * 0.5, h, h);
  grad.addColorStop(0, "#111827");
  grad.addColorStop(0.5, "#080c14");
  grad.addColorStop(1, "#050709");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Stars
  const t = Date.now() / 1000;
  stars.forEach((s) => {
    const alpha = ((Math.sin(t * s.speed * 6 + s.phase) + 1) / 2) * 0.6 + 0.1;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(220, 235, 255, ${alpha})`;
    ctx.fill();
  });
}

function animateCanvas() {
  drawBackground();
  requestAnimationFrame(animateCanvas);
}

// ---- Particles (Rain / Snow) ----
function clearParticles() {
  $("particleLayer").innerHTML = "";
}

function startParticles(weatherClass) {
  clearParticles();
  if (weatherClass === "rainy" || weatherClass === "stormy")
    spawnRain(weatherClass === "stormy");
  if (weatherClass === "snowy") spawnSnow();
}

function spawnRain(heavy) {
  const layer = $("particleLayer");
  const count = heavy ? 80 : 45;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size = Math.random() * 2 + 1;
    const duration = Math.random() * 0.8 + 0.5;
    const delay = Math.random() * 2;
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${Math.random() * -10}%;
      width: ${size}px;
      height: ${size * 8}px;
      background: rgba(130, 200, 255, 0.5);
      border-radius: 1px;
      animation: fall ${duration}s ${delay}s linear infinite;
    `;
    layer.appendChild(p);
  }
}

function spawnSnow() {
  const layer = $("particleLayer");
  for (let i = 0; i < 55; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size = Math.random() * 6 + 3;
    const duration = Math.random() * 4 + 4;
    const delay = Math.random() * 5;
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${Math.random() * -10}%;
      width: ${size}px;
      height: ${size}px;
      background: rgba(220, 240, 255, 0.7);
      border-radius: 50%;
      animation: snow-fall ${duration}s ${delay}s linear infinite;
    `;
    layer.appendChild(p);
  }
}

// ---- Unit Toggle ----
$("btnC").addEventListener("click", () => {
  if (state.unit !== "C") {
    state.unit = "C";
    $("btnC").classList.add("active");
    $("btnF").classList.remove("active");
    render();
  }
});
$("btnF").addEventListener("click", () => {
  if (state.unit !== "F") {
    state.unit = "F";
    $("btnF").classList.add("active");
    $("btnC").classList.remove("active");
    render();
  }
});

// ---- Search ----
async function search(cityName) {
  showLoading();
  try {
    const loc = await geocode(cityName);
    state.location = loc;
    const weather = await fetchWeather(loc.lat, loc.lon);
    state.data = weather;
    render();
  } catch (e) {
    showError(e.message || "Failed to load weather. Try again.");
  }
}

searchBtn.addEventListener("click", () => {
  const v = cityInput.value.trim();
  if (v) search(v);
});

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const v = cityInput.value.trim();
    if (v) search(v);
  }
});

// ---- Geolocation ----
locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }
  showLoading();
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude: lat, longitude: lon } = pos.coords;
        const loc = await reverseGeocode(lat, lon);
        state.location = loc;
        const weather = await fetchWeather(lat, lon);
        state.data = weather;
        render();
      } catch (e) {
        showError(e.message || "Failed to load weather.");
      }
    },
    (err) => {
      showError("Location access denied. Please search manually.");
    },
  );
});

// ---- Init ----
window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

initCanvas();
animateCanvas();

// Auto-load a default city on start
search("London");
