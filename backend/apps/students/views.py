from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import DashboardService


class StudentDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        payload = DashboardService.get_dashboard_data(request.user)
        return Response(payload, status=status.HTTP_200_OK)
