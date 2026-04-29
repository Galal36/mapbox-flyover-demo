/**
 * flyover.js
 * Cinematic world flyover using Mapbox GL JS.
 *
 * Architecture:
 *  - Fetches city data from Django's /api/cities/ endpoint
 *  - FlyoverController manages state and orchestrates the map camera
 *  - UI module handles panel updates and DOM interactions
 *  - Everything is modular so new cities/features are easy to add
 */

// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────

const CONFIG = {
  // Replace this with your Mapbox public token (starts with pk.)
  // Get one free at: https://mapbox.com → Account → Tokens
  accessToken: 'YOUR_MAPBOX_TOKEN_HERE',

  defaultStyle: 'mapbox://styles/mapbox/satellite-streets-v12',

  // How long the camera spends flying to each city (ms)
  flyDuration: 6000,

  // How long to stay at each city before auto-advancing (ms)
  dwellTime: 5000,
};


// ─────────────────────────────────────────────
// BOOTSTRAP — wait for DOM
// ─────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  if (CONFIG.accessToken === 'YOUR_MAPBOX_TOKEN_HERE') {
    showTokenWarning();
    return;
  }
  init();
});


async function init() {
  // Fetch city data from our Django API endpoint
  let cities;
  try {
    const res = await fetch('/api/cities/');
    const data = await res.json();
    cities = data.cities;
  } catch (err) {
    console.error('Failed to load city data from /api/cities/', err);
    return;
  }

  mapboxgl.accessToken = CONFIG.accessToken;

  const map = new mapboxgl.Map({
    container: 'map',
    style: CONFIG.defaultStyle,
    center: cities[0].coords,
    zoom: cities[0].zoom,
    pitch: cities[0].pitch,
    bearing: cities[0].bearing,
    antialias: true,          // smoother 3D buildings
  });

  map.on('load', () => {
    const controller = new FlyoverController(map, cities);
    const ui = new UIController(controller, cities);
    controller.setUI(ui);
    ui.update(0);             // initialise panel with first city
  });
}


// ─────────────────────────────────────────────
// FLYOVER CONTROLLER
// Controls camera movement and playback state
// ─────────────────────────────────────────────

class FlyoverController {
  constructor(map, cities) {
    this.map = map;
    this.cities = cities;
    this.currentIndex = 0;
    this.isPlaying = false;
    this.isFlyingIn = false;   // true while camera is mid-flight
    this.dwellTimer = null;
    this.ui = null;
  }

  setUI(ui) {
    this.ui = ui;
  }

  /** Start the auto-play loop */
  play() {
    this.isPlaying = true;
    this.ui?.setPlayState(true);
    this._scheduleDwell();
  }

  /** Pause everything */
  pause() {
    this.isPlaying = false;
    this.ui?.setPlayState(false);
    clearTimeout(this.dwellTimer);
    this.map.stop();    // cancel any in-progress flyTo
  }

  toggle() {
    this.isPlaying ? this.pause() : this.play();
  }

  /** Fly to a specific city by index */
  goTo(index) {
    this.currentIndex = (index + this.cities.length) % this.cities.length;
    this._flyToCurrentCity();
  }

  next() {
    clearTimeout(this.dwellTimer);
    this.goTo(this.currentIndex + 1);
  }

  prev() {
    clearTimeout(this.dwellTimer);
    this.goTo(this.currentIndex - 1);
  }

  /** The core camera animation */
  _flyToCurrentCity() {
    const city = this.cities[this.currentIndex];
    this.isFlyingIn = true;

    // Update UI before flying so text changes feel responsive
    this.ui?.update(this.currentIndex);

    this.map.flyTo({
      center: city.coords,
      zoom: city.zoom,
      pitch: city.pitch,
      bearing: city.bearing,
      duration: CONFIG.flyDuration,
      // Mapbox uses an easing curve for the zoom level during flyTo
      // This one dips down (zooms out) at the midpoint — cinematic arc
      curve: 1.8,
      speed: 0.6,
      easing: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    });

    // When the camera arrives, start the dwell timer
    this.map.once('moveend', () => {
      this.isFlyingIn = false;
      if (this.isPlaying) {
        this._scheduleDwell();
      }
    });
  }

