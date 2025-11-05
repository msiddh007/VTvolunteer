from django.urls import path
from .views import teacher_entries

urlpatterns = [
    path("api/teacher/entries/", teacher_entries, name="teacher-entries"),
]