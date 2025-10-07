const { Job } = require('./models');

const seedJobs = async () => {
  try {
    // Check if jobs already exist
    const existingJobs = await Job.count();
    if (existingJobs > 0) {
      console.log('✅ Jobs already exist, skipping seeding');
      return;
    }

    const testJobs = [
      {
        jobTitle: 'Software Engineer',
        companyName: 'Tech Corp',
        jobType: 'Full-Time',
        workMode: 'On-Site',
        location: 'Mumbai, India',
        jobDescription: 'We are looking for a skilled software engineer to join our dynamic team.',
        responsibilities: 'Develop web applications, write clean code, collaborate with team members',
        requiredSkills: JSON.stringify(['JavaScript', 'Node.js', 'React', 'MySQL']),
        preferredSkills: JSON.stringify(['TypeScript', 'AWS']),
        qualifications: 'Bachelor\'s degree in Computer Science or related field',
        eligibleDepartments: JSON.stringify(['CSE', 'AIDS', 'AIML']),
        eligibleYears: JSON.stringify([3, 4]),
        minCgpa: 7.0,
        salaryMin: 600000,
        salaryMax: 1200000,
        currency: 'INR',
        applicationDeadline: new Date('2025-10-15T23:59:59.000Z'),
        interviewProcess: 'Technical round followed by HR interview',
        contactEmail: 'hr@techcorp.com',
        status: 'Published',
        priority: 'High',
        createdBy: 1, // Admin user ID
        publishedAt: new Date(),
        isActive: true
      },
      {
        jobTitle: 'Frontend Developer Intern',
        companyName: 'StartupXYZ',
        jobType: 'Internship',
        workMode: 'Remote',
        location: 'Pune, India',
        jobDescription: 'Exciting internship opportunity for frontend development enthusiasts.',
        responsibilities: 'Build responsive UIs, learn modern frameworks, participate in code reviews',
        requiredSkills: JSON.stringify(['HTML', 'CSS', 'JavaScript', 'React']),
        preferredSkills: JSON.stringify(['Vue.js', 'Tailwind CSS']),
        qualifications: 'Currently pursuing B.Tech in relevant field',
        eligibleDepartments: JSON.stringify(['CSE', 'AIDS', 'AIML', 'ETC']),
        eligibleYears: JSON.stringify([2, 3, 4]),
        minCgpa: 6.5,
        salaryMin: 15000,
        salaryMax: 25000,
        currency: 'INR',
        applicationDeadline: new Date('2025-09-30T23:59:59.000Z'),
        interviewProcess: 'Portfolio review and technical interview',
        contactEmail: 'internships@startupxyz.com',
        status: 'Published',
        priority: 'Medium',
        createdBy: 1, // Admin user ID
        publishedAt: new Date(),
        isActive: true
      },
      {
        jobTitle: 'Data Scientist',
        companyName: 'Analytics Pro',
        jobType: 'Full-Time',
        workMode: 'Hybrid',
        location: 'Bangalore, India',
        jobDescription: 'Join our data science team to work on cutting-edge ML projects.',
        responsibilities: 'Analyze data, build ML models, create insights and recommendations',
        requiredSkills: JSON.stringify(['Python', 'Machine Learning', 'SQL', 'Statistics']),
        preferredSkills: JSON.stringify(['TensorFlow', 'PyTorch', 'Spark']),
        qualifications: 'Strong background in mathematics and programming',
        eligibleDepartments: JSON.stringify(['AIDS', 'AIML']),
        eligibleYears: JSON.stringify([3, 4]),
        minCgpa: 8.0,
        salaryMin: 800000,
        salaryMax: 1500000,
        currency: 'INR',
        applicationDeadline: new Date('2025-11-01T23:59:59.000Z'),
        interviewProcess: 'Technical assessment, ML case study, and final interview',
        contactEmail: 'careers@analyticspro.com',
        status: 'Published',
        priority: 'High',
        createdBy: 1, // Admin user ID
        publishedAt: new Date(),
        isActive: true
      }
    ];

    const createdJobs = await Job.bulkCreate(testJobs);
    console.log(`✅ Created ${createdJobs.length} test jobs successfully`);
    
  } catch (error) {
    console.error('❌ Error seeding jobs:', error);
  }
};

// Run if called directly
if (require.main === module) {
  seedJobs().then(() => {
    console.log('Job seeding completed');
    process.exit(0);
  }).catch(error => {
    console.error('Job seeding failed:', error);
    process.exit(1);
  });
}

module.exports = { seedJobs };
