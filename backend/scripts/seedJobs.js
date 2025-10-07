const { Job } = require('../models');

const sampleJobs = [
  {
    jobTitle: 'Software Engineer Intern',
    companyName: 'TechCorp Solutions',
    jobType: 'Internship',
    workMode: 'Hybrid',
    location: 'Pune, Maharashtra',
    jobDescription: 'Join our dynamic team as a Software Engineer Intern and work on cutting-edge web applications using React, Node.js, and cloud technologies.',
    responsibilities: 'Develop and maintain web applications, participate in code reviews, collaborate with senior developers, write unit tests, and contribute to technical documentation.',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'HTML', 'CSS'],
    preferredSkills: ['TypeScript', 'MongoDB', 'AWS', 'Git'],
    qualifications: 'Currently pursuing B.Tech in Computer Science or related field. Strong problem-solving skills and eagerness to learn.',
    eligibleDepartments: ['Computer Science and Engineering', 'Artificial Intelligence and Data Science', 'Artificial Intelligence and Machine Learning'],
    eligibleYears: [2, 3],
    minCgpa: 7.0,
    salaryMin: 25000,
    salaryMax: 35000,
    currency: 'INR',
    applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    interviewProcess: '1. Online coding test 2. Technical interview 3. HR interview',
    contactEmail: 'hr@techcorp.com',
    contactPhone: '+91-9876543210',
    maxApplications: 50,
    status: 'Published',
    priority: 'High',
    featured: true,
    createdBy: 1 // Admin user ID
  },
  {
    jobTitle: 'Full Stack Developer',
    companyName: 'InnovateIT',
    jobType: 'Full-Time',
    workMode: 'Remote',
    location: 'Mumbai, Maharashtra',
    jobDescription: 'We are looking for a talented Full Stack Developer to join our growing team. You will be responsible for developing both client-side and server-side applications.',
    responsibilities: 'Design and develop scalable web applications, work with databases, implement APIs, ensure cross-platform optimization, and collaborate with UI/UX designers.',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'SQL'],
    preferredSkills: ['Next.js', 'GraphQL', 'Docker', 'AWS', 'CI/CD'],
    qualifications: 'Bachelor\'s degree in Computer Science or equivalent experience. 2+ years of full-stack development experience.',
    eligibleDepartments: ['Computer Science and Engineering', 'Artificial Intelligence and Data Science', 'Artificial Intelligence and Machine Learning', 'Electronics & Telecommunication Engineering'],
    eligibleYears: [3, 4],
    minCgpa: 8.0,
    salaryMin: 600000,
    salaryMax: 900000,
    currency: 'INR',
    applicationDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days from now
    interviewProcess: '1. Portfolio review 2. Technical assessment 3. System design interview 4. Cultural fit interview',
    contactEmail: 'careers@innovateit.com',
    contactPhone: '+91-8765432109',
    maxApplications: 25,
    status: 'Published',
    priority: 'Medium',
    featured: false,
    createdBy: 1 // Admin user ID
  },
  {
    jobTitle: 'Data Science Intern',
    companyName: 'DataTech Analytics',
    jobType: 'Internship',
    workMode: 'On-Site',
    location: 'Bangalore, Karnataka',
    jobDescription: 'Exciting opportunity to work with real-world data and machine learning projects. Perfect for students looking to gain hands-on experience in data science.',
    responsibilities: 'Analyze large datasets, build predictive models, create data visualizations, assist in research projects, and present findings to stakeholders.',
    requiredSkills: ['Python', 'Pandas', 'NumPy', 'SQL', 'Statistics'],
    preferredSkills: ['Machine Learning', 'TensorFlow', 'Scikit-learn', 'R', 'Tableau'],
    qualifications: 'Pursuing B.Tech/M.Tech in Computer Science, Data Science, or Statistics. Strong analytical and mathematical skills.',
    eligibleDepartments: ['Artificial Intelligence and Data Science', 'Artificial Intelligence and Machine Learning', 'Computer Science and Engineering'],
    eligibleYears: [2, 3, 4],
    minCgpa: 6.5,
    salaryMin: 20000,
    salaryMax: 30000,
    currency: 'INR',
    applicationDeadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
    interviewProcess: '1. Resume screening 2. Technical test (Python/SQL) 3. Case study presentation 4. Final interview',
    contactEmail: 'internships@datatech.com',
    contactPhone: '+91-7654321098',
    maxApplications: 30,
    status: 'Published',
    priority: 'Medium',
    featured: false,
    createdBy: 1 // Admin user ID
  },
  {
    jobTitle: 'Frontend Developer',
    companyName: 'WebCraft Studios',
    jobType: 'Part-Time',
    workMode: 'Remote',
    location: 'Delhi, India',
    jobDescription: 'Join our creative team as a part-time Frontend Developer. Work on exciting client projects and build beautiful, responsive web interfaces.',
    responsibilities: 'Develop responsive web interfaces, implement designs from mockups, optimize applications for speed and scalability, and work closely with designers and backend developers.',
    requiredSkills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Responsive Design'],
    preferredSkills: ['Sass/SCSS', 'Webpack', 'Jest', 'Figma', 'Animation libraries'],
    qualifications: 'Strong portfolio showcasing frontend development skills. Experience with modern JavaScript frameworks.',
    eligibleDepartments: ['Computer Science and Engineering', 'Artificial Intelligence and Data Science', 'Artificial Intelligence and Machine Learning'],
    eligibleYears: [1, 2, 3, 4], // Open to all years
    minCgpa: 6.0,
    salaryMin: 300000,
    salaryMax: 450000,
    currency: 'INR',
    applicationDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000), // 25 days from now
    interviewProcess: '1. Portfolio review 2. Live coding challenge 3. Design implementation test 4. Team interview',
    contactEmail: 'jobs@webcraft.com',
    contactPhone: '+91-6543210987',
    maxApplications: 15,
    status: 'Published',
    priority: 'Low',
    featured: false,
    createdBy: 1 // Admin user ID
  },
  {
    jobTitle: 'DevOps Engineer',
    companyName: 'CloudFirst Technologies',
    jobType: 'Full-Time',
    workMode: 'Hybrid',
    location: 'Hyderabad, Telangana',
    jobDescription: 'We are seeking a skilled DevOps Engineer to help streamline our development and deployment processes. You will work with cutting-edge cloud technologies.',
    responsibilities: 'Manage CI/CD pipelines, automate deployment processes, monitor system performance, implement infrastructure as code, and ensure system security.',
    requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'Jenkins', 'Linux', 'Python'],
    preferredSkills: ['Terraform', 'Ansible', 'Monitoring tools', 'GitOps', 'Microservices'],
    qualifications: 'B.Tech in Computer Science or related field. 3+ years of DevOps experience. AWS certifications preferred.',
    eligibleDepartments: ['Computer Science and Engineering', 'Electronics & Telecommunication Engineering', 'Electrical Engineering'],
    eligibleYears: [4], // Final year only
    minCgpa: 8.5,
    salaryMin: 800000,
    salaryMax: 1200000,
    currency: 'INR',
    applicationDeadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000), // 35 days from now
    interviewProcess: '1. Technical screening 2. Hands-on DevOps challenge 3. System architecture discussion 4. Final interview',
    contactEmail: 'devops@cloudfirst.com',
    contactPhone: '+91-5432109876',
    maxApplications: 20,
    status: 'Published',
    priority: 'High',
    featured: true,
    createdBy: 1 // Admin user ID
  }
];

async function seedJobs() {
  try {
    console.log('🌱 Starting to seed jobs...');
    
    // Clear existing jobs
    await Job.destroy({ where: {} });
    console.log('📝 Cleared existing jobs');
    
    // Create sample jobs
    const createdJobs = await Job.bulkCreate(sampleJobs);
    console.log(`✅ Created ${createdJobs.length} sample jobs`);
    
    console.log('🎉 Job seeding completed successfully!');
    console.log('\nCreated jobs:');
    createdJobs.forEach((job, index) => {
      console.log(`${index + 1}. ${job.jobTitle} at ${job.companyName} (${job.jobType})`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding jobs:', error);
    process.exit(1);
  }
}

// Run the seeding function
seedJobs();