  /** Wait at a city, then advance */
  _scheduleDwell() {
    clearTimeout(this.dwellTimer);
    this.dwellTimer = setTimeout(() => {
      if (this.isPlaying) {
        this.goTo(this.currentIndex + 1);
      }
    }, CONFIG.dwellTime);
  }
}


// ─────────────────────────────────────────────
// UI CONTROLLER
// Manages DOM updates and wires up user controls
// ─────────────────────────────────────────────

class UIController {
  constructor(controller, cities) {
    this.controller = controller;
    this.cities = cities;

    // Cache DOM refs
    this.elCity = document.getElementById('info-city');
    this.elCountry = document.getElementById('info-country');
    this.elDesc = document.getElementById('info-desc');
    this.elIndex = document.getElementById('current-index');
    this.elProgress = document.getElementById('progress-fill');
    this.elIconPlay = document.getElementById('icon-play');
    this.elIconPause = document.getElementById('icon-pause');
    this.elPanel = document.getElementById('info-panel');

    this._bindControls();
    this._bindStyleSwitcher();
  }

  /** Update the info panel for the given city index */
  update(index) {
    const city = this.cities[index];

    // Trigger exit animation
    this.elPanel.classList.add('city-transition');
    this.elPanel.classList.remove('city-visible');

    setTimeout(() => {
      // Swap content
      this.elCity.textContent = city.name;
      this.elCountry.textContent = city.country;
      this.elDesc.textContent = city.description;
      this.elIndex.textContent = index + 1;

      // Update progress bar
      const pct = ((index + 1) / this.cities.length) * 100;
      this.elProgress.style.width = `${pct}%`;

      // Trigger enter animation
      this.elPanel.classList.add('city-visible');
      this.elPanel.classList.remove('city-transition');
    }, 300);
  }

  setPlayState(isPlaying) {
    this.elIconPlay.style.display = isPlaying ? 'none' : 'block';
    this.elIconPause.style.display = isPlaying ? 'block' : 'none';
  }

  _bindControls() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.controller.toggle();
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      this.controller.next();
    });

    document.getElementById('btn-prev').addEventListener('click', () => {
      this.controller.prev();
    });

    // Keyboard shortcuts — a nice touch
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') this.controller.next();
      if (e.key === 'ArrowLeft') this.controller.prev();
      if (e.key === ' ') { e.preventDefault(); this.controller.toggle(); }
    });
  }

  _bindStyleSwitcher() {
    document.querySelectorAll('.style-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.style-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const style = `mapbox://styles/mapbox/${btn.dataset.style}`;
        this.controller.map.setStyle(style);
      });
    });
  }
}


// ─────────────────────────────────────────────
// TOKEN WARNING — shown when token is not set
// ─────────────────────────────────────────────

function showTokenWarning() {
  document.body.innerHTML = `
    <div style="
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      height:100vh; background:#080810; color:#fff;
      font-family:'DM Sans',sans-serif; text-align:center; padding:32px;
    ">
      <div style="
        background:rgba(232,213,163,0.08); border:1px solid rgba(232,213,163,0.2);
        border-radius:12px; padding:40px 48px; max-width:480px;
      ">
        <p style="font-size:11px; letter-spacing:0.18em; text-transform:uppercase; color:rgba(232,213,163,0.6); margin-bottom:16px;">Setup required</p>
        <h1 style="font-family:'Cormorant Garamond',serif; font-size:36px; font-weight:300; margin-bottom:16px;">Add your Mapbox token</h1>
        <p style="color:rgba(255,255,255,0.55); line-height:1.6; margin-bottom:24px;">
          Open <code style="background:rgba(255,255,255,0.08); padding:2px 6px; border-radius:4px;">mapviewer/static/mapviewer/js/flyover.js</code>
          and replace <code style="background:rgba(255,255,255,0.08); padding:2px 6px; border-radius:4px;">YOUR_MAPBOX_TOKEN_HERE</code>
          with your free token from <strong>mapbox.com → Account → Tokens</strong>.
        </p>
        <a href="https://mapbox.com" target="_blank" style="
          display:inline-block; background:rgba(232,213,163,0.12); border:1px solid rgba(232,213,163,0.4);
          color:#e8d5a3; text-decoration:none; padding:10px 24px; border-radius:6px;
          font-size:13px; letter-spacing:0.08em;
        ">Get free token →</a>
      </div>
    </div>
  `;
}
