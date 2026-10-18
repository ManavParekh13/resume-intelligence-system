/**
 * ============================================================================
 * [TEST FIXTURE DATA - ONLY FOR AUTOMATED TESTS AND BENCHMARKS]
 * DO NOT IMPORT OR USE AS DEFAULT CANDIDATE DATA IN USER PRODUCTION PATHS
 * ============================================================================
 */
import { MasterProfileData, JDAnalysis } from '../types';

export const TEST_FIXTURE_PROFILE: MasterProfileData = {
  id: 'fixture-profile-001',
  fullName: 'Test Candidate',
  email: 'candidate.test@example.com',
  phone: '+91 99999 88888',
  linkedin: 'https://linkedin.com/in/testcandidate',
  github: 'https://github.com/testcandidate',
  portfolio: 'https://testcandidate.dev',
  location: 'Bengaluru, India',
  educations: [
    {
      id: 'edu-001',
      institution: 'Indian Institute of Technology',
      degree: 'Bachelor of Technology',
      field: 'Computer Science and Engineering',
      startDate: 'Aug 2022',
      endDate: 'May 2026',
      cgpa: '8.9 / 10.0',
      relevantCoursework: 'Data Structures, Algorithms, Operating Systems, Database Systems, Computer Networks',
      sortOrder: 0,
    },
  ],
  skills: [
    { id: 'sk-1', name: 'TypeScript', category: 'Programming Languages', proficiency: 'Advanced', sortOrder: 0 },
    { id: 'sk-2', name: 'JavaScript', category: 'Programming Languages', proficiency: 'Advanced', sortOrder: 1 },
    { id: 'sk-3', name: 'Python', category: 'Programming Languages', proficiency: 'Advanced', sortOrder: 2 },
    { id: 'sk-4', name: 'C++', category: 'Programming Languages', proficiency: 'Intermediate', sortOrder: 3 },
    { id: 'sk-5', name: 'Node.js', category: 'Backend', proficiency: 'Advanced', sortOrder: 4 },
    { id: 'sk-6', name: 'Express', category: 'Backend', proficiency: 'Advanced', sortOrder: 5 },
    { id: 'sk-7', name: 'FastAPI', category: 'Backend', proficiency: 'Intermediate', sortOrder: 6 },
    { id: 'sk-8', name: 'PostgreSQL', category: 'Databases', proficiency: 'Advanced', sortOrder: 7 },
    { id: 'sk-9', name: 'Redis', category: 'Databases', proficiency: 'Intermediate', sortOrder: 8 },
    { id: 'sk-10', name: 'React', category: 'Frontend', proficiency: 'Advanced', sortOrder: 9 },
    { id: 'sk-11', name: 'Docker', category: 'DevOps', proficiency: 'Intermediate', sortOrder: 10 },
    { id: 'sk-12', name: 'Git', category: 'Tools', proficiency: 'Advanced', sortOrder: 11 },
  ],
  experiences: [
    {
      id: 'exp-001',
      company: 'Acme Payments',
      role: 'Backend Engineering Intern',
      location: 'Bengaluru, India',
      startDate: 'May 2025',
      endDate: 'Jul 2025',
      description: 'Built high-throughput payment webhook processing services.',
      technologies: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker'],
      achievements: [
        'Built payment webhook ingestion pipeline processing 5,000 requests/sec with 99.99% uptime.',
        'Optimized PostgreSQL index access patterns, reducing p99 latency from 180ms to 42ms.',
      ],
      bullets: [
        {
          id: 'exp-b1',
          content: 'Engineered high-throughput payment webhook processing service handling over 5,000 requests/sec with 99.99% uptime.',
          sortOrder: 0,
        },
        {
          id: 'exp-b2',
          content: 'Optimized PostgreSQL index access patterns and query plans, reducing p99 latency from 180ms to 42ms.',
          sortOrder: 1,
        },
      ],
      sortOrder: 0,
    },
  ],
  projects: [
    {
      id: 'proj-001',
      projectName: 'High Frequency Order Matcher',
      shortDesc: 'A real-time order matching engine simulating live market transactions.',
      technologies: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Socket.io'],
      githubUrl: 'https://github.com/testcandidate/order-matcher',
      liveUrl: 'https://matcher.test.dev',
      category: 'Distributed Systems',
      startDate: 'Jan 2025',
      endDate: 'Mar 2025',
      verifiedFacts: [
        'Built in-memory matching algorithm with PostgreSQL row-level locks for transaction isolation.',
        'Integrated Redis pub/sub broadcasting live tickers to 1,000 concurrent connections with sub-10ms latency.',
      ],
      achievements: [
        'Handled 1,000 concurrent simulated connections with sub-10ms broadcast latency.',
      ],
      existingBullets: [
        'Engineered an in-memory order book matching algorithm paired with PostgreSQL row-level locks for transaction safety.',
        'Integrated Redis pub/sub broadcasting live ticker and order updates to 1,000+ concurrent clients with sub-10ms latency.',
      ],
      bullets: [
        {
          id: 'proj-b1',
          content: 'Engineered an in-memory order book matching algorithm paired with PostgreSQL row-level locks for transaction safety.',
          sortOrder: 0,
        },
        {
          id: 'proj-b2',
          content: 'Integrated Redis pub/sub broadcasting live ticker and order updates to 1,000+ concurrent clients with sub-10ms latency.',
          sortOrder: 1,
        },
      ],
      sortOrder: 0,
    },
    {
      id: 'proj-002',
      projectName: 'DocuVerify OCR Pipeline',
      shortDesc: 'Automated document extraction and verification pipeline in Python.',
      technologies: ['Python', 'FastAPI', 'OpenCV', 'Docker', 'PostgreSQL'],
      githubUrl: 'https://github.com/testcandidate/docu-verify',
      category: 'Data & Systems',
      startDate: 'Jul 2024',
      endDate: 'Sep 2024',
      verifiedFacts: [
        'Implemented Python batch processing pipeline for OCR document validation.',
        'Reduced processing time by 60% across 10,000 test documents.',
      ],
      achievements: ['Reduced processing time by 60% for 10,000 documents.'],
      existingBullets: [
        'Developed an automated document validation and text verification pipeline in Python using OpenCV and FastAPI.',
        'Reduced dataset processing turnaround by 60% across 10,000 image samples with automated scoring.',
      ],
      bullets: [
        {
          id: 'proj-b3',
          content: 'Developed an automated document validation and text verification pipeline in Python using OpenCV and FastAPI.',
          sortOrder: 0,
        },
        {
          id: 'proj-b4',
          content: 'Reduced dataset processing turnaround by 60% across 10,000 image samples with automated scoring.',
          sortOrder: 1,
        },
      ],
      sortOrder: 1,
    },
    {
      id: 'proj-003',
      projectName: 'Static Blog Generator',
      shortDesc: 'A simple CLI tool to build HTML files from Markdown.',
      technologies: ['Ruby'],
      category: 'Tools',
      startDate: 'Jan 2023',
      endDate: 'Feb 2023',
      verifiedFacts: ['Generates basic static pages from markdown files.'],
      achievements: [],
      existingBullets: ['Built a simple CLI tool that converts markdown files into basic HTML blogs.'],
      bullets: [
        {
          id: 'proj-b5',
          content: 'Built a simple CLI tool that converts markdown files into basic HTML blogs.',
          sortOrder: 0,
        },
      ],
      sortOrder: 2,
    },
  ],
  achievements: [
    {
      id: 'ach-001',
      title: 'First Place - Inter-College Hackathon 2024',
      description: 'Ranked 1st among 120 teams for building emergency routing software.',
      date: 'Oct 2024',
      verifiedFacts: ['1st place out of 120 teams'],
      sortOrder: 0,
    },
  ],
  certifications: [
    {
      id: 'cert-001',
      certification: 'Meta Backend Developer Professional Certificate',
      organization: 'Meta / Coursera',
      date: '2024',
      credentialUrl: 'https://coursera.org/verify/meta-backend',
      sortOrder: 0,
    },
  ],
  leaderships: [
    {
      id: 'lead-001',
      organization: 'Open Source Club',
      position: 'Technical Lead',
      dates: '2024 - 2025',
      responsibilities: 'Conducted weekly technical workshops on Git, APIs, and Linux fundamentals.',
      sortOrder: 0,
    },
  ],
};

export const TEST_FIXTURE_BACKEND_JD: JDAnalysis = {
  role: 'Backend Engineer',
  companyName: 'Fintech Corp',
  required_skills: ['Node.js', 'TypeScript', 'PostgreSQL', 'REST APIs'],
  preferred_skills: ['Redis', 'Docker', 'Microservices'],
  languages: ['TypeScript', 'JavaScript', 'SQL'],
  frameworks: ['Node.js', 'Express'],
  databases: ['PostgreSQL', 'Redis'],
  tools: ['Git', 'Docker'],
  cloud: ['AWS'],
  responsibilities: [
    'Design and build high-throughput, low-latency distributed microservices and APIs.',
    'Optimize PostgreSQL queries, schema design, and transaction performance.',
    'Collaborate with product and engineering teams to ensure 99.99% system reliability.',
  ],
  soft_skills: ['Problem Solving', 'Communication'],
  domain_keywords: ['Distributed Systems', 'Real-time', 'Payment Systems', 'Concurrency'],
  education_requirements: ["Bachelor's degree in Computer Science or equivalent"],
};
