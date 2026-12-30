from django.urls import path

from .views import GoogleAdsDraftView, GoogleAdsSubmitView, GoogleAdsValidateView

urlpatterns = [
    path("google-ads/draft/", GoogleAdsDraftView.as_view(), name="sim-google-ads-draft"),
    path("google-ads/validate/", GoogleAdsValidateView.as_view(), name="sim-google-ads-validate"),
    path("google-ads/submit/", GoogleAdsSubmitView.as_view(), name="sim-google-ads-submit"),
]
