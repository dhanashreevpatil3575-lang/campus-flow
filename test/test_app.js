const http = require('http');

const PORT = process.env.PORT || 3000;
const BASE_URL = `http://localhost:${PORT}/api`;

const makeRequest = (path, method = 'GET', data = null, cookie = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (cookie) {
      options.headers['Cookie'] = cookie;
    }

    const req = http.request(options, (res) => {
      let body = '';
      const setCookieHeader = res.headers['set-cookie'];

      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(body);
        } catch (e) {
          parsed = body;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          cookies: setCookieHeader,
          data: parsed
        });
      });
    });

    req.on('error', err => reject(err));

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

const runVerificationTests = async () => {
  console.log('\n=====================================================');
  console.log(' STARTING COMPREHENSIVE AUTOMATED VERIFICATION TESTS');
  console.log('=====================================================\n');

  try {
    // 1. Test Public Registration (Pending Workflow)
    console.log('Test 1: User Registration (Must create account as PENDING)...');
    const regRes = await makeRequest('/auth/register', 'POST', {
      name: 'Vikram Kumar',
      email: 'vikram.kumar@campusflow.edu',
      password: 'password123'
    });
    console.log('Registration Status:', regRes.status);
    console.log('Registration Response:', regRes.data);
    if (regRes.status !== 201 || regRes.data.status !== 'pending') {
      throw new Error('Registration did not create pending user as expected!');
    }
    console.log('✔ Test 1 PASSED: User registered with PENDING status.\n');

    // 2. Test Pending User Login (Must return 403 Forbidden with Pending status)
    console.log('Test 2: Pending User Login (Must block access)...');
    const pendingLogin = await makeRequest('/auth/login', 'POST', {
      email: 'vikram.kumar@campusflow.edu',
      password: 'password123'
    });
    console.log('Pending Login Status:', pendingLogin.status);
    console.log('Pending Login Response:', pendingLogin.data);
    if (pendingLogin.status !== 403 || pendingLogin.data.status !== 'pending') {
      throw new Error('Pending user login was not blocked properly!');
    }
    console.log('✔ Test 2 PASSED: Pending user login properly blocked.\n');

    // 3. Test Admin Login
    console.log('Test 3: Admin Login...');
    const adminLogin = await makeRequest('/auth/login', 'POST', {
      email: 'anita.rao@campusflow.edu',
      password: 'admin123'
    });
    console.log('Admin Login Status:', adminLogin.status);
    if (adminLogin.status !== 200 || adminLogin.data.user.role !== 'admin') {
      throw new Error('Admin login failed!');
    }
    const adminCookie = adminLogin.cookies[0];
    console.log('✔ Test 3 PASSED: Admin logged in successfully.\n');

    // 4. Admin Review Pending Registrations
    console.log('Test 4: Admin Fetch Pending Registrations...');
    const pendingListRes = await makeRequest('/admin/pending-users', 'GET', null, adminCookie);
    console.log('Pending Registrations:', pendingListRes.data);
    const newApplicant = pendingListRes.data.users.find(u => u.email === 'vikram.kumar@campusflow.edu');
    if (!newApplicant) {
      throw new Error('Newly registered user not found in admin pending list!');
    }
    console.log('✔ Test 4 PASSED: Admin found applicant in pending list.\n');

    // 5. Admin Approve User and Assign Student Role
    console.log('Test 5: Admin Approves Applicant and Assigns Student Role...');
    const approveRes = await makeRequest(`/admin/users/${newApplicant.id}/approve`, 'POST', { role: 'student' }, adminCookie);
    console.log('Approve Response:', approveRes.data);
    if (approveRes.status !== 200) {
      throw new Error('Admin user approval failed!');
    }
    console.log('✔ Test 5 PASSED: Admin approved user and assigned Student role.\n');

    // 6. Approved Student Login
    console.log('Test 6: Approved Student Login...');
    const studentLogin = await makeRequest('/auth/login', 'POST', {
      email: 'vikram.kumar@campusflow.edu',
      password: 'password123'
    });
    console.log('Student Login Status:', studentLogin.status);
    console.log('Student Data:', studentLogin.data.user);
    if (studentLogin.status !== 200 || studentLogin.data.user.role !== 'student' || studentLogin.data.user.status !== 'active') {
      throw new Error('Approved student failed to log in!');
    }
    const studentCookie = studentLogin.cookies[0];
    console.log('✔ Test 6 PASSED: Approved student logged in successfully.\n');

    // 7. Student Document Request Submission
    console.log('Test 7: Student Submits Document Request...');
    const docRes = await makeRequest('/requests', 'POST', {
      type: 'Bonafide Certificate',
      purpose: 'Passport Application',
      organization: 'Regional Passport Office',
      description: 'Requesting bonafide certificate for passport application process.'
    }, studentCookie);
    console.log('Document Request Status:', docRes.status);
    console.log('Document Request Response:', docRes.data);
    if (docRes.status !== 201) {
      throw new Error('Document request creation failed!');
    }
    console.log('✔ Test 7 PASSED: Document request created successfully.\n');

    // 8. AI Chatbot API Interaction
    console.log('Test 8: Student Uses AI Chatbot API...');
    const chatRes = await makeRequest('/chat/message', 'POST', {
      message: 'How do I track my Bonafide Certificate request status?'
    }, studentCookie);
    console.log('Chat API Status:', chatRes.status);
    console.log('Chat API AI Response:', chatRes.data.botMessage);
    if (chatRes.status !== 200 || !chatRes.data.botMessage) {
      throw new Error('Chatbot API call failed!');
    }
    console.log('✔ Test 8 PASSED: AI Chatbot returned response.\n');

    // 9. RBAC Security Check: Student accessing Admin route (Must return 403 Forbidden)
    console.log('Test 9: RBAC Security Enforcement (Student accessing Admin Route)...');
    const rbacRes = await makeRequest('/admin/pending-users', 'GET', null, studentCookie);
    console.log('RBAC Check Status:', rbacRes.status);
    if (rbacRes.status !== 403) {
      throw new Error('RBAC check failed! Student was allowed to access Admin endpoint!');
    }
    console.log('✔ Test 9 PASSED: Server-side RBAC correctly blocked unauthorized student access.\n');

    console.log('=====================================================');
    console.log(' ALL 9 AUTOMATED VERIFICATION TESTS PASSED PERFECTLY!');
    console.log('=====================================================\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Verification Test Failed:', err.message);
    process.exit(1);
  }
};

// Wait 2 seconds for server startup before running tests
setTimeout(runVerificationTests, 2500);
