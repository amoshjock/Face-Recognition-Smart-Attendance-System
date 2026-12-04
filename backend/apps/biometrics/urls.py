from django.urls import path
from .views import BiometricConsentView, BiometricEnrolView, BiometricStatusView

urlpatterns = [
    path('consent/', BiometricConsentView.as_view(), name='biometric_consent'),
    path('enrol/', BiometricEnrolView.as_view(), name='biometric_enrol'),
    path('status/', BiometricStatusView.as_view(), name='biometric_status'),
]
