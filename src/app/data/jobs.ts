export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string; // Full-time, Part-time, Contract, etc.
  salary: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  postedDate: string;
  category: string;
  logo?: string;
  // Student-specific fields
  verified: boolean;
  studentFriendly: boolean;
  experienceLevel: 'entry' | 'beginner' | 'intermediate' | 'advanced';
  remote: boolean;
  flexible: boolean;
  skillsRequired: string[];
  timeCommitment: string; // e.g., "10-15 hours/week"
  applicationDeadline?: string;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  appliedDate: string;
  status: 'applied' | 'reviewing' | 'interview' | 'offer' | 'rejected';
  deadline?: string;
  nextStep?: string;
  notes?: string;
}

export interface Mentor {
  id: string;
  name: string;
  title: string;
  company: string;
  expertise: string[];
  bio: string;
  image: string;
  verified: boolean;
  availability: string;
}

export const jobs: Job[] = [
  {
    id: "1",
    title: "Junior Frontend Developer (Remote)",
    company: "TechCorp Solutions",
    location: "Remote",
    type: "Part-time",
    salary: "$25-35/hour",
    description: "Perfect for students! We're looking for a motivated frontend developer to join our team part-time. Work on real projects while maintaining your academic schedule. No prior professional experience required - we'll train you!",
    requirements: [
      "Basic knowledge of React and JavaScript",
      "Currently enrolled in Computer Science or related field",
      "Able to commit 15-20 hours per week",
      "Strong willingness to learn",
      "Good communication skills"
    ],
    responsibilities: [
      "Build responsive web components",
      "Collaborate with the development team via Slack",
      "Participate in weekly code reviews",
      "Learn industry best practices",
      "Work on assigned features and bug fixes"
    ],
    benefits: [
      "Flexible schedule around classes",
      "Mentorship from senior developers",
      "Real-world project experience",
      "Letter of recommendation upon completion",
      "Potential for full-time offer after graduation"
    ],
    postedDate: "2026-04-01",
    category: "Engineering",
    logo: "https://images.unsplash.com/photo-1549924231-f129b911e442?w=400&h=400&fit=crop",
    verified: true,
    studentFriendly: true,
    experienceLevel: 'beginner',
    remote: true,
    flexible: true,
    skillsRequired: ["React", "JavaScript", "HTML", "CSS"],
    timeCommitment: "15-20 hours/week",
    applicationDeadline: "2026-04-20"
  },
  {
    id: "2",
    title: "UI/UX Design Intern",
    company: "DesignHub Inc",
    location: "Hybrid - New York, NY",
    type: "Internship",
    salary: "$20/hour",
    description: "Join our design team for a semester-long internship. Perfect for design students looking to build their portfolio with real client work.",
    requirements: [
      "Enrolled in Design, HCI, or related program",
      "Proficiency in Figma",
      "Portfolio demonstrating design work (class projects OK)",
      "Available 12-16 hours per week",
      "Basic understanding of design principles"
    ],
    responsibilities: [
      "Create wireframes and mockups for client projects",
      "Participate in design critiques",
      "Conduct user research and testing",
      "Collaborate with developers on implementation",
      "Maintain design documentation"
    ],
    benefits: [
      "Flexible hours (work around your class schedule)",
      "1-on-1 mentorship with senior designer",
      "Build professional portfolio pieces",
      "Hybrid work (2 days in office, 3 days remote)",
      "Academic credit available"
    ],
    postedDate: "2026-03-28",
    category: "Design",
    logo: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&h=400&fit=crop",
    verified: true,
    studentFriendly: true,
    experienceLevel: 'beginner',
    remote: false,
    flexible: true,
    skillsRequired: ["Figma", "UI Design", "UX Design"],
    timeCommitment: "12-16 hours/week",
    applicationDeadline: "2026-04-15"
  },
  {
    id: "3",
    title: "Campus Brand Ambassador",
    company: "GrowthLabs",
    location: "On-Campus + Remote",
    type: "Part-time",
    salary: "$18/hour + bonuses",
    description: "Represent our brand on your campus! Highly flexible role perfect for students. Set your own schedule, work between classes, and earn bonuses for performance.",
    requirements: [
      "Currently enrolled student",
      "Active on social media",
      "Excellent communication skills",
      "Self-motivated and creative",
      "No prior experience needed - we provide full training"
    ],
    responsibilities: [
      "Organize campus events and promotions",
      "Create social media content",
      "Engage with fellow students about our products",
      "Track and report campaign results",
      "Attend weekly virtual team meetings"
    ],
    benefits: [
      "Completely flexible schedule",
      "Work on your own time",
      "Performance bonuses",
      "Free products",
      "Marketing experience for your resume",
      "Remote work with occasional campus presence"
    ],
    postedDate: "2026-04-03",
    category: "Marketing",
    logo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=400&h=400&fit=crop",
    verified: true,
    studentFriendly: true,
    experienceLevel: 'entry',
    remote: true,
    flexible: true,
    skillsRequired: ["Social Media", "Communication", "Marketing"],
    timeCommitment: "8-12 hours/week"
  },
  {
    id: "4",
    title: "Data Entry Specialist",
    company: "DataVision AI",
    location: "Remote",
    type: "Part-time",
    salary: "$15-18/hour",
    description: "Help us organize and input data for our AI training projects. Perfect first job for students - no experience required, full training provided. Work whenever fits your schedule!",
    requirements: [
      "Currently enrolled student",
      "Attention to detail",
      "Basic computer skills",
      "Reliable internet connection",
      "Minimum 10 hours per week availability"
    ],
    responsibilities: [
      "Input and verify data accuracy",
      "Follow data formatting guidelines",
      "Meet weekly hour commitments",
      "Communicate progress via project management tools",
      "Maintain data confidentiality"
    ],
    benefits: [
      "100% remote - work from anywhere",
      "Set your own hours",
      "Gain experience with AI/ML projects",
      "Paid training",
      "Resume-building opportunity",
      "Potential for increased hours during breaks"
    ],
    postedDate: "2026-04-02",
    category: "Data",
    logo: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=400&h=400&fit=crop",
    verified: true,
    studentFriendly: true,
    experienceLevel: 'entry',
    remote: true,
    flexible: true,
    skillsRequired: ["Attention to Detail", "Data Entry", "MS Excel"],
    timeCommitment: "10-15 hours/week"
  },
  {
    id: "5",
    title: "Student Tutor - Computer Science",
    company: "EduConnect",
    location: "Remote",
    type: "Part-time",
    salary: "$22-30/hour",
    description: "Share your CS knowledge! Help fellow students with programming concepts. Great for upperclassmen who want to earn while reinforcing their own learning.",
    requirements: [
      "Junior or Senior CS student",
      "Strong grades in CS courses (3.5+ GPA preferred)",
      "Patience and good teaching ability",
      "Available for scheduled tutoring sessions",
      "Comfortable with Python, Java, or JavaScript"
    ],
    responsibilities: [
      "Conduct 1-on-1 or group tutoring sessions",
      "Help students with homework and projects",
      "Explain programming concepts clearly",
      "Provide constructive feedback",
      "Maintain session notes and progress reports"
    ],
    benefits: [
      "Choose your own availability",
      "Remote sessions via video call",
      "Reinforce your own knowledge by teaching",
      "Develop communication and leadership skills",
      "Letter of recommendation provided",
      "Higher pay for advanced topics"
    ],
    postedDate: "2026-03-30",
    category: "Education",
    logo: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=400&h=400&fit=crop",
    verified: true,
    studentFriendly: true,
    experienceLevel: 'intermediate',
    remote: true,
    flexible: true,
    skillsRequired: ["Python", "Java", "JavaScript", "Teaching"],
    timeCommitment: "5-15 hours/week"
  },
  {
    id: "6",
    title: "Content Writer for Student Blog",
    company: "Campus Connect Media",
    location: "Remote",
    type: "Part-time",
    salary: "$20-25/hour",
    description: "Write articles about student life, productivity tips, and career advice. Perfect for journalism, communications, or any student who loves writing!",
    requirements: [
      "Currently enrolled student",
      "Strong writing and grammar skills",
      "Ability to research and fact-check",
      "2-3 writing samples (blog posts, essays, articles)",
      "Meet weekly article deadlines"
    ],
    responsibilities: [
      "Write 2-3 articles per week (500-1000 words each)",
      "Research trending student topics",
      "Incorporate SEO best practices",
      "Revise based on editorial feedback",
      "Engage with reader comments"
    ],
    benefits: [
      "Build professional writing portfolio",
      "Byline credit on all articles",
      "Flexible deadlines",
      "Editorial mentorship",
      "Opportunity to pitch your own ideas",
      "Performance bonuses for popular articles"
    ],
    postedDate: "2026-03-29",
    category: "Writing",
    logo: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&h=400&fit=crop",
    verified: true,
    studentFriendly: true,
    experienceLevel: 'beginner',
    remote: true,
    flexible: true,
    skillsRequired: ["Writing", "Research", "SEO"],
    timeCommitment: "8-12 hours/week",
    applicationDeadline: "2026-04-18"
  },
  {
    id: "7",
    title: "Software Engineering Internship",
    company: "MegaCorp Industries",
    location: "San Francisco, CA",
    type: "Full-time",
    salary: "$85,000 - $120,000",
    description: "Looking for experienced software engineers with 3+ years of industry experience to work on our enterprise platform.",
    requirements: [
      "3+ years professional software development",
      "Expert-level knowledge of distributed systems",
      "Experience with microservices architecture",
      "Advanced algorithms and data structures",
      "Master's degree preferred"
    ],
    responsibilities: [
      "Design and implement complex system features",
      "Lead technical architecture decisions",
      "Mentor junior developers",
      "On-call rotation responsibilities",
      "Full-time 40+ hours per week commitment"
    ],
    benefits: [
      "Competitive salary",
      "Stock options",
      "Full benefits package"
    ],
    postedDate: "2026-04-04",
    category: "Engineering",
    logo: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=400&fit=crop",
    verified: false,
    studentFriendly: false,
    experienceLevel: 'advanced',
    remote: false,
    flexible: false,
    skillsRequired: ["Java", "Distributed Systems", "Microservices"],
    timeCommitment: "40+ hours/week"
  }
];

