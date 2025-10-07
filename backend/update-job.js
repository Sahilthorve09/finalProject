const { Job } = require('./models');

const updateJob = async () => {
  try {
    // Find the published job
    const job = await Job.findOne({ where: { id: 3, status: 'Published' } });
    
    if (!job) {
      console.log('❌ Published job with ID 3 not found');
      return;
    }
    
    console.log('📋 Current job details:');
    console.log(`Title: ${job.jobTitle}`);
    console.log(`Company: ${job.companyName}`);
    console.log(`Status: ${job.status}`);
    console.log(`Eligible Departments: ${JSON.stringify(job.eligibleDepartments)}`);
    console.log(`Eligible Years: ${JSON.stringify(job.eligibleYears)}`);
    console.log(`Min CGPA: ${job.minCgpa}`);
    
    // Update the job with proper eligibility criteria
    await job.update({
      jobTitle: 'Full Stack Developer',
      companyName: 'TechStart Solutions',
      jobDescription: 'We are looking for a talented full-stack developer to join our growing team.',
      responsibilities: 'Build web applications, collaborate with team members, write clean code',
      requiredSkills: JSON.stringify(['JavaScript', 'React', 'Node.js', 'MySQL']),
      eligibleDepartments: JSON.stringify(['Computer Science and Engineering', 'AIDS', 'AIML']),
      eligibleYears: JSON.stringify([2, 3, 4]),
      minCgpa: 6.0,
      salaryMin: 500000,
      salaryMax: 800000,
      applicationDeadline: new Date('2025-12-31T23:59:59.000Z'),
      jobType: 'Full-Time',
      workMode: 'On-Site',
      location: 'Pune, India',
      interviewProcess: 'Technical round followed by HR interview',
      contactEmail: 'careers@techstart.com',
      updatedBy: 1
    });
    
    console.log('✅ Job updated successfully with proper eligibility criteria!');
    console.log('📋 Updated job details:');
    
    const updatedJob = await Job.findByPk(3);
    console.log(`Title: ${updatedJob.jobTitle}`);
    console.log(`Company: ${updatedJob.companyName}`);
    console.log(`Status: ${updatedJob.status}`);
    console.log(`Eligible Departments: ${JSON.stringify(updatedJob.eligibleDepartments)}`);
    console.log(`Eligible Years: ${JSON.stringify(updatedJob.eligibleYears)}`);
    console.log(`Min CGPA: ${updatedJob.minCgpa}`);
    
  } catch (error) {
    console.error('❌ Error updating job:', error);
  } finally {
    process.exit(0);
  }
};

updateJob();
