import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import WeatherCard from './components/WeatherCard.jsx';

// ============================================================
// POPULAR INDIAN CITIES — shown as clickable chips
// ============================================================
const POPULAR_CITIES = [
  'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata',
  'Pune', 'Hyderabad', 'Ahmedabad', 'Jaipur', 'Lucknow'
];

// ============================================================
// OpenWeatherMap API key — stored in .env for security
// ============================================================
const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;
const WEATHER_BASE = 'https://api.openweathermap.org/data/2.5/weather';
const AQI_BASE = 'https://api.openweathermap.org/data/2.5/air_pollution';

// ============================================================
// Helper: Get greeting based on current hour
// ============================================================
function getGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return '🌅 Good Morning';
  if (hour >= 12 && hour < 17) return '☀️ Good Afternoon';
  if (hour >= 17 && hour < 21) return '🌇 Good Evening';
  return '🌙 Good Night';
}

// ============================================================
// Helper: Determine background gradient from weather condition
// ============================================================
function getBgGradient(condition) {
  if (!condition) return 'bg-default';
  const c = condition.toLowerCase();
  if (c.includes('rain') || c.includes('drizzle') || c.includes('thunderstorm')) return 'bg-rainy';
  if (c.includes('cloud') || c.includes('overcast') || c.includes('mist') || c.includes('fog')) return 'bg-cloudy';
  if (c.includes('snow')) return 'bg-snow';
  if (c.includes('clear') || c.includes('sun')) return 'bg-sunny';
  return 'bg-default';
}

