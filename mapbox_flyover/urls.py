from django.urls import path, include

urlpatterns = [
    path('', include('mapviewer.urls')),
]
