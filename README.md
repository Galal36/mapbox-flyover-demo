# World Flyover — Mapbox GL JS Demo

A cinematic map flyover built with **Mapbox GL JS** and **Django**, demonstrating smooth camera animation, map style switching, and clean full-stack architecture.

![Demo preview — cinematic flyover between world cities](https://via.placeholder.com/900x400/080810/e8d5a3?text=World+Flyover+Demo)

---

## What It Does

Animates a camera flight between five world cities — Cairo, Paris, New York, Tokyo, Sydney — with:

- **Cinematic flyTo animations** with pitch, bearing, and zoom transitions
- **Live city info panel** that updates with each destination
- **Map style switcher** — Satellite, Streets, Dark
- **Playback controls** — play/pause auto-tour, prev/next, keyboard shortcuts (`← → Space`)
- **REST API endpoint** (`/api/cities/`) — city data served from Django, consumed by the frontend

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Django 4.2 |
| Templating | Django Templates |
| Mapping | Mapbox GL JS v3 |
| Styling | Vanilla CSS (no framework) |
| Fonts | Cormorant Garamond + DM Sans |

---

## Quick Start

### 1. Get a Mapbox token

Sign up free at [mapbox.com](https://mapbox.com) → go to **Account → Tokens** → copy your default public token (starts with `pk.`).

### 2. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/mapbox-flyover-demo.git
cd mapbox-flyover-demo

python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Add your token

Open `mapviewer/static/mapviewer/js/flyover.js` and replace line 20:

```js
// Before
accessToken: 'YOUR_MAPBOX_TOKEN_HERE',

// After
accessToken: 'pk.eyJ1IjoieW91cnVzZXJuYW1...', // your real token
```

### 4. Run

```bash
python manage.py runserver
```

Open [http://localhost:8000](http://localhost:8000).

---

## Project Structure

```
mapbox-flyover-demo/
├── mapbox_flyover/
│   ├── settings.py          # Django settings
│   └── urls.py              # Root URL config
├── mapviewer/
│   ├── views.py             # Index view + /api/cities/ JSON endpoint
│   ├── urls.py              # App URL patterns
│   ├── templates/
│   │   └── mapviewer/
│   │       └── index.html   # Main template
│   └── static/
│       └── mapviewer/
│           ├── css/
│           │   └── main.css         # All styles
│           └── js/
│               └── flyover.js       # Map engine + UI controller
├── requirements.txt
└── manage.py
```

---

## How It Works

### Backend (`views.py`)

City data lives in Python as a list of dicts. The `index` view passes metadata (city count, first city name) to the template via context. The `cities_api` view exposes the full data as JSON at `/api/cities/`.

```python
# Django context → template
context = {
    "city_count": len(FLYOVER_CITIES),
    "first_city": FLYOVER_CITIES[0]["name"],
}
```

This pattern mirrors how you'd build a real SaaS feature: data managed in Python/DB, consumed by JS via a clean API.

### Frontend (`flyover.js`)

Two classes with clear responsibilities:

- **`FlyoverController`** — owns the Mapbox map instance, manages playback state, calls `map.flyTo()` with cinematic camera parameters
- **`UIController`** — owns all DOM manipulation, wires event listeners, delegates logic to the controller

```js
// Core camera animation
this.map.flyTo({
  center: city.coords,
  zoom: city.zoom,
  pitch: city.pitch,       // tilt angle (0-85°)
  bearing: city.bearing,   // compass rotation
  duration: 6000,
  curve: 1.8,              // how far out the camera arcs during flight
});
```

### Adding a New City

Just add an entry to `FLYOVER_CITIES` in `views.py` — no JS changes needed:

```python
{
    "name": "Istanbul",
    "country": "Turkey",
    "coords": [28.9784, 41.0082],
    "zoom": 13,
    "pitch": 60,
    "bearing": -10,
    "description": "The city where two continents meet.",
},
```

---

## Extending This

Some ideas for taking this further (relevant to real production work):

- **WebCodecs export** — capture canvas frames during flyTo and encode to MP4 using the WebCodecs API
- **Custom routes** — draw animated GeoJSON lines between cities using `map.addSource` / `map.addLayer`
- **User-defined tours** — let users pick cities and save tours to Django models
- **3D buildings** — enable Mapbox's built-in 3D building layer for urban flyovers

---

## License

MIT
