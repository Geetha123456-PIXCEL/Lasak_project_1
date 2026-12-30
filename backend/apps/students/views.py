from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.students.models import StudentProfile

from .brand_service import PracticeBrandService
from .services import DashboardService


class StudentDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        payload = DashboardService.get_dashboard_data(request.user)
        return Response(payload, status=status.HTTP_200_OK)


class PracticeBrandView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        student, _ = StudentProfile.objects.get_or_create(user=request.user)
        return Response(
            {"practice_brand": PracticeBrandService.get_brand(student)},
            status=status.HTTP_200_OK,
        )

    def put(self, request):
        student, _ = StudentProfile.objects.get_or_create(user=request.user)
        brand = PracticeBrandService.upsert_brand(student, request.data)
        return Response({"practice_brand": brand}, status=status.HTTP_200_OK)


class PracticeBrandSamplesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"samples": PracticeBrandService.get_samples()}, status=status.HTTP_200_OK)


class PracticeBrandReuseView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        student, _ = StudentProfile.objects.get_or_create(user=request.user)
        module_number = int(request.query_params.get("module", 1))
        return Response(
            PracticeBrandService.get_reuse_context(student, module_number),
            status=status.HTTP_200_OK,
        )
