from django.urls import path

from .views import (
    LearningPlayerView,
    ModuleActivitiesListView,
    RetryActivityView,
    SaveActivityDraftView,
    SaveStepProgressView,
    SubmitActivityView,
)

urlpatterns = [
    path("modules/<int:module_number>/player/", LearningPlayerView.as_view(), name="learning-player"),
    path(
        "modules/<int:module_number>/steps/<str:step_type>/save/",
        SaveStepProgressView.as_view(),
        name="learning-save-step",
    ),
    path(
        "modules/<int:module_number>/activities/",
        ModuleActivitiesListView.as_view(),
        name="learning-activities-list",
    ),
    path(
        "modules/<int:module_number>/activities/<uuid:activity_id>/save/",
        SaveActivityDraftView.as_view(),
        name="learning-activity-save",
    ),
    path(
        "modules/<int:module_number>/activities/<uuid:activity_id>/submit/",
        SubmitActivityView.as_view(),
        name="learning-activity-submit",
    ),
    path(
        "modules/<int:module_number>/activities/<uuid:activity_id>/retry/",
        RetryActivityView.as_view(),
        name="learning-activity-retry",
    ),
]