export const mentors: Mentor[] = [
  {
    id: "1",
    name: "Sarah Chen",
    title: "Senior Software Engineer",
    company: "Google",
    expertise: ["Software Development", "Career Planning", "Interview Prep"],
    bio: "Former CS student who started with internships. Now helping students navigate tech careers. Available for resume reviews and mock interviews.",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop",
    verified: true,
    availability: "Weekends"
  },
  {
    id: "2",
    name: "Marcus Johnson",
    title: "Product Designer",
    company: "Airbnb",
    expertise: ["UI/UX Design", "Portfolio Building", "Design Career"],
    bio: "Passionate about helping design students build portfolios and land their first roles. I review portfolios and provide career guidance.",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
    verified: true,
    availability: "Evenings"
  },
  {
    id: "3",
    name: "Emily Rodriguez",
    title: "Marketing Manager",
    company: "HubSpot",
    expertise: ["Digital Marketing", "Content Strategy", "Career Transition"],
    bio: "Started as a campus ambassador during college. Now helping students explore marketing careers and build their personal brand.",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop",
    verified: true,
    availability: "Flexible"
  }
];

export const categories = [
  "All Categories",
  "Engineering",
  "Design",
  "Marketing",
  "Customer Success",
  "Data",
  "Education",
  "Writing"
];

export const jobTypes = [
  "All Types",
  "Full-time",
  "Part-time",
  "Contract",
  "Internship"
];