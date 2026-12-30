from django.urls import path

from .views import AssessmentStartView, AssessmentSubmitView, ModuleAssessmentDetailView

urlpatterns = [
    path("modules/<int:module_number>/", ModuleAssessmentDetailView.as_view(), name="assessment-detail"),
    path("modules/<int:module_number>/start/", AssessmentStartView.as_view(), name="assessment-start"),
    path("modules/<int:module_number>/submit/", AssessmentSubmitView.as_view(), name="assessment-submit"),
]
