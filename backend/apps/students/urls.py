from django.urls import path

from .views import (
    PracticeBrandReuseView,
    PracticeBrandSamplesView,
    PracticeBrandView,
    StudentDashboardView,
)

urlpatterns = [
    path("dashboard/", StudentDashboardView.as_view(), name="student-dashboard"),
    path("practice-brand/", PracticeBrandView.as_view(), name="student-practice-brand"),
    path("practice-brand/samples/", PracticeBrandSamplesView.as_view(), name="student-brand-samples"),
    path("practice-brand/reuse/", PracticeBrandReuseView.as_view(), name="student-brand-reuse"),
]
