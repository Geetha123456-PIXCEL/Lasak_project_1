from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.students.models import StudentProfile

from .services import GoogleAdsSimulatorService


def _get_student(user):
    profile, _ = StudentProfile.objects.get_or_create(user=user)
    return profile


class GoogleAdsDraftView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        student = _get_student(request.user)
        return Response(GoogleAdsSimulatorService.get_draft(student), status=status.HTTP_200_OK)

    def put(self, request):
        student = _get_student(request.user)
        return Response(
            GoogleAdsSimulatorService.save_draft(student, request.data),
            status=status.HTTP_200_OK,
        )


class GoogleAdsValidateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        errors = GoogleAdsSimulatorService.validate_campaign_state(request.data)
        return Response(
            {"is_valid": len(errors) == 0, "validation_errors": errors},
            status=status.HTTP_200_OK,
        )


class GoogleAdsSubmitView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        student = _get_student(request.user)
        result = GoogleAdsSimulatorService.submit_simulation(student, request.data)
        return Response(result, status=status.HTTP_201_CREATED)
