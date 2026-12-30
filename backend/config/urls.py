from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from common.views import HealthCheckView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", HealthCheckView.as_view(), name="health-check"),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/students/", include("apps.students.urls")),
    path("api/v1/learning/", include("apps.learning.urls")),
    path("api/v1/assessments/", include("apps.assessments.urls")),
    path("api/v1/submissions/", include("apps.submissions.urls")),
    path("api/v1/simulators/", include("apps.simulators.urls")),
    path("api/v1/progress/", include("apps.progress.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]
