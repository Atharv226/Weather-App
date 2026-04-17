const API = {
    GEO_URL: "https://geocoding-api.open-meteo.com/v1/search",
    WEATHER_URL: "https://api.open-meteo.com/v1/forecast"
};

const ELEMENTS = {
    search: document.getElementById('citySearch'),
    suggestions: document.getElementById('suggestions'),
    loading: document.getElementById('loading'),
    locationName: document.getElementById('locationName'),
    currentDate: document.getElementById('currentDate'),
    currentTemp: document.getElementById('currentTemp'),
    weatherDesc: document.getElementById('weatherDesc'),
    mainIcon: document.getElementById('mainIcon'),
    feelsLike: document.getElementById('feelsLike'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    visibility: document.getElementById('visibility'),
    pressure: document.getElementById('pressure'),
    forecastGrid: document.getElementById('forecastGrid'),
    weatherCard: document.getElementById('weatherCard')
};

let searchTimeout;

// 1. Geocoding & Search
ELEMENTS.search.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query.length < 2) {
        ELEMENTS.suggestions.style.display = 'none';
        return;
    }

    searchTimeout = setTimeout(() => fetchSuggestions(query), 400);
});

async function fetchSuggestions(query) {
    ELEMENTS.loading.style.display = 'block';
    try {
        const response = await fetch(`${API.GEO_URL}?name=${query}&count=5&language=en&format=json`);
        const data = await response.json();
        
        displaySuggestions(data.results || []);
    } catch (error) {
        console.error("Geocoding error:", error);
    } finally {
        ELEMENTS.loading.style.display = 'none';
    }
}

function displaySuggestions(results) {
    ELEMENTS.suggestions.innerHTML = '';
    if (results.length === 0) {
        ELEMENTS.suggestions.style.display = 'none';
        return;
    }

    results.forEach(city => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.textContent = `${city.name}${city.admin1 ? ', ' + city.admin1 : ''}, ${city.country}`;
        div.onclick = () => selectCity(city);
        ELEMENTS.suggestions.appendChild(div);
    });
    ELEMENTS.suggestions.style.display = 'block';
}

function selectCity(city) {
    ELEMENTS.search.value = city.name;
    ELEMENTS.suggestions.style.display = 'none';
    ELEMENTS.locationName.textContent = `${city.name}, ${city.country}`;
    fetchWeather(city.latitude, city.longitude);
    localStorage.setItem('lastCity', JSON.stringify(city));
}

// 2. Weather Fetching
async function fetchWeather(lat, lon) {
    ELEMENTS.loading.style.display = 'block';
    const params = `?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    
    try {
        const response = await fetch(API.WEATHER_URL + params);
        const data = await response.json();
        updateUI(data);
    } catch (error) {
        alert("Failed to fetch weather data. Please try again.");
    } finally {
        ELEMENTS.loading.style.display = 'none';
    }
}

// 3. UI Updates
function updateUI(data) {
    const current = data.current;
    const daily = data.daily;
    const weatherInfo = mapWeatherCode(current.weather_code, current.is_day);

    // Current Weather
    ELEMENTS.currentTemp.textContent = Math.round(current.temperature_2m);
    ELEMENTS.weatherDesc.textContent = weatherInfo.label;
    ELEMENTS.feelsLike.textContent = Math.round(current.apparent_temperature);
    ELEMENTS.humidity.textContent = current.relative_humidity_2m;
    ELEMENTS.windSpeed.textContent = current.wind_speed_10m;
    ELEMENTS.visibility.textContent = (current.visibility / 1000).toFixed(1);
    ELEMENTS.pressure.textContent = Math.round(current.surface_pressure);
    
    // Icon and Theme Update
    const iconName = weatherInfo.icon;
    ELEMENTS.mainIcon.setAttribute('data-lucide', iconName);
    document.body.className = weatherInfo.className;
    if (!current.is_day && weatherInfo.className === 'bg-sunny') {
        document.body.className = 'bg-night';
    }
    
    // Refresh Icons
    lucide.createIcons();
    
    // Set Date
    const now = new Date();
    ELEMENTS.currentDate.textContent = now.toLocaleDateString('en-GB', { 
        weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' 
    });

    // Forecast
    renderForecast(daily);
}

function renderForecast(daily) {
    ELEMENTS.forecastGrid.innerHTML = '';
    
    for (let i = 1; i < 7; i++) {
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const code = daily.weather_code[i];
        const info = mapWeatherCode(code, true);

        const card = document.createElement('div');
        card.className = 'forecast-card glass';
        card.innerHTML = `
            <span class="forecast-day">${dayName}</span>
            <i data-lucide="${info.icon}" class="forecast-icon"></i>
            <div class="forecast-temp">
                <span style="color: #fff">${Math.round(daily.temperature_2m_max[i])}°</span>
                <span style="color: var(--text-dim); font-size: 0.8rem; font-weight: 400">${Math.round(daily.temperature_2m_min[i])}°</span>
            </div>
        `;
        ELEMENTS.forecastGrid.appendChild(card);
    }
    lucide.createIcons();
}

// 4. Helpers
function mapWeatherCode(code, isDay) {
    const mapping = {
        0: { label: 'Clear Sky', icon: isDay ? 'sun' : 'moon', className: 'bg-sunny' },
        1: { label: 'Mainly Clear', icon: isDay ? 'cloud-sun' : 'cloud-moon', className: 'bg-sunny' },
        2: { label: 'Partly Cloudy', icon: 'cloud', className: 'bg-cloudy' },
        3: { label: 'Overcast', icon: 'clouds', className: 'bg-cloudy' },
        45: { label: 'Foggy', icon: 'cloud-fog', className: 'bg-cloudy' },
        48: { label: 'Rime Fog', icon: 'cloud-fog', className: 'bg-cloudy' },
        51: { label: 'Light Drizzle', icon: 'cloud-drizzle', className: 'bg-rainy' },
        53: { label: 'Drizzle', icon: 'cloud-drizzle', className: 'bg-rainy' },
        55: { label: 'Heavy Drizzle', icon: 'cloud-drizzle', className: 'bg-rainy' },
        61: { label: 'Slight Rain', icon: 'cloud-rain', className: 'bg-rainy' },
        63: { label: 'Moderate Rain', icon: 'cloud-rain', className: 'bg-rainy' },
        65: { label: 'Heavy Rain', icon: 'cloud-rain', className: 'bg-rainy' },
        71: { label: 'Slight Snow', icon: 'snowflake', className: 'bg-snowy' },
        73: { label: 'Moderate Snow', icon: 'snowflake', className: 'bg-snowy' },
        75: { label: 'Heavy Snow', icon: 'snowflake', className: 'bg-snowy' },
        80: { label: 'Rain Showers', icon: 'cloud-rain-wind', className: 'bg-rainy' },
        95: { label: 'Thunderstorm', icon: 'cloud-lightning', className: 'bg-rainy' }
    };

    return mapping[code] || { label: 'Unknown', icon: 'help-circle', className: 'bg-cloudy' };
}

// 5. Initial Load
window.onload = () => {
    const lastCity = localStorage.getItem('lastCity');
    if (lastCity) {
        selectCity(JSON.parse(lastCity));
    } else {
        // Default to London if nothing saved
        fetchSuggestions("London").then(data => {
            // Optional: auto-select first result if we wanted
        });
    }
};

// Close suggestions on click outside
document.addEventListener('click', (e) => {
    if (!ELEMENTS.search.contains(e.target) && !ELEMENTS.suggestions.contains(e.target)) {
        ELEMENTS.suggestions.style.display = 'none';
    }
});
