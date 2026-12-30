from django.urls import path

from .views import (
    ProjectWorkspaceView,
    SubmissionAttachmentView,
    SubmissionDetailView,
    SubmissionDraftView,
    SubmissionSubmitView,
)

urlpatterns = [
    path("workspace/", ProjectWorkspaceView.as_view(), name="submissions-workspace"),
    path(
        "modules/<int:module_number>/<str:submission_type>/draft/",
        SubmissionDraftView.as_view(),
        name="submissions-draft",
    ),
    path(
        "modules/<int:module_number>/<str:submission_type>/submit/",
        SubmissionSubmitView.as_view(),
        name="submissions-submit",
    ),
    path(
        "<uuid:submission_id>/attachments/",
        SubmissionAttachmentView.as_view(),
        name="submissions-attachment",
    ),
    path("<uuid:submission_id>/", SubmissionDetailView.as_view(), name="submissions-detail"),
]
