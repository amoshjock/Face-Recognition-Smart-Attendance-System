from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
import numpy as np

from apps.accounts.models import User, StudentProfile, LecturerProfile
from apps.academic.models import Faculty, Department, Programme, AcademicYear, Semester, CourseUnit
from apps.biometrics.services import BiometricCryptoService, BiometricInferenceService

class KampalaUniversityCoreTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(username='ADMIN_TEST', password='password123')
        
        # Academic structure
        self.faculty = Faculty.objects.create(code='FST_T', name='Faculty of Sci')
        self.department = Department.objects.create(faculty=self.faculty, code='CS_T', name='Computer Sci')
        self.programme = Programme.objects.create(department=self.department, code='BIT_T', name='BIT')
        self.acad_year = AcademicYear.objects.create(code='2026/2027', start_date='2026-08-01', end_date='2027-06-30', is_current=True)
        self.semester = Semester.objects.create(academic_year=self.acad_year, semester_number=1, start_date='2026-08-01', end_date='2026-12-31', is_active=True)
        self.course = CourseUnit.objects.create(department=self.department, code='BIT101', title='Intro to Programming')

        # Student with default student12345
        self.student_user = User.objects.create_user(username='KU0049912026', password='student12345', role=User.Role.STUDENT, must_change_password=True)
        self.student_profile = StudentProfile.objects.create(
            user=self.student_user, student_number='KU0049912026', first_name='John', last_name='Doe', programme=self.programme
        )

    def test_student_login_and_force_password_change(self):
        # 1. Login with default password 'student12345'
        res = self.client.post('/api/v1/auth/login/', {'username': 'KU0049912026', 'password': 'student12345'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data['user']['must_change_password'])
        access_token = res.data['access']

        # 2. Change password
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        change_res = self.client.post('/api/v1/auth/change-password/', {
            'old_password': 'student12345',
            'new_password': 'SecureP@ssw0rd2026!',
            'confirm_password': 'SecureP@ssw0rd2026!'
        })
        self.assertEqual(change_res.status_code, status.HTTP_200_OK)

        # 3. Verify user record updated
        self.student_user.refresh_from_db()
        self.assertFalse(self.student_user.must_change_password)
        self.assertTrue(self.student_user.check_password('SecureP@ssw0rd2026!'))

    def test_admin_create_and_deactivate_student(self):
        # Authenticate as admin
        self.client.force_authenticate(user=self.admin)

        # Create new student with default password 'student12345'
        res = self.client.post('/api/v1/auth/students/', {
            'student_number': 'KU0099882026',
            'first_name': 'Mary',
            'last_name': 'Nalubega',
            'programme': str(self.programme.id),
            'current_study_year': 1
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        student_id = res.data['id']

        # Verify created user exists with default password and can log in immediately without reset
        new_user = User.objects.get(username='KU0099882026')
        self.assertTrue(new_user.check_password('student12345'))
        self.assertTrue(new_user.is_active)

        student_client = APIClient()
        login_res = student_client.post('/api/v1/auth/login/', {'username': 'KU0099882026', 'password': 'student12345'})
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertTrue(login_res.data['user']['must_change_password'])

        # Admin registers lecturer and lecturer logs in immediately with Staff2026 or staff2026
        lec_res = self.client.post('/api/v1/auth/lecturers/', {
            'staff_id': 'KUSTAFF99',
            'title': 'Dr.',
            'first_name': 'Grace',
            'last_name': 'Kato',
            'department': str(self.department.id)
        })
        self.assertEqual(lec_res.status_code, status.HTTP_201_CREATED)

        lec_client = APIClient()
        lec_login = lec_client.post('/api/v1/auth/login/', {'username': 'KUSTAFF99', 'password': 'staff2026'})
        self.assertEqual(lec_login.status_code, status.HTTP_200_OK)
        self.assertTrue(lec_login.data['user']['must_change_password'])

        # Deactivate student
        toggle_res = self.client.post(f'/api/v1/auth/students/{student_id}/toggle-active/')
        self.assertEqual(toggle_res.status_code, status.HTTP_200_OK)
        self.assertFalse(toggle_res.data['is_active'])

        new_user.refresh_from_db()
        self.assertFalse(new_user.is_active)

    def test_biometric_crypto_envelope(self):
        dummy_vector = np.random.randn(512).astype(np.float32)
        dummy_vector /= np.linalg.norm(dummy_vector)

        ciphertext, iv_nonce, auth_tag = BiometricCryptoService.encrypt_vector(dummy_vector)
        self.assertEqual(len(iv_nonce), 12)
        self.assertEqual(len(auth_tag), 16)

        decrypted = BiometricCryptoService.decrypt_vector(ciphertext, iv_nonce, auth_tag)
        np.testing.assert_array_almost_equal(dummy_vector, decrypted, decimal=5)

    def test_cosine_similarity(self):
        v1 = np.ones(512, dtype=np.float32)
        v1 /= np.linalg.norm(v1)
        sim_identical = BiometricInferenceService.calculate_similarity(v1, v1)
        self.assertAlmostEqual(sim_identical, 1.0, places=2)

        v2 = -v1
        sim_opposite = BiometricInferenceService.calculate_similarity(v1, v2)
        self.assertAlmostEqual(sim_opposite, 0.0, places=2)

    def test_admin_change_username_and_login(self):
        self.client.force_authenticate(user=self.admin)
        res = self.client.post('/api/v1/auth/change-username/', {
            'new_username': 'KU_SUPERADMIN',
            'current_password': 'password123'
        })
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['username'], 'KU_SUPERADMIN')

        # Verify login works with the new username and fails with old username
        fresh_client = APIClient()
        old_login = fresh_client.post('/api/v1/auth/login/', {'username': 'ADMIN_TEST', 'password': 'password123'})
        self.assertEqual(old_login.status_code, status.HTTP_401_UNAUTHORIZED)

        new_login = fresh_client.post('/api/v1/auth/login/', {'username': 'KU_SUPERADMIN', 'password': 'password123'})
        self.assertEqual(new_login.status_code, status.HTTP_200_OK)
        self.assertEqual(new_login.data['user']['username'], 'KU_SUPERADMIN')
