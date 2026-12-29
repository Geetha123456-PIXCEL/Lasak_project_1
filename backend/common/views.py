from django.db import connection
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        connection.ensure_connection()
        return Response(
            {
                "status": "ok",
                "service": "digital-marketing-agent-platform",
                "database": connection.vendor,
            }
        )
