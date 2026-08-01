const bcrypt = require('bcryptjs');
const db = require('../config/database');

const seedAdminAndDefaults = async () => {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'anita.rao@campusflow.edu').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    // Check if Admin exists
    const existingAdmin = await db.get('SELECT * FROM users WHERE email = ?', [adminEmail]);

    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await db.run(
        `INSERT INTO users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)`,
        ['usr_admin_anita', 'Anita Rao', adminEmail, passwordHash, 'admin', 'active']
      );
      console.log(`Admin account created successfully: ${adminEmail}`);
    }

    // Seed Demo Teacher if not exists
    const teacherEmail = 'arjun.mehta@campusflow.edu';
    const existingTeacher = await db.get('SELECT * FROM users WHERE email = ?', [teacherEmail]);
    if (!existingTeacher) {
      const teacherHash = await bcrypt.hash('teacher123', 10);
      await db.run(
        `INSERT INTO users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)`,
        ['usr_teacher_arjun', 'Dr. Arjun Mehta', teacherEmail, teacherHash, 'teacher', 'active']
      );
    }

    // Seed Demo Student if not exists
    const studentEmail = 'rahul.sharma@campusflow.edu';
    const existingStudent = await db.get('SELECT * FROM users WHERE email = ?', [studentEmail]);
    if (!existingStudent) {
      const studentHash = await bcrypt.hash('student123', 10);
      await db.run(
        `INSERT INTO users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)`,
        ['usr_student_rahul', 'Rahul Sharma', studentEmail, studentHash, 'student', 'active']
      );
    }

    // Seed Initial Requests if empty
    const requestsCount = await db.get('SELECT COUNT(*) as count FROM document_requests');
    if (requestsCount.count === 0) {
      const sampleRequests = [
        {
          id: 'REQ-1024',
          applicant_id: 'usr_student_rahul',
          applicant_name: 'Rahul Sharma',
          role: 'Student',
          type: 'No Objection Certificate',
          purpose: 'Conference',
          organization: 'Academic Conference',
          reason: 'Requesting NOC to attend an external academic conference.',
          submitted: '28 July 2026',
          status: 'Changes Requested',
          current_department: 'Teacher / Officer Review',
          assigned_officer: 'Dr. Arjun Mehta',
          officer_comment: 'Please upload the official conference invitation letter.',
          priority: 'High'
        },
        {
          id: 'REQ-1025',
          applicant_id: 'usr_student_rahul',
          applicant_name: 'Rahul Sharma',
          role: 'Student',
          type: 'Bonafide Certificate',
          purpose: 'Higher Studies',
          organization: 'University Admission',
          reason: 'Requesting a bonafide certificate for university admission.',
          submitted: '29 July 2026',
          status: 'Approved',
          current_department: 'Completed',
          assigned_officer: 'Dr. Arjun Mehta',
          officer_comment: 'Request verified and approved.',
          priority: 'Normal'
        },
        {
          id: 'REQ-1026',
          applicant_id: 'usr_student_rahul',
          applicant_name: 'Rahul Sharma',
          role: 'Student',
          type: 'Transcript Request',
          purpose: 'Higher Studies',
          organization: 'Foreign University',
          reason: 'Requesting official academic transcripts for higher studies.',
          submitted: '30 July 2026',
          status: 'Pending',
          current_department: 'Teacher / Officer Review',
          assigned_officer: 'Dr. Arjun Mehta',
          officer_comment: '',
          priority: 'Normal'
        }
      ];

      for (const req of sampleRequests) {
        await db.run(
          `INSERT INTO document_requests (id, applicant_id, applicant_name, role, type, purpose, organization, reason, submitted, status, current_department, assigned_officer, officer_comment, priority)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            req.id,
            req.applicant_id,
            req.applicant_name,
            req.role,
            req.type,
            req.purpose,
            req.organization,
            req.reason,
            req.submitted,
            req.status,
            req.current_department,
            req.assigned_officer,
            req.officer_comment,
            req.priority
          ]
        );
      }

      // Initial notifications
      await db.run(
        `INSERT INTO notifications (recipient_id, title, message, request_id, time, unread) VALUES (?, ?, ?, ?, ?, ?)`,
        ['usr_student_rahul', 'Changes requested', 'Your No Objection Certificate request REQ-1024 requires additional documents.', 'REQ-1024', '10 minutes ago', 1]
      );
      await db.run(
        `INSERT INTO notifications (recipient_id, title, message, request_id, time, unread) VALUES (?, ?, ?, ?, ?, ?)`,
        ['usr_student_rahul', 'Document approved', 'Your Bonafide Certificate request REQ-1025 has been approved.', 'REQ-1025', '2 hours ago', 0]
      );

      console.log('Seeded initial sample document requests and notifications.');
    }
  } catch (err) {
    console.error('Error during seeding:', err.message);
  }
};

module.exports = { seedAdminAndDefaults };
