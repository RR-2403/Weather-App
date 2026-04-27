# ✦ Weather
 
A beautiful, responsive weather app built with vanilla HTML, CSS, and JavaScript.  
**No API key required** — powered by [Open-Meteo](https://open-meteo.com/) and [Nominatim](https://nominatim.org/).
 
![Weather App](https://img.shields.io/badge/Weather-App-7ee8fa?style=flat-square)
![No API Key](https://img.shields.io/badge/API%20Key-None%20Required-72efdd?style=flat-square)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-f9c74f?style=flat-square)
 
---
 
## Features
 
- 🌡️ **Current Weather** — temperature, feels like, humidity, wind, UV index, precipitation
- ⏱️ **Hourly Forecast** — next 24 hours with weather icons
- 📅 **7-Day Forecast** — daily high/low with visual temperature bar
- 📍 **Geolocation** — auto-detect your location
- 🌍 **City Search** — search any city worldwide
- °C / °F toggle
- 🌧️ **Live Weather Particles** — rain, snow animations
- 🌌 **Animated star canvas** background
- Fully responsive for mobile
---
 
## APIs Used (Free, No Key Needed)
 
| API | Purpose | Docs |
|-----|---------|------|
| [Open-Meteo](https://open-meteo.com/) | Weather data | https://open-meteo.com/en/docs |
| [Nominatim](https://nominatim.org/) | City geocoding | https://nominatim.org/release-docs/latest/api/Search/ |
 
---
 
### Option - VS Code Live Server
Install the **Live Server** extension, right-click `index.html` → **Open with Live Server**.
 
---
 
## Project Structure
 
```
weather-app/
├── index.html   # App structure
├── style.css    # Styling (dark cosmic aesthetic)
├── app.js       # All logic, API calls, animations
└── README.md    # This file
```
 
---
 
## Customization
 
**Change default city** — In `app.js`, last line:
```js
search('London'); // change to your city
```
 
**Change unit default** — In `app.js`, state object:
```js
const state = { unit: 'F', ... }; // 'C' or 'F'
```
 
---
 
## License
 
MIT — free to use, modify, and distribute.