from django.urls import path

from .views import LearningPlayerView, SaveStepProgressView

urlpatterns = [
    path("modules/<int:module_number>/player/", LearningPlayerView.as_view(), name="learning-player"),
    path(
        "modules/<int:module_number>/steps/<str:step_type>/save/",
        SaveStepProgressView.as_view(),
        name="learning-save-step",
    ),
]
