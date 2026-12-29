from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.students.models import StudentProfile

from .services import LearningPlayerService


def _get_student(user):
    profile, _ = StudentProfile.objects.get_or_create(user=user)
    return profile


class LearningPlayerView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, module_number: int):
        student = _get_student(request.user)
        payload = LearningPlayerService.get_player_payload(student, module_number)
        return Response(payload, status=status.HTTP_200_OK)


class SaveStepProgressView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, module_number: int, step_type: str):
        student = _get_student(request.user)
        activity_state = request.data.get("activity_state", {})
        result = LearningPlayerService.save_step_progress(
            student, module_number, step_type, activity_state
        )
        return Response(result, status=status.HTTP_200_OK)
