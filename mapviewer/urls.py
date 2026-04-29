from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('api/cities/', views.cities_api, name='cities_api'),
]
