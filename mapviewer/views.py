from django.shortcuts import render
from django.http import JsonResponse

# City data lives here in Python — easy to extend, shows Django integration
FLYOVER_CITIES = [
    {
        "name": "Cairo",
        "country": "Egypt",
        "coords": [31.2357, 30.0444],
        "zoom": 13,
        "pitch": 60,
        "bearing": -20,
        "description": "Where ancient meets modern — the city of a thousand minarets.",
    },
    {
        "name": "Paris",
        "country": "France",
        "coords": [2.3522, 48.8566],
        "zoom": 14,
        "pitch": 65,
        "bearing": 30,
        "description": "The city of light, where every street is a postcard.",
    },
    {
        "name": "New York",
        "country": "USA",
        "coords": [-74.006, 40.7128],
        "zoom": 14.5,
        "pitch": 70,
        "bearing": -15,
        "description": "The city that never sleeps — a vertical forest of steel and glass.",
    },
    {
        "name": "Tokyo",
        "country": "Japan",
        "coords": [139.6917, 35.6895],
        "zoom": 13.5,
        "pitch": 55,
        "bearing": 45,
        "description": "A megacity of contrasts — neon-lit chaos next to serene temples.",
    },
    {
        "name": "Sydney",
        "country": "Australia",
        "coords": [151.2093, -33.8688],
        "zoom": 13,
        "pitch": 60,
        "bearing": 10,
        "description": "Where the harbour defines the city — sails, bridges, and sea.",
    },
]


def index(request):
    """Main flyover view — passes city count to template for the progress indicator."""
    context = {
        "city_count": len(FLYOVER_CITIES),
        "first_city": FLYOVER_CITIES[0]["name"],
    }
    return render(request, "mapviewer/index.html", context)


def cities_api(request):
    """JSON endpoint — exposes city data to the frontend JS cleanly."""
    return JsonResponse({"cities": FLYOVER_CITIES})
