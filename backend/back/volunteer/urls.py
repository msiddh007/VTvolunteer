from django.urls import path
from .views import teacher_entries, verify_volunteer_log

urlpatterns = [
    path("api/teacher/entries/", teacher_entries, name="teacher-entries"),
    path("api/teacher/verify/", verify_volunteer_log, name="verify_volunteer_log"),
]