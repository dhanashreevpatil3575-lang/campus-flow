const db = require('../config/database');

const getRequests = async (req, res, next) => {
  try {
    let requests;
    if (req.user.role === 'student') {
      requests = await db.all(
        `SELECT * FROM document_requests WHERE applicant_id = ? ORDER BY created_at DESC`,
        [req.user.id]
      );
    } else {
      requests = await db.all(
        `SELECT * FROM document_requests ORDER BY created_at DESC`
      );
    }

    const formattedRequests = requests.map(r => ({
      id: r.id,
      applicant: r.applicant_name,
      applicantId: r.applicant_id,
      role: r.role,
      type: r.type,
      submitted: r.submitted,
      status: r.status,
      currentDepartment: r.current_department,
      assignedOfficer: r.assigned_officer,
      purpose: r.purpose,
      organization: r.organization,
      reason: r.reason,
      officerComment: r.officer_comment || '',
      priority: r.priority
    }));

    res.json({ success: true, requests: formattedRequests });
  } catch (err) {
    next(err);
  }
};

const getRequestById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const request = await db.get('SELECT * FROM document_requests WHERE id = ?', [id]);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'student' && request.applicant_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: You cannot access another student\'s request' });
    }

    res.json({
      success: true,
      request: {
        id: request.id,
        applicant: request.applicant_name,
        applicantId: request.applicant_id,
        role: request.role,
        type: request.type,
        submitted: request.submitted,
        status: request.status,
        currentDepartment: request.current_department,
        assignedOfficer: request.assigned_officer,
        purpose: request.purpose,
        organization: request.organization,
        reason: request.reason,
        officerComment: request.officer_comment || '',
        priority: request.priority
      }
    });
  } catch (err) {
    next(err);
  }
};

const createRequest = async (req, res, next) => {
  try {
    const { type, purpose, organization, description } = req.body;

    if (!type || !purpose || !organization || !description) {
      return res.status(400).json({ error: 'Document type, purpose, organization, and description are required' });
    }

    const newId = 'REQ-' + Math.floor(1000 + Math.random() * 9000);
    const submittedDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    await db.run(
      `INSERT INTO document_requests (id, applicant_id, applicant_name, role, type, purpose, organization, reason, submitted, status, current_department, assigned_officer, officer_comment, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId,
        req.user.id,
        req.user.name,
        'Student',
        type,
        purpose,
        organization,
        description,
        submittedDate,
        'Pending',
        'Teacher / Officer Review',
        'Dr. Arjun Mehta',
        '',
        'Normal'
      ]
    );

    // Create notification for student
    await db.run(
      `INSERT INTO notifications (recipient_id, title, message, request_id, time, unread) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        'Request submitted',
        `Your ${type} request ${newId} was successfully submitted.`,
        newId,
        'Just now',
        1
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      requestId: newId
    });
  } catch (err) {
    next(err);
  }
};

const updateRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, comment } = req.body;

    if (!status || !['Approved', 'Rejected', 'Changes Requested'].includes(status)) {
      return res.status(400).json({ error: 'Valid status (Approved, Rejected, Changes Requested) is required' });
    }

    const request = await db.get('SELECT * FROM document_requests WHERE id = ?', [id]);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const currentDepartment = status === 'Approved' ? 'Completed' : 'Teacher / Officer Review';

    await db.run(
      `UPDATE document_requests SET status = ?, officer_comment = ?, current_department = ? WHERE id = ?`,
      [status, comment || '', currentDepartment, id]
    );

    // Notify applicant
    await db.run(
      `INSERT INTO notifications (recipient_id, title, message, request_id, time, unread) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        request.applicant_id,
        'Request updated',
        `Your ${request.type} request ${request.id} has been ${status.toLowerCase()}.`,
        request.id,
        'Just now',
        1
      ]
    );

    res.json({ success: true, message: `Request ${id} updated to ${status}` });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRequests,
  getRequestById,
  createRequest,
  updateRequestStatus
};
