import io
from datetime import date
from django.db import transaction
from django.http import HttpResponse
from rest_framework import views, status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from openpyxl import load_workbook, Workbook
from openpyxl.styles import Font, PatternFill

from apps.accounts.models import User, StudentProfile, LecturerProfile
from apps.accounts.permissions import IsSystemAdmin, IsDepartmentAdmin
from apps.audit.services import AuditService
from .models import (
    Faculty, Department, Programme, AcademicYear, Semester,
    CourseUnit, StudentCourseEnrolment
)


def _norm_header(val):
    return str(val or '').strip().lower().replace(' ', '_').replace('-', '_')


def _cell_str(row_dict, *keys):
    for k in keys:
        v = row_dict.get(k)
        if v is not None and str(v).strip() != '':
            return str(v).strip()
    return ''


def _get_or_create_active_period():
    year = AcademicYear.objects.filter(is_current=True).first() or AcademicYear.objects.first()
    if not year:
        today = date.today()
        year = AcademicYear.objects.create(
            code=f"{today.year}/{today.year + 1}",
            start_date=date(today.year, 8, 1),
            end_date=date(today.year + 1, 6, 30),
            is_current=True
        )
    sem = Semester.objects.filter(academic_year=year, is_active=True).first() or Semester.objects.filter(academic_year=year).first()
    if not sem:
        sem = Semester.objects.create(
            academic_year=year,
            semester_number=1,
            start_date=year.start_date,
            end_date=year.end_date,
            is_active=True
        )
    return year, sem


def _resolve_or_create_faculty(raw_val):
    val = raw_val.strip()
    code_guess = val.upper()[:20]
    fac = Faculty.objects.filter(code__iexact=val).first() or Faculty.objects.filter(name__iexact=val).first()
    if not fac:
        # Derive a clean short code if a full name was passed
        words = [w for w in val.split() if w.lower() not in ('faculty', 'of', 'the', 'and', '&')]
        short_code = ''.join(w[0].upper() for w in words)[:10] if len(words) > 1 else code_guess
        if Faculty.objects.filter(code=short_code).exists():
            short_code = code_guess
        fac, _ = Faculty.objects.get_or_create(code=short_code, defaults={'name': val})
    return fac


def _resolve_or_create_department(raw_val, faculty):
    val = raw_val.strip()
    code_guess = val.upper()[:20]
    dept = Department.objects.filter(code__iexact=val).first() or Department.objects.filter(name__iexact=val).first()
    if not dept:
        words = [w for w in val.split() if w.lower() not in ('department', 'of', 'the', 'and', '&')]
        short_code = ''.join(w[0].upper() for w in words)[:10] if len(words) > 1 else code_guess
        if Department.objects.filter(code=short_code).exists():
            short_code = code_guess
        dept, _ = Department.objects.get_or_create(
            code=short_code,
            defaults={'faculty': faculty, 'name': val}
        )
    return dept


