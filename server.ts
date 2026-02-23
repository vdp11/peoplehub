// ... imports
import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('hr_system.db');

// External API Configuration
const EXTERNAL_API_BASE = 'https://hrms-dk.jh.frappe.cloud';
// Using Basic Auth as requested by user (Administrator:admin)
const EXTERNAL_AUTH_HEADER = 'Basic ' + Buffer.from('Administrator:admin').toString('base64');
const EXTERNAL_API_KEY = 'e4833befa7f086b';
const EXTERNAL_API_SECRET = '747eb78d0d2220e';

// Helper to fetch from external API
async function fetchExternal(resource: string, fields: string[] = ['*']) {
  try {
    const fieldParam = JSON.stringify(fields);
    const url = `${EXTERNAL_API_BASE}/api/resource/${resource}?fields=${encodeURIComponent(fieldParam)}&limit_page_length=100`;
    console.log(`Fetching external: ${url}`);

    const response = await fetch(url, {
      headers: {
        'Authorization': `token ${EXTERNAL_API_KEY}:${EXTERNAL_API_SECRET}`,
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      console.error(`External API Error: ${response.status} ${response.statusText}`);
      const text = await response.text();
      console.error(text);
      return null;
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('External fetch failed:', error);
    return null;
  }
}

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL,
    salary INTEGER NOT NULL,
    join_date TEXT NOT NULL,
    status TEXT DEFAULT 'Active'
  );

  CREATE TABLE IF NOT EXISTS applicants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    position TEXT NOT NULL,
    status TEXT DEFAULT 'Applied',
    applied_date TEXT DEFAULT CURRENT_DATE,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS payroll (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    pay_period TEXT NOT NULL,
    salary_paid INTEGER NOT NULL,
    payment_date TEXT DEFAULT CURRENT_DATE,
    status TEXT DEFAULT 'Completed',
    FOREIGN KEY(employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    clock_in TEXT,
    clock_out TEXT,
    status TEXT DEFAULT 'Present',
    FOREIGN KEY(employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS leaves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'Pending',
    FOREIGN KEY(employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    category TEXT NOT NULL,
    amount INTEGER NOT NULL,
    date TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'Pending',
    FOREIGN KEY(employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS lifecycle_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    event_date TEXT NOT NULL,
    description TEXT,
    FOREIGN KEY(employee_id) REFERENCES employees(id)
  );
`);

// Seed initial data if empty
const employeeCount = db.prepare('SELECT count(*) as count FROM employees').get() as { count: number };
if (employeeCount.count === 0) {
  const insertEmployee = db.prepare('INSERT INTO employees (name, email, role, department, salary, join_date) VALUES (?, ?, ?, ?, ?, ?)');
  insertEmployee.run('Alice Johnson', 'alice@nexus.com', 'Software Engineer', 'Engineering', 85000, '2023-01-15');
  insertEmployee.run('Bob Smith', 'bob@nexus.com', 'HR Manager', 'Human Resources', 75000, '2022-11-01');
  insertEmployee.run('Charlie Davis', 'charlie@nexus.com', 'Product Designer', 'Design', 80000, '2023-03-10');
}

const applicantCount = db.prepare('SELECT count(*) as count FROM applicants').get() as { count: number };
if (applicantCount.count === 0) {
  const insertApplicant = db.prepare('INSERT INTO applicants (name, email, position, status, notes) VALUES (?, ?, ?, ?, ?)');
  insertApplicant.run('David Wilson', 'david@example.com', 'Frontend Developer', 'Interview', 'Strong React skills');
  insertApplicant.run('Eva Green', 'eva@example.com', 'Marketing Specialist', 'Applied', 'Review portfolio');
}

// Seed Attendance
const attendanceCount = db.prepare('SELECT count(*) as count FROM attendance').get() as { count: number };
if (attendanceCount.count === 0) {
  const insertAttendance = db.prepare('INSERT INTO attendance (employee_id, date, clock_in, clock_out, status) VALUES (?, ?, ?, ?, ?)');
  insertAttendance.run(1, '2023-10-25', '09:00', '17:00', 'Present');
  insertAttendance.run(1, '2023-10-26', '09:15', '17:10', 'Present');
  insertAttendance.run(2, '2023-10-25', '08:50', '16:50', 'Present');
}

// Seed Leaves
const leaveCount = db.prepare('SELECT count(*) as count FROM leaves').get() as { count: number };
if (leaveCount.count === 0) {
  const insertLeave = db.prepare('INSERT INTO leaves (employee_id, type, start_date, end_date, reason, status) VALUES (?, ?, ?, ?, ?, ?)');
  insertLeave.run(1, 'Vacation', '2023-11-20', '2023-11-24', 'Family trip', 'Approved');
  insertLeave.run(3, 'Sick', '2023-10-10', '2023-10-11', 'Flu', 'Approved');
}

// Seed Expenses
const expenseCount = db.prepare('SELECT count(*) as count FROM expenses').get() as { count: number };
if (expenseCount.count === 0) {
  const insertExpense = db.prepare('INSERT INTO expenses (employee_id, category, amount, date, description, status) VALUES (?, ?, ?, ?, ?, ?)');
  insertExpense.run(2, 'Travel', 150, '2023-10-05', 'Client meeting transport', 'Approved');
  insertExpense.run(1, 'Equipment', 1200, '2023-09-15', 'New Laptop', 'Approved');
}

// Seed Lifecycle
const lifecycleCount = db.prepare('SELECT count(*) as count FROM lifecycle_events').get() as { count: number };
if (lifecycleCount.count === 0) {
  const insertLifecycle = db.prepare('INSERT INTO lifecycle_events (employee_id, event_type, event_date, description) VALUES (?, ?, ?, ?)');
  insertLifecycle.run(1, 'Onboarding', '2023-01-15', 'Joined as Software Engineer');
  insertLifecycle.run(1, 'Promotion', '2023-07-01', 'Promoted to Senior Software Engineer');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes

  // Employees - Hybrid Approach
  app.get('/api/employees', async (req, res) => {
    // Get local data first
    const stmt = db.prepare('SELECT * FROM employees ORDER BY id DESC');
    const localEmployees = stmt.all();

    // Try external
    const externalData = await fetchExternal('Employee', ['name', 'employee_name', 'company_email', 'designation', 'department', 'date_of_joining', 'status']);

    if (externalData && Array.isArray(externalData)) {
      const mapped = externalData.map((emp: any) => ({
        id: emp.name, // "HR-EMP-001"
        name: emp.employee_name,
        email: emp.company_email || `${emp.name}@example.com`,
        role: emp.designation || 'Employee',
        department: emp.department || 'General',
        salary: 0, // Salary is sensitive/separate in ERPNext
        join_date: emp.date_of_joining || new Date().toISOString().split('T')[0],
        status: emp.status
      }));
      return res.json([...localEmployees, ...mapped]);
    }

    res.json(localEmployees);
  });

  app.post('/api/employees', (req, res) => {
    const { name, email, role, department, salary, join_date } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO employees (name, email, role, department, salary, join_date) VALUES (?, ?, ?, ?, ?, ?)');
      const info = stmt.run(name, email, role, department, Number(salary) || 0, join_date);

      // Auto-create onboarding event
      const lifecycleStmt = db.prepare('INSERT INTO lifecycle_events (employee_id, event_type, event_date, description) VALUES (?, ?, ?, ?)');
      lifecycleStmt.run(info.lastInsertRowid, 'Onboarding', join_date, `Joined as ${role}`);

      res.json({ id: info.lastInsertRowid, ...req.body });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put('/api/employees/:id', (req, res) => {
    const { name, email, role, department, salary, status } = req.body;
    const { id } = req.params;
    try {
      const stmt = db.prepare('UPDATE employees SET name = ?, email = ?, role = ?, department = ?, salary = ?, status = ? WHERE id = ?');
      stmt.run(name, email, role, department, salary, status, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Applicants
  app.get('/api/applicants', async (req, res) => {
    const stmt = db.prepare('SELECT * FROM applicants ORDER BY id DESC');
    const localApplicants = stmt.all();

    const externalData = await fetchExternal('Job Applicant', ['name', 'applicant_name', 'email_id', 'job_title', 'status']);

    if (externalData && Array.isArray(externalData)) {
      const mapped = externalData.map((app: any) => ({
        id: app.name,
        name: app.applicant_name,
        email: app.email_id,
        position: app.job_title,
        status: app.status === 'Open' ? 'Applied' : app.status, // Map status
        applied_date: new Date().toISOString().split('T')[0], // Not always available in list
        notes: ''
      }));
      return res.json([...localApplicants, ...mapped]);
    }

    res.json(localApplicants);
  });

  app.post('/api/applicants', (req, res) => {
    const { name, email, position, notes } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO applicants (name, email, position, notes) VALUES (?, ?, ?, ?)');
      const info = stmt.run(name, email, position, notes);
      res.json({ id: info.lastInsertRowid, ...req.body, status: 'Applied', applied_date: new Date().toISOString().split('T')[0] });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put('/api/applicants/:id/status', (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    try {
      const stmt = db.prepare('UPDATE applicants SET status = ? WHERE id = ?');
      stmt.run(status, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Payroll
  app.get('/api/payroll', (req, res) => {
    const stmt = db.prepare(`
      SELECT p.*, e.name as employee_name, e.role, e.department 
      FROM payroll p 
      JOIN employees e ON p.employee_id = e.id 
      ORDER BY p.payment_date DESC
    `);
    const payrolls = stmt.all();
    res.json(payrolls);
  });

  app.post('/api/payroll/process', (req, res) => {
    const { employee_id, pay_period, salary_paid } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO payroll (employee_id, pay_period, salary_paid) VALUES (?, ?, ?)');
      const info = stmt.run(employee_id, pay_period, salary_paid);
      res.json({ id: info.lastInsertRowid, success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Attendance
  app.get('/api/attendance', async (req, res) => {
    const stmt = db.prepare(`
      SELECT a.*, e.name as employee_name 
      FROM attendance a 
      JOIN employees e ON a.employee_id = e.id 
      ORDER BY a.date DESC, a.clock_in DESC
    `);
    const localAttendance = stmt.all();

    const externalData = await fetchExternal('Attendance', ['name', 'employee', 'employee_name', 'attendance_date', 'in_time', 'out_time', 'status']);

    if (externalData && Array.isArray(externalData)) {
      const mapped = externalData.map((att: any) => ({
        id: att.name,
        employee_id: att.employee,
        employee_name: att.employee_name,
        date: att.attendance_date,
        clock_in: att.in_time ? att.in_time.split(' ')[1] : '', // Extract time if datetime
        clock_out: att.out_time ? att.out_time.split(' ')[1] : '',
        status: att.status
      }));
      return res.json([...localAttendance, ...mapped]);
    }

    res.json(localAttendance);
  });

  app.post('/api/attendance', (req, res) => {
    const { employee_id, date, clock_in, clock_out, status } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO attendance (employee_id, date, clock_in, clock_out, status) VALUES (?, ?, ?, ?, ?)');
      const info = stmt.run(employee_id, date, clock_in, clock_out, status);
      res.json({ id: info.lastInsertRowid, success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Leaves
  app.get('/api/leaves', async (req, res) => {
    const stmt = db.prepare(`
      SELECT l.*, e.name as employee_name 
      FROM leaves l 
      JOIN employees e ON l.employee_id = e.id 
      ORDER BY l.start_date DESC
    `);
    const localLeaves = stmt.all();

    const externalData = await fetchExternal('Leave Application', ['name', 'employee', 'employee_name', 'leave_type', 'from_date', 'to_date', 'description', 'status']);

    if (externalData && Array.isArray(externalData)) {
      const mapped = externalData.map((leave: any) => ({
        id: leave.name,
        employee_id: leave.employee,
        employee_name: leave.employee_name,
        type: leave.leave_type,
        start_date: leave.from_date,
        end_date: leave.to_date,
        reason: leave.description,
        status: leave.status
      }));
      return res.json([...localLeaves, ...mapped]);
    }

    res.json(localLeaves);
  });

  app.post('/api/leaves', (req, res) => {
    const { employee_id, type, start_date, end_date, reason } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO leaves (employee_id, type, start_date, end_date, reason) VALUES (?, ?, ?, ?, ?)');
      const info = stmt.run(employee_id, type, start_date, end_date, reason);
      res.json({ id: info.lastInsertRowid, success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put('/api/leaves/:id/status', (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    try {
      const stmt = db.prepare('UPDATE leaves SET status = ? WHERE id = ?');
      stmt.run(status, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Expenses
  app.get('/api/expenses', async (req, res) => {
    const stmt = db.prepare(`
      SELECT ex.*, e.name as employee_name 
      FROM expenses ex 
      JOIN employees e ON ex.employee_id = e.id 
      ORDER BY ex.date DESC
    `);
    const localExpenses = stmt.all();

    const externalData = await fetchExternal('Expense Claim', ['name', 'employee', 'employee_name', 'total_claimed_amount', 'posting_date', 'remark', 'approval_status']);

    if (externalData && Array.isArray(externalData)) {
      const mapped = externalData.map((exp: any) => ({
        id: exp.name,
        employee_id: exp.employee,
        employee_name: exp.employee_name,
        category: 'General', // ERPNext expenses have child table for details, simplified here
        amount: exp.total_claimed_amount,
        date: exp.posting_date,
        description: exp.remark,
        status: exp.approval_status
      }));
      return res.json([...localExpenses, ...mapped]);
    }

    res.json(localExpenses);
  });

  app.post('/api/expenses', (req, res) => {
    const { employee_id, category, amount, date, description } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO expenses (employee_id, category, amount, date, description) VALUES (?, ?, ?, ?, ?)');
      const info = stmt.run(employee_id, category, amount, date, description);
      res.json({ id: info.lastInsertRowid, success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put('/api/expenses/:id/status', (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    try {
      const stmt = db.prepare('UPDATE expenses SET status = ? WHERE id = ?');
      stmt.run(status, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Lifecycle
  app.get('/api/lifecycle', (req, res) => {
    const stmt = db.prepare(`
      SELECT le.*, e.name as employee_name 
      FROM lifecycle_events le 
      JOIN employees e ON le.employee_id = e.id 
      ORDER BY le.event_date DESC
    `);
    const events = stmt.all();
    res.json(events);
  });

  app.post('/api/lifecycle', (req, res) => {
    const { employee_id, event_type, event_date, description } = req.body;
    try {
      const stmt = db.prepare('INSERT INTO lifecycle_events (employee_id, event_type, event_date, description) VALUES (?, ?, ?, ?)');
      const info = stmt.run(employee_id, event_type, event_date, description);
      res.json({ id: info.lastInsertRowid, success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static file serving (if built)
    app.use(express.static(path.join(__dirname, 'dist')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
