const express = require('express');
const { Op } = require('sequelize');
const router = express.Router();
const { Job, JobApplication, User } = require('../models');
const { auth } = require('../middleware/auth');

// Get all jobs with filtering and pagination
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      jobType, 
      workMode, 
      location, 
      status = 'Published',
      search,
      featured,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = {
      isActive: true
    };
    
    // Status filtering - admins can see all jobs, students only see published
    if (status !== 'all') {
      whereClause.status = status;
    } else if (req.user.userType !== 'admin') {
      // Non-admin users trying to access all jobs should only see published
      whereClause.status = 'Published';
    }
    
    // Application deadline filtering - only apply for non-draft jobs
    if (status !== 'Draft' && status !== 'all') {
      whereClause.applicationDeadline = {
        [Op.gte]: new Date() // Only show jobs with future deadlines
      };
    }

    // Add filters
    if (jobType) whereClause.jobType = jobType;
    if (workMode) whereClause.workMode = workMode;
    if (location) {
      whereClause.location = {
        [Op.like]: `%${location}%`
      };
    }
    if (featured) whereClause.featured = featured === 'true';
    
    // Search functionality
    if (search) {
      whereClause[Op.or] = [
        { jobTitle: { [Op.like]: `%${search}%` } },
        { companyName: { [Op.like]: `%${search}%` } },
        { jobDescription: { [Op.like]: `%${search}%` } }
      ];
    }

  // For students, filter by eligible departments and years
  if (req.user.userType === 'student') {
    const studentDept = req.user.department;
    const studentYear = req.user.year;
    
    // Department eligibility check - use PostgreSQL JSONB containment
    const deptConditions = [];
    if (studentDept) {
      deptConditions.push(
        { eligibleDepartments: { [Op.is]: null } }, // No restriction (all departments)
        { eligibleDepartments: { [Op.eq]: [] } }, // Empty array means all departments
        require('sequelize').literal(`eligible_departments @> '"${studentDept}"'`)
      );
    }
    
    // Year eligibility check - use PostgreSQL JSONB containment
    const yearConditions = [];
    if (studentYear) {
      yearConditions.push(
        { eligibleYears: { [Op.is]: null } }, // No restriction (all years)
        { eligibleYears: { [Op.eq]: [] } }, // Empty array means all years
        require('sequelize').literal(`eligible_years @> '${studentYear}'`)
      );
    }
    
    // Apply filters only if student has department or year info
    if (deptConditions.length > 0 && yearConditions.length > 0) {
      whereClause[Op.and] = [
        { [Op.or]: deptConditions },
        { [Op.or]: yearConditions }
      ];
    }
  }

    const jobs = await Job.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['firstName', 'lastName', 'email']
        }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Parse JSON fields and include application status for students
    const serializedJobs = [];
    for (let job of jobs.rows) {
      // Parse JSON string fields to arrays
      const parseJsonField = (field) => {
        try {
          return typeof field === 'string' ? JSON.parse(field) : field;
        } catch (e) {
          return field; // Return original if parsing fails
        }
      };
      
      // Get plain object with all fields including id
      const jobData = job.toJSON();
      
      // Parse JSONB fields
      jobData.requiredSkills = parseJsonField(jobData.requiredSkills);
      jobData.preferredSkills = parseJsonField(jobData.preferredSkills);
      jobData.eligibleDepartments = parseJsonField(jobData.eligibleDepartments);
      jobData.eligibleYears = parseJsonField(jobData.eligibleYears);
      
      // For students, include application status
      if (req.user.userType === 'student') {
        const application = await JobApplication.findOne({
          where: {
            studentId: req.user.id,
            jobId: jobData.id
          }
        });
        jobData.applicationStatus = application ? application.status : null;
        jobData.hasApplied = !!application;
      }
      
      serializedJobs.push(jobData);
    }

    res.json({
      success: true,
      data: {
        jobs: serializedJobs,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(jobs.count / limit),
          totalJobs: jobs.count,
          hasNextPage: offset + jobs.rows.length < jobs.count,
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Lightweight HTML parser tool placed BEFORE dynamic :id route so it doesn't get captured
router.get('/parser', (req, res) => {
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Placement Message Parser</title>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu;max-width:1200px;margin:20px auto;padding:0 16px}
    textarea{width:100%;min-height:160px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    pre{background:#111;color:#eee;padding:12px;overflow:auto}
    input,select,button{padding:8px;font-size:14px}
    label{display:block;margin:8px 0 4px}
    fieldset{margin:10px 0;padding:10px;border:1px solid #ccc}
    legend{font-weight:600}
    .row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .actions{display:flex;gap:8px;margin-top:10px}
    small.mono{font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;color:#666}
  </style>
</head>
<body>
  <h2>Placement Message Parser</h2>
  <p>Paste incoming placement/company message. Parse it, review/adjust required fields, then create a Job. Any missing fields will default automatically on submit.</p>
  <fieldset>
    <legend>Input</legend>
    <label>Message</label>
    <textarea id="msg" placeholder="Paste message here..."></textarea>
    <div class="row">
      <div>
        <label>Fallback deadline days (used if not found)</label>
        <input type="number" id="days" value="5" min="1" max="30"/>
      </div>
      <div>
        <label>Bearer token in localStorage key "token"</label>
        <div><small class="mono">localStorage.setItem('token', '...jwt...')</small></div>
      </div>
    </div>
    <div class="actions">
      <button id="parseBtn">Parse</button>
      <button id="applyDefaultsBtn" type="button">Apply Defaults to Empty Fields</button>
    </div>
  </fieldset>

  <div class="grid">
    <div>
      <fieldset>
        <legend>Review & Edit Required Fields</legend>
        <label>Job Title</label>
        <input id="jobTitle" placeholder="Placement Opportunity" />

        <label>Company Name</label>
        <input id="companyName" placeholder="TBD" />

        <div class="row">
          <div>
            <label>Job Type</label>
            <select id="jobType">
              <option>Internship</option>
              <option selected>Full-Time</option>
              <option>Part-Time</option>
              <option>Contract</option>
            </select>
          </div>
          <div>
            <label>Work Mode</label>
            <select id="workMode">
              <option>Remote</option>
              <option>On-Site</option>
              <option selected>Hybrid</option>
            </select>
          </div>
        </div>

        <label>Location</label>
        <input id="location" placeholder="Pune" />

        <label>Application Deadline</label>
        <input id="applicationDeadline" type="date" />

        <label>Job Description</label>
        <textarea id="jobDescription" placeholder="Full message will be used if unspecified"></textarea>

        <label>Required Skills (comma-separated)</label>
        <input id="requiredSkills" placeholder="Communication, Teamwork" />

        <div class="row">
          <div>
            <label>Salary Min (INR)</label>
            <input id="salaryMin" type="number" step="1" min="0" />
          </div>
          <div>
            <label>Salary Max (INR)</label>
            <input id="salaryMax" type="number" step="1" min="0" />
          </div>
        </div>

        <div class="row">
          <div>
            <label>Currency</label>
            <input id="currency" value="INR" />
          </div>
          <div>
            <label>Job URL</label>
            <input id="jobUrl" />
          </div>
        </div>

        <div class="row">
          <div>
            <label>Status</label>
            <select id="status">
              <option selected>Draft</option>
              <option>Published</option>
              <option>Closed</option>
              <option>Cancelled</option>
            </select>
          </div>
          <div>
            <label>Priority</label>
            <select id="priority">
              <option>Low</option>
              <option selected>Medium</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
          </div>
        </div>
        <div>
          <label><input type="checkbox" id="featured"/> Featured</label>
        </div>

        <div class="actions">
          <button id="createBtn" type="button">Create Job</button>
        </div>
      </fieldset>
    </div>

    <div>
      <fieldset>
        <legend>Parsed Output</legend>
        <pre id="out">{}</pre>
      </fieldset>
      <fieldset>
        <legend>Create Job Response</legend>
        <pre id="createOut">{}</pre>
      </fieldset>
    </div>
  </div>

  <script>
    let lastParsed = null;

    function toDateInputValue(d){
      if(!d) return '';
      const dt = new Date(d);
      if (isNaN(dt)) return '';
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth()+1).padStart(2,'0');
      const dd = String(dt.getDate()).padStart(2,'0');
return yyyy + '-' + mm + '-' + dd;
    }

    function setFormFromParsed(p){
      document.getElementById('jobTitle').value = p.jobTitle || '';
      document.getElementById('companyName').value = p.companyName || '';
      document.getElementById('jobType').value = p.jobType || 'Full-Time';
      document.getElementById('workMode').value = p.workMode || 'Hybrid';
      document.getElementById('location').value = p.location || '';
      document.getElementById('applicationDeadline').value = toDateInputValue(p.applicationDeadline);
      document.getElementById('jobDescription').value = p.jobDescription || '';
      const skills = Array.isArray(p.requiredSkills) ? p.requiredSkills.join(', ') : '';
      document.getElementById('requiredSkills').value = skills;
      document.getElementById('salaryMin').value = p.salaryMin || '';
      document.getElementById('salaryMax').value = p.salaryMax || '';
      document.getElementById('currency').value = p.currency || 'INR';
      document.getElementById('jobUrl').value = p.jobUrl || '';
      document.getElementById('status').value = p.status || 'Draft';
      document.getElementById('priority').value = p.priority || 'Medium';
      document.getElementById('featured').checked = !!p.featured;
    }

    function applyDefaultsToEmpty(){
      const fallbackDays = parseInt(document.getElementById('days').value)||5;
      const today = new Date();
      today.setDate(today.getDate()+fallbackDays);

      const title = document.getElementById('jobTitle');
      if(!title.value.trim()) title.value = 'Placement Opportunity';

      const company = document.getElementById('companyName');
      if(!company.value.trim()) company.value = 'TBD';

      const workMode = document.getElementById('workMode');
      if(!workMode.value) workMode.value = 'Hybrid';

      const jobType = document.getElementById('jobType');
      if(!jobType.value) jobType.value = 'Full-Time';

      const location = document.getElementById('location');
      if(!location.value.trim()) location.value = 'Pune';

      const deadline = document.getElementById('applicationDeadline');
      if(!deadline.value) deadline.value = toDateInputValue(today);

      const desc = document.getElementById('jobDescription');
      if(!desc.value.trim()) desc.value = (document.getElementById('msg').value || (lastParsed && lastParsed.jobDescription) || '').trim();

      const skills = document.getElementById('requiredSkills');
      if(!skills.value.trim()) skills.value = 'Communication, Teamwork';

      const currency = document.getElementById('currency');
      if(!currency.value.trim()) currency.value = 'INR';

      const status = document.getElementById('status');
      if(!status.value) status.value = 'Draft';

      const priority = document.getElementById('priority');
      if(!priority.value) priority.value = 'Medium';
    }

    async function parseNow(){
      const message = document.getElementById('msg').value;
      const fallbackDeadlineDays = parseInt(document.getElementById('days').value)||5;
const url = window.location.origin + '/api/jobs/parse-message?minimal=1' + (localStorage.getItem('provider') ? ('&provider=' + encodeURIComponent(localStorage.getItem('provider'))) : '');
      const res = await fetch(url,{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':(localStorage.getItem('token')?('Bearer '+localStorage.getItem('token')):'')},
        body: JSON.stringify({message,fallbackDeadlineDays})
      });
      const data = await res.json();
      document.getElementById('out').textContent = JSON.stringify(data, null, 2);
      if(data && data.success && data.data){
        lastParsed = data.data.parsed || data.data;
        setFormFromParsed(lastParsed);
      }
    }

    function collectPayload(){
      // Ensure defaults are applied for empties before collect
      applyDefaultsToEmpty();

      const p = {
        jobTitle: document.getElementById('jobTitle').value.trim(),
        companyName: document.getElementById('companyName').value.trim(),
        jobType: document.getElementById('jobType').value,
        workMode: document.getElementById('workMode').value,
        location: document.getElementById('location').value.trim(),
        jobDescription: document.getElementById('jobDescription').value.trim(),
        requiredSkills: document.getElementById('requiredSkills').value.split(',').map(s=>s.trim()).filter(Boolean),
        salaryMin: document.getElementById('salaryMin').value ? parseInt(document.getElementById('salaryMin').value,10) : null,
        salaryMax: document.getElementById('salaryMax').value ? parseInt(document.getElementById('salaryMax').value,10) : null,
        currency: document.getElementById('currency').value.trim() || 'INR',
        applicationDeadline: new Date(document.getElementById('applicationDeadline').value).toISOString(),
        jobUrl: document.getElementById('jobUrl').value.trim() || null,
        status: document.getElementById('status').value,
        priority: document.getElementById('priority').value,
        featured: document.getElementById('featured').checked,
        // Keep open by default; can be extended later with UI controls
        eligibleDepartments: null,
        eligibleYears: null,
        minCGPA: null,
        responsibilities: null,
        preferredSkills: []
      };
      if(!p.requiredSkills.length) p.requiredSkills = ['Communication','Teamwork'];
      return p;
    }

    async function createJob(){
      const payload = collectPayload();
      const res = await fetch(window.location.origin + '/api/jobs',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':(localStorage.getItem('token')?('Bearer '+localStorage.getItem('token')):'')},
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      document.getElementById('createOut').textContent = JSON.stringify(data, null, 2);
    }

    document.getElementById('parseBtn').addEventListener('click', parseNow);
    document.getElementById('applyDefaultsBtn').addEventListener('click', applyDefaultsToEmpty);
    document.getElementById('createBtn').addEventListener('click', createJob);
  </script>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

// Get single job by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const job = await Job.findOne({
      where: { 
        id: req.params.id,
        isActive: true
      },
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['firstName', 'lastName', 'email']
        },
        {
          model: JobApplication,
          as: 'applications',
          where: req.user.userType === 'admin' ? {} : { studentId: req.user.id },
          required: false,
          include: [{
            model: User,
            as: 'student',
            attributes: ['firstName', 'lastName', 'email', 'studentId', 'rollNumber']
          }]
        }
      ]
    });

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Parse JSON string fields to arrays
    const parseJsonField = (field) => {
      try {
        return typeof field === 'string' ? JSON.parse(field) : field;
      } catch (e) {
        return field; // Return original if parsing fails
      }
    };
    
    // Get plain object with all fields including id
    const jobData = job.toJSON();
    
    // Parse JSONB fields
    jobData.requiredSkills = parseJsonField(jobData.requiredSkills);
    jobData.preferredSkills = parseJsonField(jobData.preferredSkills);
    jobData.eligibleDepartments = parseJsonField(jobData.eligibleDepartments);
    jobData.eligibleYears = parseJsonField(jobData.eligibleYears);

    // For students, check eligibility and application status
    if (req.user.userType === 'student') {
      const application = await JobApplication.findOne({
        where: {
          studentId: req.user.id,
          jobId: jobData.id
        }
      });
      
      jobData.applicationStatus = application ? application.status : null;
      jobData.hasApplied = !!application;
      
      // Check eligibility
      const isEligibleDept = !jobData.eligibleDepartments || 
        jobData.eligibleDepartments.includes(req.user.department);
      const isEligibleYear = !jobData.eligibleYears || 
        jobData.eligibleYears.includes(req.user.year);
      const isEligibleCGPA = !jobData.minCGPA || 
        (req.user.currentCGPA && req.user.currentCGPA >= jobData.minCGPA);
      
      // Improved CGPA handling - if student has no CGPA, allow jobs with no CGPA requirement
      const isEligible = isEligibleDept && isEligibleYear && isEligibleCGPA;
      jobData.isEligible = isEligible;
      jobData.eligibilityReasons = [];
      
      if (!isEligibleDept) jobData.eligibilityReasons.push('Department not eligible');
      if (!isEligibleYear) jobData.eligibilityReasons.push('Academic year not eligible');
      if (!isEligibleCGPA) jobData.eligibilityReasons.push('CGPA requirement not met');
    }

    res.json({
      success: true,
      data: jobData
    });
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Create new job (Admin only)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const jobData = {
      ...req.body,
      createdBy: req.user.id,
      publishedAt: req.body.status === 'Published' ? new Date() : null
    };

    const job = await Job.create(jobData);

    res.status(201).json({
      success: true,
      message: 'Job created successfully',
      data: job
    });
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update job (Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const job = await Job.findByPk(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const updateData = {
      ...req.body,
      updatedBy: req.user.id
    };

    // Set published timestamp if status changed to Published
    if (req.body.status === 'Published' && job.status !== 'Published') {
      updateData.publishedAt = new Date();
    }

    // Set closed timestamp if status changed to Closed
    if (req.body.status === 'Closed' && job.status !== 'Closed') {
      updateData.closedAt = new Date();
    }

    await job.update(updateData);

    res.json({
      success: true,
      message: 'Job updated successfully',
      data: job
    });
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete job (Admin only) - Permanently removes from database
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const job = await Job.findByPk(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Check if job has applications
    const applicationCount = await JobApplication.count({ where: { jobId: job.id } });
    if (applicationCount > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Cannot delete job with ${applicationCount} application(s). Please close the job instead.`
      });
    }

    // Actually delete the job from database
    await job.destroy();

    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get job statistics (Admin only)
router.get('/stats/overview', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const totalJobs = await Job.count({ where: { isActive: true } });
    const publishedJobs = await Job.count({ 
      where: { status: 'Published', isActive: true } 
    });
    const draftJobs = await Job.count({ 
      where: { status: 'Draft', isActive: true } 
    });
    const closedJobs = await Job.count({ 
      where: { status: 'Closed', isActive: true } 
    });
    
    const totalApplications = await JobApplication.count({
      where: { isActive: true }
    });
    const pendingApplications = await JobApplication.count({
      where: { status: 'Applied', isActive: true }
    });
    const selectedApplications = await JobApplication.count({
      where: { status: 'Selected', isActive: true }
    });

    // Jobs by type
    const jobsByType = await Job.findAll({
      attributes: [
        'jobType',
        [Job.sequelize.fn('COUNT', Job.sequelize.col('id')), 'count']
      ],
      where: { isActive: true },
      group: ['jobType']
    });

    // Recent applications
    const recentApplications = await JobApplication.findAll({
      limit: 10,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['firstName', 'lastName', 'email', 'department', 'year']
        },
        {
          model: Job,
          as: 'job',
          attributes: ['jobTitle', 'companyName']
        }
      ]
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalJobs,
          publishedJobs,
          draftJobs,
          closedJobs,
          totalApplications,
          pendingApplications,
          selectedApplications
        },
        jobsByType,
        recentApplications
      }
    });
  } catch (error) {
    console.error('Error fetching job stats:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Publish job (Admin only)
router.put('/:id/publish', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const job = await Job.findByPk(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (job.status === 'Published') {
      return res.status(400).json({ success: false, message: 'Job is already published' });
    }

    await job.update({
      status: 'Published',
      publishedAt: new Date(),
      updatedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Job published successfully',
      data: job
    });
  } catch (error) {
    console.error('Error publishing job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Deactivate job (Admin only) - Soft delete by setting isActive to false
router.put('/:id/deactivate', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const job = await Job.findByPk(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (!job.isActive) {
      return res.status(400).json({ success: false, message: 'Job is already deactivated' });
    }

    await job.update({
      isActive: false,
      status: 'Cancelled',
      closedAt: new Date(),
      updatedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Job deactivated successfully',
      data: job
    });
  } catch (error) {
    console.error('Error deactivating job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Close job (Admin only)
router.put('/:id/close', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const job = await Job.findByPk(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (job.status === 'Closed') {
      return res.status(400).json({ success: false, message: 'Job is already closed' });
    }

    await job.update({
      status: 'Closed',
      closedAt: new Date(),
      updatedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Job closed successfully',
      data: job
    });
  } catch (error) {
    console.error('Error closing job:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// AI parser status (Admin only)
router.get('/ai-status', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    const enabled = !!process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    res.json({ success: true, data: { gemini: { enabled, model } } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Parse free-form placement message into a Job payload (Admin only)
router.post('/parse-message', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    const { message, fallbackDeadlineDays } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, message: 'message (string) is required' });
    }
    const minimal = (req.query.minimal === '1' || req.query.minimal === 'true');
    const provider = (req.query.provider || '').toLowerCase();

    let parsedMinimal = null;

    if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
      try {
        const { parseWithGemini } = require('../services/aiPlacementParser');
        parsedMinimal = await parseWithGemini(message);
      } catch (e) {
        console.error('Gemini parse failed, falling back to rule-based:', e.message);
      }
    }

    if (parsedMinimal) {
      // AI path: return minimal or extended as requested
      if (minimal) {
        return res.json({ success: true, data: parsedMinimal });
      }
      // Build extended object from minimal
      const extended = {
        parsed: {
          ...parsedMinimal,
          requiredSkills: parsedMinimal.requiredSkills || [],
          preferredSkills: [],
          eligibleDepartments: null,
          eligibleYears: null,
          minCGPA: null,
          responsibilities: null,
          interviewProcess: null,
          contactEmail: null,
          contactPhone: null,
          maxApplications: null,
          status: 'Draft',
          priority: 'Medium',
          featured: false
        },
        meta: { provider: 'gemini' }
      };
      return res.json({ success: true, data: extended });
    }

    // Rule-based fallback
    const { parsePlacementMessage } = require('../services/jobMessageParser');
    const result = parsePlacementMessage(message, { fallbackDeadlineDays });

    if (minimal) {
      const p = result.parsed;
      const minimalOut = {
        jobTitle: p.jobTitle || null,
        companyName: p.companyName || null,
        jobType: p.jobType || 'Full-Time',
        workMode: p.workMode || 'Hybrid',
        location: p.location || null,
        jobDescription: p.jobDescription || null,
        requiredSkills: p.requiredSkills || null,
        applicationDeadline: p.applicationDeadline ? new Date(p.applicationDeadline).toISOString() : null,
        salaryMin: p.salaryMin ?? null,
        salaryMax: p.salaryMax ?? null,
        currency: p.currency || 'INR',
        jobUrl: p.jobUrl || null
      };
      return res.json({ success: true, data: minimalOut });
    }

    // Ensure applicationDeadline is ISO string for JSON (extended mode)
    const normalized = {
      ...result,
      parsed: {
        ...result.parsed,
        applicationDeadline: result.parsed.applicationDeadline ? new Date(result.parsed.applicationDeadline).toISOString() : null
      },
      meta: {
        ...result.meta,
        potentialEventDates: (result.meta.potentialEventDates || []).map(d => new Date(d).toISOString())
      }
    };

    return res.json({ success: true, data: normalized });
  } catch (error) {
    console.error('Error parsing placement message:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