class BulkExcelImportView(views.APIView):
    """
    Imports bulk Students, Lecturers, Departments, or Faculties from an Excel (.xlsx) workbook.
    - Students: student_number, faculty, department, course_unit are REQUIRED.
    - Lecturers: staff_id (username) and department are REQUIRED.
    - Departments: code, name, faculty are REQUIRED.
    - Faculties: code, name are REQUIRED.
    """
    permission_classes = [IsDepartmentAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, import_type):
        import_type = import_type.lower().strip()
        if import_type not in ['students', 'lecturers', 'departments', 'faculties']:
            return Response({"error": "Invalid import type. Use students, lecturers, departments, or faculties."}, status=status.HTTP_400_BAD_REQUEST)

        upload = request.FILES.get('file')
        if not upload:
            return Response({"error": "Please upload an Excel (.xlsx) file."}, status=status.HTTP_400_BAD_REQUEST)

        if not upload.name.lower().endswith(('.xlsx', '.xlsm')):
            return Response({"error": "Only Excel (.xlsx) workbooks are supported."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            wb = load_workbook(filename=io.BytesIO(upload.read()), data_only=True)
            ws = wb.active
        except Exception as exc:
            return Response({"error": f"Could not read Excel workbook: {str(exc)}"}, status=status.HTTP_400_BAD_REQUEST)

        rows = list(ws.iter_rows(values_only=True))
        if len(rows) < 2:
            return Response({"error": "Excel sheet must contain a header row and at least one data row."}, status=status.HTTP_400_BAD_REQUEST)

        headers = [_norm_header(h) for h in rows[0]]
        data_rows = []
        for idx, raw_row in enumerate(rows[1:], start=2):
            if not any(cell is not None and str(cell).strip() != '' for cell in raw_row):
                continue
            row_dict = {headers[i]: raw_row[i] for i in range(min(len(headers), len(raw_row)))}
            data_rows.append((idx, row_dict))

        created = 0
        updated = 0
        errors = []

        if import_type == 'faculties':
            for row_num, row in data_rows:
                code = _cell_str(row, 'code', 'faculty_code').upper()
                name = _cell_str(row, 'name', 'faculty_name', 'faculty')
                desc = _cell_str(row, 'description')
                if not code or not name:
                    errors.append(f"Row {row_num}: Both 'code' and 'name' are required.")
                    continue
                _, was_created = Faculty.objects.update_or_create(
                    code=code,
                    defaults={'name': name, 'description': desc}
                )
                if was_created:
                    created += 1
                else:
                    updated += 1

        elif import_type == 'departments':
            for row_num, row in data_rows:
                code = _cell_str(row, 'code', 'department_code').upper()
                name = _cell_str(row, 'name', 'department_name', 'department')
                fac_raw = _cell_str(row, 'faculty', 'faculty_code', 'faculty_name')
                if not code or not name or not fac_raw:
                    errors.append(f"Row {row_num}: 'code', 'name', and 'faculty' are required.")
                    continue
                faculty = _resolve_or_create_faculty(fac_raw)
                _, was_created = Department.objects.update_or_create(
                    code=code,
                    defaults={'name': name, 'faculty': faculty}
                )
                if was_created:
                    created += 1
                else:
                    updated += 1

        elif import_type == 'lecturers':
            for row_num, row in data_rows:
                staff_id = _cell_str(row, 'staff_id', 'username', 'staff_no').upper()
                dept_raw = _cell_str(row, 'department', 'department_code', 'department_name')
                if not staff_id or not dept_raw:
                    errors.append(f"Row {row_num}: 'staff_id' (Username) and 'department' are required.")
                    continue

                fac_raw = _cell_str(row, 'faculty', 'faculty_code', 'faculty_name')
                dept = Department.objects.filter(code__iexact=dept_raw).first() or Department.objects.filter(name__iexact=dept_raw).first()
                if not dept:
                    if fac_raw:
                        fac = _resolve_or_create_faculty(fac_raw)
                    else:
                        fac = Faculty.objects.first() or Faculty.objects.create(code='GEN', name='General Faculty')
                    dept = _resolve_or_create_department(dept_raw, fac)

                full_name = _cell_str(row, 'full_name', 'name')
                first_name = _cell_str(row, 'first_name')
                last_name = _cell_str(row, 'last_name')
                if not first_name and full_name:
                    parts = full_name.split(' ', 1)
                    first_name = parts[0]
                    last_name = parts[1] if len(parts) > 1 else ''
                if not first_name:
                    first_name = staff_id
                title = _cell_str(row, 'title') or 'Mr.'
                email = _cell_str(row, 'email') or None

                with transaction.atomic():
                    user, user_created = User.objects.get_or_create(
                        username=staff_id,
                        defaults={
                            'role': User.Role.LECTURER,
                            'email': email,
                            'must_change_password': True,
                            'is_active': True,
                        }
                    )
                    if user_created:
                        user.set_password('Staff2026')
                        user.save()

                    _, prof_created = LecturerProfile.objects.update_or_create(
                        user=user,
                        defaults={
                            'staff_id': staff_id,
                            'first_name': first_name,
                            'last_name': last_name,
                            'title': title,
                            'department': dept,
                        }
                    )
                    if prof_created:
                        created += 1
                    else:
                        updated += 1

        elif import_type == 'students':
            acad_year, active_sem = _get_or_create_active_period()
            for row_num, row in data_rows:
                student_no = _cell_str(row, 'student_number', 'student_no', 'username').upper()
                fac_raw = _cell_str(row, 'faculty', 'faculty_code', 'faculty_name')
                dept_raw = _cell_str(row, 'department', 'department_code', 'department_name')
                course_raw = _cell_str(row, 'course_unit', 'course_units', 'course_code', 'course')

                if not student_no or not fac_raw or not dept_raw or not course_raw:
                    errors.append(
                        f"Row {row_num}: 'student_number', 'faculty', 'department', and 'course_unit' are all mandatory."
                    )
                    continue

                faculty = _resolve_or_create_faculty(fac_raw)
                dept = _resolve_or_create_department(dept_raw, faculty)

                prog_raw = _cell_str(row, 'programme', 'programme_code', 'programme_name')
                if prog_raw:
                    programme = Programme.objects.filter(code__iexact=prog_raw).first() or Programme.objects.filter(name__iexact=prog_raw).first()
                    if not programme:
                        p_code = prog_raw.upper()[:20]
                        programme, _ = Programme.objects.get_or_create(
                            code=p_code,
                            defaults={'department': dept, 'name': prog_raw, 'total_years': 3}
                        )
                else:
                    programme = Programme.objects.filter(department=dept).first()
                    if not programme:
                        programme, _ = Programme.objects.get_or_create(
                            code=f"{dept.code[:12]}_PROG",
                            defaults={'department': dept, 'name': f"{dept.name} Programme", 'total_years': 3}
                        )

                full_name = _cell_str(row, 'full_name', 'name')
                first_name = _cell_str(row, 'first_name')
                last_name = _cell_str(row, 'last_name')
                if not first_name and full_name:
                    parts = full_name.split(' ', 1)
                    first_name = parts[0]
                    last_name = parts[1] if len(parts) > 1 else ''
                if not first_name:
                    first_name = student_no

                email = _cell_str(row, 'email') or None
                reg_no = _cell_str(row, 'registration_number', 'reg_no') or None
                try:
                    study_year = int(_cell_str(row, 'study_year', 'current_study_year', 'year') or 1)
                except ValueError:
                    study_year = 1

                with transaction.atomic():
                    user, user_created = User.objects.get_or_create(
                        username=student_no,
                        defaults={
                            'role': User.Role.STUDENT,
                            'email': email,
                            'must_change_password': True,
                            'is_active': True,
                        }
                    )
                    if user_created:
                        user.set_password('student12345')
                        user.save()

                    student_prof, prof_created = StudentProfile.objects.update_or_create(
                        user=user,
                        defaults={
                            'student_number': student_no,
                            'registration_number': reg_no,
                            'first_name': first_name,
                            'last_name': last_name,
                            'programme': programme,
                            'current_study_year': study_year,
                        }
                    )

                    # Enrol student in all comma/semicolon separated course units
                    course_tokens = [c.strip() for c in course_raw.replace(';', ',').split(',') if c.strip()]
                    for c_tok in course_tokens:
                        course = CourseUnit.objects.filter(code__iexact=c_tok).first() or CourseUnit.objects.filter(title__iexact=c_tok).first()
                        if not course:
                            c_code = c_tok.upper()[:30]
                            course, _ = CourseUnit.objects.get_or_create(
                                code=c_code,
                                defaults={
                                    'department': dept,
                                    'title': c_tok,
                                    'credit_units': 3,
                                    'recommended_year': study_year,
                                    'recommended_semester': active_sem.semester_number,
                                }
                            )
                        StudentCourseEnrolment.objects.get_or_create(
                            student=student_prof,
                            course_unit=course,
                            academic_year=acad_year,
                            semester=active_sem,
                            defaults={'status': StudentCourseEnrolment.Status.ACTIVE}
                        )

                    if prof_created:
                        created += 1
                    else:
                        updated += 1

        AuditService.log(
            actor=request.user,
            action_type=f"BULK_EXCEL_IMPORT_{import_type.upper()}",
            target_entity=import_type,
            metadata={"created": created, "updated": updated, "errors_count": len(errors)},
            ip_address=request.META.get('REMOTE_ADDR', '')
        )

        return Response({
            "success": True,
            "import_type": import_type,
            "created": created,
            "updated": updated,
            "errors": errors,
            "message": f"Import complete: {created} created, {updated} updated" + (f", {len(errors)} skipped." if errors else ".")
        }, status=status.HTTP_200_OK)


class BulkExcelTemplateView(views.APIView):
    """Downloads a ready-to-fill Excel (.xlsx) template for Students, Lecturers, Departments, or Faculties."""
    permission_classes = [IsDepartmentAdmin]

    TEMPLATES = {
        'faculties': (
            ['code', 'name', 'description'],
            ['FST', 'Faculty of Science & Technology', 'Computing, Engineering and Applied Sciences']
        ),
        'departments': (
            ['code', 'name', 'faculty'],
            ['CSIT', 'Department of Computer Science & IT', 'FST']
        ),
        'lecturers': (
            ['staff_id', 'department', 'title', 'first_name', 'last_name', 'email'],
            ['KUSTAFF01', 'CSIT', 'Dr.', 'Sarah', 'Nabakooza', 's.nabakooza@ku.ac.ug']
        ),
        'students': (
            ['student_number', 'first_name', 'last_name', 'faculty', 'department', 'course_unit', 'programme', 'study_year', 'email'],
            ['KU0049912026', 'Ronald', 'Kintu', 'FST', 'CSIT', 'BIT1101, BIT1104', 'BIT', 1, 'r.kintu@student.ku.ac.ug']
        ),
    }

    def get(self, request, import_type):
        import_type = import_type.lower().strip()
        if import_type not in self.TEMPLATES:
            return Response({"error": "Invalid template type."}, status=status.HTTP_400_BAD_REQUEST)

        headers, sample = self.TEMPLATES[import_type]
        wb = Workbook()
        ws = wb.active
        ws.title = import_type.capitalize()

        header_fill = PatternFill(start_color="0B2545", end_color="0B2545", fill_type="solid")
        header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")

        for col_idx, h in enumerate(headers, start=1):
            cell = ws.cell(row=1, column=col_idx, value=h)
            cell.fill = header_fill
            cell.font = header_font
            ws.column_dimensions[cell.column_letter].width = max(len(h) + 8, 18)

        for col_idx, val in enumerate(sample, start=1):
            ws.cell(row=2, column=col_idx, value=val)

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        response = HttpResponse(
            buf.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="KU_{import_type}_import_template.xlsx"'
        return response
