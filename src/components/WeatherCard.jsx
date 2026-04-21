import React, { useMemo } from 'react';
import './WeatherCard.css';

// ============================================================
// AQI Helper Functions
// ============================================================

/**
 * Get AQI category label from the AQI index value (1-5 from OpenWeatherMap).
 * OpenWeatherMap AQI scale:
 *   1 = Good, 2 = Fair, 3 = Moderate, 4 = Poor, 5 = Very Poor
 */
function getAqiInfo(aqiIndex) {
  switch (aqiIndex) {
    case 1: return { label: 'Good',      color: '#00c853', tip: 'Air quality is great! Enjoy outdoor activities.' };
    case 2: return { label: 'Fair',      color: '#64dd17', tip: 'Air quality is acceptable for most people.' };
    case 3: return { label: 'Moderate',  color: '#ffab00', tip: 'Sensitive groups may be affected. Limit prolonged outdoor exertion.' };
    case 4: return { label: 'Poor',      color: '#ff6d00', tip: '⚠️ High AQI today! Wear a mask if going outside.' };
    case 5: return { label: 'Hazardous', color: '#d50000', tip: '🚨 Severe air quality! Stay indoors and wear N95 mask.' };
    default: return { label: 'Unknown',  color: '#9e9e9e', tip: 'AQI data unavailable.' };
  }
}

/**
 * Map weather condition string to a large colorful emoji icon.
 */
function getWeatherEmoji(condition, description) {
  if (!condition) return '🌡️';
  const c = condition.toLowerCase();
  const d = (description || '').toLowerCase();

  if (c === 'thunderstorm') return '⛈️';
  if (c === 'drizzle') return '🌦️';
  if (c === 'rain') {
    if (d.includes('heavy')) return '🌧️';
    return '🌦️';
  }
  if (c === 'snow') return '❄️';
  if (c === 'atmosphere' || d.includes('fog') || d.includes('mist') || d.includes('haze')) return '🌫️';
  if (c === 'clear') return '☀️';
  if (c === 'clouds') {
    if (d.includes('few')) return '🌤️';
    if (d.includes('scattered')) return '⛅';
    return '☁️';
  }
  return '🌡️';
}

/**
 * Convert wind speed from m/s (OpenWeatherMap) to km/h
 */
function msToKmh(ms) {
  return Math.round(ms * 3.6);
}

/**
 * Get wind direction from degrees
 */
