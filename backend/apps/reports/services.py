import io
import base64
from reportlab.lib.pagesizes import letter, portrait
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side


class ReportGeneratorService:
    @classmethod
    def _build_face_cell(cls, student, status_val: str, size: int = 32):
        """
        Embeds the enrolled face photo for PRESENT students in ReportLab PDFs.
        Returns a ReportLab Image flowable or '-' if not present / no image stored.
        """
        if status_val != 'PRESENT':
            return "-"
        try:
            b64_img = student.face_template.enrolled_face_image
            if not b64_img:
                return "-"
            if ',' in b64_img:
                b64_img = b64_img.split(',', 1)[1]
            img_bytes = base64.b64decode(b64_img)
            buf = io.BytesIO(img_bytes)
            return RLImage(buf, width=size, height=size)
        except Exception:
            return "-"

    @classmethod
    def generate_session_pdf(cls, session, status_filter: str = 'ALL') -> bytes:
        """
        Generates an official Kampala University PDF attendance sheet using ReportLab.
        Includes the complete course unit roster (or filtered by status: PRESENT, ABSENT, LATE, EXCUSED)
        and embeds the enrolled face photo of students who attended (PRESENT).
        """
        status_filter = (status_filter or 'ALL').upper()
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=portrait(letter),
            rightMargin=32,
            leftMargin=32,
            topMargin=32,
            bottomMargin=32
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'KUTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=15,
            leading=19,
            alignment=1,
            textColor=colors.HexColor('#0B2545')
        )
        subtitle_style = ParagraphStyle(
            'KUSubtitle',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=10.5,
            leading=14,
            alignment=1,
            textColor=colors.HexColor('#10B981')
        )

        elements = []
        filter_label = "ALL ENROLLED STUDENTS" if status_filter == 'ALL' else f"{status_filter} STUDENTS ONLY"

        # Header
        elements.append(Paragraph("KAMPALA UNIVERSITY", title_style))
        elements.append(Paragraph(f"OFFICIAL LECTURE ATTENDANCE SHEET — {filter_label}", subtitle_style))
        elements.append(Spacer(1, 12))

        # Course & Session Metadata Table
        course = session.assignment.course_unit
        lecturer = session.assignment.lecturer
        meta_data = [
            [f"Course Unit: {course.code} - {course.title}", f"Academic Year: {session.assignment.academic_year.code}"],
            [f"Lecturer: {lecturer.full_name}", f"Semester: Semester {session.assignment.semester.semester_number} ({session.assignment.cohort_group})"],
            [f"Session Date: {session.session_date}", f"Time: {session.start_time} - {session.end_time}"],
            [f"Topic: {session.session_topic or 'General Lecture'}", f"Filter: {filter_label}"],
        ]
        meta_table = Table(meta_data, colWidths=[274, 274])
        meta_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 8.5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8F9FA')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#DDE2E5')),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 14))

        # Build complete course roster combined with attendance records
        enrolments = session.assignment.course_unit.student_enrolments.filter(
            academic_year=session.assignment.academic_year,
            semester=session.assignment.semester
        ).select_related('student', 'student__face_template').order_by('student__student_number')

        records_map = {
            r.student_id: r for r in session.records.select_related('student', 'student__face_template').all()
        }

        table_data = [["#", "Face", "Student No.", "Full Name", "Status", "Match %", "Time"]]
        idx = 1

        for enr in enrolments:
            student = enr.student
            rec = records_map.get(student.id)
            rec_status = rec.status if rec else "ABSENT"

            if status_filter != 'ALL' and rec_status != status_filter:
                continue

            face_cell = cls._build_face_cell(student, rec_status, size=30)
            match_str = f"{round((rec.match_confidence or 0.0) * 100, 1)}%" if (rec and rec.match_confidence) else "-"
            time_str = rec.verified_at.strftime('%H:%M') if (rec and rec.verified_at) else "-"

            table_data.append([
                str(idx),
                face_cell,
                student.student_number,
                student.full_name,
                rec_status,
                match_str,
                time_str
            ])
            idx += 1

        if len(table_data) == 1:
            table_data.append(["-", "-", "No matching records", "-", status_filter, "-", "-"])

        t = Table(table_data, colWidths=[24, 42, 95, 165, 72, 60, 50])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0B2545')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 8.5),
            ('FONTSIZE', (0, 1), (-1, -1), 8.5),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (0, 0), (1, -1), 'CENTER'),
            ('ALIGN', (4, 0), (6, -1), 'CENTER'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#DDE2E5')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 22))

        # Sign-off Blocks
        sign_data = [
            ["____________________________________", "____________________________________"],
            [f"Lecturer: {lecturer.full_name}", "Academic Registrar / Dean Sign & Stamp"],
            [f"Date: {session.session_date}", "Date: ________________________"]
        ]
        sign_table = Table(sign_data, colWidths=[274, 274])
        sign_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 8.5),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(sign_table)

        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()

    @classmethod
    def generate_filtered_attendance_pdf(cls, records, status_filter: str = 'ALL') -> bytes:
        """
        Generates an Admin-level attendance PDF filtered by condition
        (ALL, PRESENT, ABSENT, LATE, EXCUSED), embedding student face photos for PRESENT entries.
        """
        status_filter = (status_filter or 'ALL').upper()
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=portrait(letter),
            rightMargin=30,
            leftMargin=30,
            topMargin=32,
            bottomMargin=32
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'KUTitleAdmin',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=15,
            leading=19,
            alignment=1,
            textColor=colors.HexColor('#0B2545')
        )
        subtitle_style = ParagraphStyle(
            'KUSubAdmin',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=10.5,
            leading=14,
            alignment=1,
            textColor=colors.HexColor('#10B981')
        )

        elements = []
        filter_title = "ALL ATTENDANCE RECORDS" if status_filter == 'ALL' else f"CONDITION REPORT: {status_filter} STUDENTS"

        elements.append(Paragraph("KAMPALA UNIVERSITY — ADMINISTRATION REPORT", title_style))
        elements.append(Paragraph(filter_title, subtitle_style))
        elements.append(Spacer(1, 14))

        table_data = [["#", "Face", "Student No.", "Full Name", "Course", "Date", "Status", "Match %"]]
        idx = 1
        for rec in records:
            face_cell = cls._build_face_cell(rec.student, rec.status, size=28)
            match_str = f"{round((rec.match_confidence or 0.0) * 100, 1)}%" if rec.match_confidence else "-"
            table_data.append([
                str(idx),
                face_cell,
                rec.student.student_number,
                rec.student.full_name,
                rec.session.assignment.course_unit.code,
                str(rec.session.session_date),
                rec.status,
                match_str
            ])
            idx += 1

        if len(table_data) == 1:
            table_data.append(["-", "-", "No records found", "-", "-", "-", status_filter, "-"])

        t = Table(table_data, colWidths=[22, 38, 86, 130, 58, 66, 62, 50])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0B2545')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 8),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (0, 0), (1, -1), 'CENTER'),
            ('ALIGN', (4, 0), (7, -1), 'CENTER'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#DDE2E5')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
        ]))
        elements.append(t)

        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()

    @classmethod
    def generate_course_excel(cls, assignment) -> bytes:
        """Generates an Excel attendance matrix for all lectures in a course assignment."""
        wb = Workbook()
        ws = wb.active
        ws.title = f"{assignment.course_unit.code} Attendance"

        header_fill = PatternFill(start_color="0B2545", end_color="0B2545", fill_type="solid")
        header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        title_font = Font(name="Calibri", size=14, bold=True, color="0B2545")
        thin_border = Border(
            left=Side(style='thin', color='DDE2E5'),
            right=Side(style='thin', color='DDE2E5'),
            top=Side(style='thin', color='DDE2E5'),
            bottom=Side(style='thin', color='DDE2E5')
        )

        ws['A1'] = "KAMPALA UNIVERSITY - COURSE ATTENDANCE REGISTER"
        ws['A1'].font = title_font
        ws['A2'] = f"Course: {assignment.course_unit.code} - {assignment.course_unit.title} | Lecturer: {assignment.lecturer.full_name} | {assignment.academic_year.code} Semester {assignment.semester.semester_number}"
        ws['A2'].font = Font(name="Calibri", size=10, italic=True)

        sessions = assignment.attendance_sessions.order_by('session_date', 'start_time')
        headers = ["Student No.", "Full Name", "Total Present", "Total Sessions", "Attendance %", "Exam Eligible?"]
        for sess in sessions:
            headers.append(f"{sess.session_date.strftime('%d/%m')}")

        row_num = 4
        for col_num, h_text in enumerate(headers, 1):
            cell = ws.cell(row=row_num, column=col_num, value=h_text)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = Alignment(horizontal="center", vertical="center")

        enrolments = assignment.course_unit.student_enrolments.filter(
            academic_year=assignment.academic_year,
            semester=assignment.semester
        ).select_related('student').order_by('student__student_number')

        total_sessions = sessions.count() or 1

        for enr in enrolments:
            row_num += 1
            s = enr.student
            records = {
                r.session_id: r.status for r in s.attendance_records.filter(session__in=sessions)
            }
            present_count = sum(1 for status in records.values() if status in ['PRESENT', 'LATE'])
            percentage = round((present_count / total_sessions) * 100, 1)
            is_eligible = "YES" if percentage >= 75.0 else "NO (<75%)"

            row_data = [s.student_number, s.full_name, present_count, total_sessions, f"{percentage}%", is_eligible]
            for sess in sessions:
                row_data.append(records.get(sess.id, "A"))

            for col_num, val in enumerate(row_data, 1):
                cell = ws.cell(row=row_num, column=col_num, value=val)
                cell.border = thin_border
                if col_num in [3, 4, 5, 6] or col_num > 6:
                    cell.alignment = Alignment(horizontal="center")

        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = col[0].column_letter
            ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        return buffer.getvalue()
