from django.urls import path
from .views import *


urlpatterns = [
    path('api/auth/login/', api_auth_login, name='api_auth_login'),
    path('api/auth/session/', api_auth_session, name='api_auth_session'),
    path('api/auth/logout/',api_auth_logout, name='api_auth_logout'),
    path("api/check-email/", check_email, name="check-email"),
     path("api/create-account/", create_account, name="create_account"),

    # Entries and verification
    path("api/teacher/entries/", teacher_entries, name="teacher-entries"),
    path("api/teacher/verify/", verify_volunteer_log, name="verify_volunteer_log"),

    # Student create/update entry
    path('api/student/entries/', api_student_create_entry, name='api_student_create_entry'),
    path('api/student/entries/<int:log_id>/', api_student_update_entry, name='api_student_update_entry'),

    # Admin endpoints
    path('api/admin/users/', api_admin_list_users, name='api_admin_list_users'),
    path('api/admin/users/<int:user_id>/', api_admin_update_user, name='api_admin_update_user'),
    path('api/admin/users/<int:user_id>/delete/', api_admin_delete_user, name='api_admin_delete_user'),
]