function getWindDirection(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

/**
 * Get weather-specific tips based on condition and temperature
 */
function getWeatherTip(condition, temp, feelsLike) {
  const c = (condition || '').toLowerCase();
  if (c.includes('rain') || c.includes('drizzle')) return '☂️ Carry an umbrella today!';
  if (c.includes('thunderstorm')) return '⚡ Stay indoors, thunderstorm alert!';
  if (c.includes('snow')) return '🧥 Bundle up! It\'s snowing outside.';
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return '👁️ Low visibility — drive carefully.';
  if (temp > 38) return '🥵 Extreme heat! Stay hydrated and avoid direct sun.';
  if (temp > 35) return '☀️ Very hot today! Drink plenty of water.';
  if (feelsLike < 15) return '🧥 It feels cold outside, wear a jacket!';
  if (c.includes('clear') && temp > 28) return '🕶️ Sunny and warm — great day for a walk!';
  return '🌈 Have a wonderful day, India!';
}

// ============================================================
// WeatherCard Component
// ============================================================
function WeatherCard({ weather, aqiData }) {
  // Extract data from OpenWeatherMap response
  const {
    name,
    sys,
    main,
    weather: weatherArr,
    wind,
    visibility,
  } = weather;

  const condition    = weatherArr?.[0]?.main || '';
  const description  = weatherArr?.[0]?.description || '';
  const temp         = Math.round(main?.temp);
  const feelsLike    = Math.round(main?.feels_like);
  const humidity     = main?.humidity;
  const windSpeed    = msToKmh(wind?.speed || 0);
  const windDir      = getWindDirection(wind?.deg || 0);
  const visibilityKm = visibility ? (visibility / 1000).toFixed(1) : 'N/A';
  const country      = sys?.country || 'IN';

  // AQI data (from OpenWeatherMap Air Pollution API)
  const aqiIndex = aqiData?.list?.[0]?.main?.aqi;
  const aqiInfo  = getAqiInfo(aqiIndex);

  // Weather emoji + tip (memoized for performance)
  const weatherEmoji = useMemo(() => getWeatherEmoji(condition, description), [condition, description]);
  const weatherTip   = useMemo(() => getWeatherTip(condition, temp, feelsLike), [condition, temp, feelsLike]);
  const aqiTip       = aqiIndex && aqiIndex >= 3 ? aqiInfo.tip : null;

  return (
    <div className="weather-card" role="region" aria-label="Weather information">
      {/* ── City & Country ── */}
      <div className="card-header">
        <div className="city-info">
          <h2 className="city-name" id="weather-city-name">
            📍 {name}
            <span className="country-badge">{country}</span>
          </h2>
          <p className="weather-desc">{description.charAt(0).toUpperCase() + description.slice(1)}</p>
        </div>

        {/* ── Large Weather Emoji ── */}
        <div className="weather-emoji-wrapper" aria-label={condition}>
          <span className="weather-emoji">{weatherEmoji}</span>
        </div>
      </div>

      {/* ── Temperature Row ── */}
      <div className="temperature-row">
        <div className="temp-main">
          <span className="temp-value" id="weather-temp">{temp}</span>
          <span className="temp-unit">°C</span>
        </div>
        <div className="feels-like">
          <span className="feels-label">Feels like</span>
          <span className="feels-value">{feelsLike}°C</span>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="stats-grid">
        <StatItem icon="💧" label="Humidity" value={`${humidity}%`} id="weather-humidity" />
        <StatItem icon="💨" label="Wind" value={`${windSpeed} km/h ${windDir}`} id="weather-wind" />
        <StatItem icon="👁️" label="Visibility" value={`${visibilityKm} km`} id="weather-visibility" />
        <StatItem icon="🌡️" label="Min / Max"
          value={`${Math.round(main?.temp_min)}° / ${Math.round(main?.temp_max)}°`}
          id="weather-minmax"
        />
      </div>

      {/* ── AQI Section ── */}
      {aqiIndex && (
        <div className="aqi-section" id="aqi-section">
          <div className="aqi-header">
            <span className="aqi-title">🌬️ Air Quality Index</span>
            <span className="aqi-emoji">{aqiInfo.emoji}</span>
          </div>

          {/* AQI progress bar */}
          <div className="aqi-bar-bg">
            <div
              className="aqi-bar-fill"
              style={{
                width: `${(aqiIndex / 5) * 100}%`,
                background: aqiInfo.color,
              }}
              role="progressbar"
              aria-valuenow={aqiIndex}
              aria-valuemin={1}
              aria-valuemax={5}
            />
          </div>

          {/* AQI label badge */}
          <div className="aqi-badge-row">
            <span
              className="aqi-badge"
              style={{ background: aqiInfo.color }}
              id="aqi-label"
            >
              {aqiInfo.label}
            </span>
            <span className="aqi-tip-small">{aqiInfo.tip}</span>
          </div>
        </div>
      )}

      {/* ── Weather Tip ── */}
      <div className="tip-box">
        <p className="tip-text">{aqiTip || weatherTip}</p>
      </div>
    </div>
  );
}

// ── Reusable stat item sub-component ──
function StatItem({ icon, label, value, id }) {
  return (
    <div className="stat-item" id={id}>
      <span className="stat-icon">{icon}</span>
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
      </div>
    </div>
  );
}

export default WeatherCard;
