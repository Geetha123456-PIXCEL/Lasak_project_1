from django.urls import path

from .views import (
    AssessmentAttemptsView,
    CompleteModuleView,
    CompleteStepView,
    CurrentModuleView,
    CurrentStepView,
    ModuleDetailView,
    ProgressOverviewView,
    RetryAssessmentView,
    StartAssessmentView,
    SubmitAssessmentView,
    UnlockedModulesView,
)

urlpatterns = [
    path("overview/", ProgressOverviewView.as_view(), name="progress-overview"),
    path("current-module/", CurrentModuleView.as_view(), name="progress-current-module"),
    path("unlocked-modules/", UnlockedModulesView.as_view(), name="progress-unlocked-modules"),
    path("modules/<int:module_number>/", ModuleDetailView.as_view(), name="progress-module-detail"),
    path(
        "modules/<int:module_number>/current-step/",
        CurrentStepView.as_view(),
        name="progress-current-step",
    ),
    path(
        "modules/<int:module_number>/steps/<str:step_type>/complete/",
        CompleteStepView.as_view(),
        name="progress-complete-step",
    ),
    path(
        "modules/<int:module_number>/assessments/start/",
        StartAssessmentView.as_view(),
        name="progress-assessment-start",
    ),
    path(
        "modules/<int:module_number>/assessments/submit/",
        SubmitAssessmentView.as_view(),
        name="progress-assessment-submit",
    ),
    path(
        "modules/<int:module_number>/assessments/attempts/",
        AssessmentAttemptsView.as_view(),
        name="progress-assessment-attempts",
    ),
    path(
        "modules/<int:module_number>/assessments/retry/",
        RetryAssessmentView.as_view(),
        name="progress-assessment-retry",
    ),
    path(
        "modules/<int:module_number>/complete/",
        CompleteModuleView.as_view(),
        name="progress-complete-module",
    ),
]
