from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomTokenObtainPairView,
    ChangePasswordView,
    ChangeUsernameView,
    CurrentUserProfileView,
    UpdateProfilePictureView,
    SystemBrandingView,
    SystemBrandingSlidesView,
    SystemLogoImageView,
    DynamicManifestView,
    StudentViewSet,
    LecturerViewSet
)

router = DefaultRouter()
router.register(r'students', StudentViewSet, basename='students')
router.register(r'lecturers', LecturerViewSet, basename='lecturers')

urlpatterns = [
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('change-username/', ChangeUsernameView.as_view(), name='change_username'),
    path('profile-picture/', UpdateProfilePictureView.as_view(), name='update_profile_picture'),
    path('branding/', SystemBrandingView.as_view(), name='system_branding'),
    path('branding/slides/', SystemBrandingSlidesView.as_view(), name='system_branding_slides'),
    path('branding/logo.png', SystemLogoImageView.as_view(), name='system_logo_png'),
    path('branding/manifest.json', DynamicManifestView.as_view(), name='dynamic_manifest'),
    path('me/', CurrentUserProfileView.as_view(), name='user_profile'),
    path('', include(router.urls)),
]