// ============================================================
// Main App Component
// ============================================================
function App() {
  const [city, setCity] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [aqiData, setAqiData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bgClass, setBgClass] = useState('bg-default');

  // --------------------------------------------------------
  // Fetch weather + AQI data for a given city name
  // --------------------------------------------------------
  const fetchWeather = useCallback(async (cityName) => {
    if (!cityName || cityName.trim() === '') {
      setError('Please enter a city name.');
      return;
    }

    // Validate API key is set
    if (!API_KEY || API_KEY === 'your_api_key_here') {
      setError('⚠️ API key not set! Please add your OpenWeatherMap API key in the .env file.');
      return;
    }

    setLoading(true);
    setError('');
    setWeatherData(null);
    setAqiData(null);

    try {
      // Step 1: Fetch weather data
      const weatherRes = await fetch(
        `${WEATHER_BASE}?q=${encodeURIComponent(cityName)},IN&appid=${API_KEY}&units=metric`
      );

      if (!weatherRes.ok) {
        if (weatherRes.status === 404) {
          throw new Error(`City "${cityName}" not found. Try another Indian city.`);
        } else if (weatherRes.status === 401) {
          throw new Error('Invalid API key. Please check your .env file.');
        } else {
          throw new Error('Something went wrong. Please try again.');
        }
      }

      const weather = await weatherRes.json();
      setWeatherData(weather);

      // Step 2: Update background based on weather condition
      const condition = weather.weather?.[0]?.main || '';
      setBgClass(getBgGradient(condition));

      // Step 3: Fetch AQI using lat/lon from weather response
      const { lat, lon } = weather.coord;
      const aqiRes = await fetch(`${AQI_BASE}?lat=${lat}&lon=${lon}&appid=${API_KEY}`);

      if (aqiRes.ok) {
        const aqi = await aqiRes.json();
        setAqiData(aqi);
      }
    } catch (err) {
      setError(err.message);
      setBgClass('bg-default');
    } finally {
      setLoading(false);
    }
  }, []);

  // --------------------------------------------------------
  // Fetch weather using browser Geolocation API
  // --------------------------------------------------------
  const fetchByLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    if (!API_KEY || API_KEY === 'your_api_key_here') {
      setError('⚠️ API key not set! Please add your OpenWeatherMap API key in the .env file.');
      return;
    }

    setLoading(true);
    setError('');
    setWeatherData(null);
    setAqiData(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Reverse geocode using weather API's lat/lon endpoint
          const weatherRes = await fetch(
            `${WEATHER_BASE}?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`
          );

          if (!weatherRes.ok) throw new Error('Could not fetch weather for your location.');

          const weather = await weatherRes.json();
          setWeatherData(weather);
          setCity(weather.name);

          const condition = weather.weather?.[0]?.main || '';
          setBgClass(getBgGradient(condition));

          // Fetch AQI
          const aqiRes = await fetch(`${AQI_BASE}?lat=${latitude}&lon=${longitude}&appid=${API_KEY}`);
          if (aqiRes.ok) {
            const aqi = await aqiRes.json();
            setAqiData(aqi);
          }
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      (geoError) => {
        setLoading(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError('Location access denied. Please allow location permission or search manually.');
        } else {
          setError('Unable to retrieve your location. Please search manually.');
        }
      }
    );
  }, []);

  // --------------------------------------------------------
  // Load Mumbai by default on first render
  // --------------------------------------------------------
  useEffect(() => {
    setCity('Mumbai');
    fetchWeather('Mumbai');
  }, [fetchWeather]);

  // --------------------------------------------------------
  // Handle Enter key press in search input
  // --------------------------------------------------------
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      fetchWeather(city);
    }
  };

  // --------------------------------------------------------
  // Handle city chip click
  // --------------------------------------------------------
  const handleCityChip = (cityName) => {
    setCity(cityName);
    fetchWeather(cityName);
  };

  return (
    <div className={`app-wrapper ${bgClass}`}>
      {/* Animated background orbs */}
      <div className="bg-orb orb-1" />
      <div className="bg-orb orb-2" />
      <div className="bg-orb orb-3" />

      <div className="app-container">
        {/* ===== HEADER ===== */}
        <header className="app-header">
          <div className="header-title">
            <span className="flag">🇮🇳</span>
            <div>
              <h1 className="app-title">India Weather</h1>
              <p className="app-subtitle">Real-time weather for every Indian city</p>
            </div>
          </div>
          <div className="greeting-badge">
            <span>{getGreeting()}</span>
          </div>
        </header>

        {/* ===== SEARCH SECTION ===== */}
        <section className="search-section">
          <div className="search-bar">
            {/* Search icon */}
            <span className="search-icon">🔍</span>
            <input
              id="city-search-input"
              type="text"
              className="search-input"
              placeholder="Search any Indian city..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Search city"
            />
            <button
              id="search-btn"
              className="search-btn"
              onClick={() => fetchWeather(city)}
              disabled={loading}
              aria-label="Search weather"
            >
              {loading ? <span className="btn-spinner" /> : 'Search'}
            </button>
          </div>

          {/* My Location button */}
          <button
            id="location-btn"
            className="location-btn"
            onClick={fetchByLocation}
            disabled={loading}
            aria-label="Use my location"
          >
            <span className="location-icon">📍</span>
            Use My Location
          </button>

          {/* Popular cities as clickable chips */}
          <div className="chips-container" role="group" aria-label="Popular Indian cities">
            <p className="chips-label">Popular Cities:</p>
            <div className="chips-list">
              {POPULAR_CITIES.map((c) => (
                <button
                  key={c}
                  id={`chip-${c.toLowerCase()}`}
                  className={`city-chip ${weatherData?.name === c ? 'chip-active' : ''}`}
                  onClick={() => handleCityChip(c)}
                  aria-label={`Show weather for ${c}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ===== ERROR MESSAGE ===== */}
        {error && (
          <div className="error-box" role="alert">
            <span className="error-icon">⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {/* ===== LOADING SPINNER ===== */}
        {loading && (
          <div className="loading-container" aria-live="polite">
            <div className="spinner" />
            <p className="loading-text">Fetching weather data...</p>
          </div>
        )}

        {/* ===== WEATHER CARD ===== */}
        {!loading && weatherData && (
          <WeatherCard weather={weatherData} aqiData={aqiData} />
        )}

        {/* ===== FOOTER ===== */}
        <footer className="app-footer">
          <p>🌿 Stay safe, India! 🌿</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
