import { MasterProfileData, JDAnalysis } from '../types';

/**
 * Enterprise Data Engineer JD (inspired by Nouryon / enterprise data platform specs).
 */
export const NOURYON_DATA_ENGINEER_JD: JDAnalysis = {
  role: 'Data Engineer',
  companyName: 'Nouryon',
  required_skills: [
    'Python',
    'SQL',
    'ETL',
    'Data Pipelines',
    'Apache Airflow',
    'Apache Kafka',
  ],
  preferred_skills: [
    'Spark',
    'Databricks',
    'Snowflake',
    'Docker',
    'PostgreSQL',
    'Data Warehousing',
  ],
  languages: ['Python', 'SQL'],
  frameworks: ['Apache Airflow', 'Apache Spark'],
  databases: ['PostgreSQL', 'Snowflake'],
  tools: ['Docker', 'Git', 'Kafka'],
  cloud: ['Azure', 'AWS'],
  domain_keywords: ['data platform', 'data pipelines', 'etl', 'analytics infrastructure', 'distributed systems'],
  responsibilities: [
    'Design, build and maintain scalable automated data ingestion pipelines and ETL workflows',
    'Orchestrate scheduled batch and stream data pipelines using Apache Airflow and Apache Kafka',
    'Model data warehouses and optimize analytical query performance for downstream analytics',
    'Implement automated data quality checks, schema validation, and pipeline monitoring',
    'Collaborate with cross-functional software engineers and data analysts on data delivery',
  ],
  soft_skills: ['Collaboration', 'Problem Solving'],
  education_requirements: ['Bachelor of Science in Computer Science or related engineering field'],
};

/**
 * Rich candidate profile with:
 * - 1 Backend engineer role containing heavy automated data pipeline & ingestion bullets
 * - 1 Data analytics internship
 * - 1 Web-dev internship
 * - 2 Non-technical roles (Marketing, Volunteer Educator)
 * - School boards (HSC, SSC) + University B.Tech degree
 * - 3 Projects (Data Pipeline, High-Frequency Order Matcher, Web App)
 * - Mix of relevant and irrelevant certifications
 */
export const DATA_ENGINEER_REGRESSION_PROFILE: MasterProfileData = {
  fullName: 'Jane Doe',
  email: 'jane.doe@example.com',
  phone: '+1 555-0199',
  location: 'Chicago, IL',
  linkedin: 'linkedin.com/in/janedoe',
  github: 'github.com/janedoe',
  experiences: [
    {
      id: 'exp-backend-pipeline',
      company: 'Apex Cloud Systems',
      role: 'Backend Software Engineer',
      startDate: '2023-01',
      endDate: 'Present',
      location: 'Chicago, IL',
      description: 'Engineered high-throughput distributed backend services and automated data processing infrastructure.',
      technologies: ['Python', 'SQL', 'Apache Kafka', 'PostgreSQL', 'Docker'],
      achievements: [],
      bullets: [
        {
          id: 'b-exp-1',
          content: 'Architected automated ETL data pipelines processing 25M+ events daily using Kafka streaming ingestion and Python microservices.',
        },
        {
          id: 'b-exp-2',
          content: 'Orchestrated complex DAG workflows in Apache Airflow with automated retry policies and schema reconciliation.',
        },
        {
          id: 'b-exp-3',
          content: 'Optimized PostgreSQL data warehouse models and indexing strategies, reducing query latency by 42%.',
        },
      ],
    },
    {
      id: 'exp-analytics-intern',
      company: 'MetricPulse Analytics',
      role: 'Data Analytics Intern',
      startDate: '2022-05',
      endDate: '2022-12',
      location: 'Chicago, IL',
      description: 'Built business intelligence reports and ad-hoc exploratory queries for marketing teams.',
      technologies: ['SQL', 'Tableau', 'Excel', 'Python'],
      achievements: [],
      bullets: [
        {
          id: 'b-exp-4',
          content: 'Created 15+ automated Tableau dashboards tracking weekly user retention and customer acquisition costs.',
        },
        {
          id: 'b-exp-5',
          content: 'Wrote ad-hoc SQL aggregation queries across MySQL databases to reconcile regional revenue metrics.',
        },
      ],
    },
    {
      id: 'exp-webdev-intern',
      company: 'WebSphere Labs',
      role: 'Frontend Engineering Intern',
      startDate: '2021-06',
      endDate: '2021-12',
      location: 'Remote',
      description: 'Developed client UI components using React and styled-components.',
      technologies: ['React', 'JavaScript', 'CSS'],
      achievements: [],
      bullets: [
        {
          id: 'b-exp-6',
          content: 'Refactored customer onboarding funnel using React hooks, increasing signup completion rate by 12%.',
        },
      ],
    },
    {
      id: 'exp-marketing-coord',
      company: 'BrightLine Media',
      role: 'Digital Marketing Coordinator',
      startDate: '2020-01',
      endDate: '2020-12',
      location: 'Austin, TX',
      description: 'Managed organic social channels and email copy campaigns.',
      technologies: ['HubSpot', 'Mailchimp', 'Canva'],
      achievements: [],
      bullets: [
        {
          id: 'b-exp-7',
          content: 'Coordinated weekly email newsletters reaching 45,000 subscribers with 22% open rate.',
        },
      ],
    },
    {
      id: 'exp-volunteer-educator',
      company: 'Community Code Initiative',
      role: 'Volunteer Community Educator',
      startDate: '2019-06',
      endDate: '2019-12',
      location: 'Austin, TX',
      description: 'Conducted weekly introductory workshops on digital literacy.',
      technologies: ['Scratch', 'Google Docs'],
      achievements: [],
      bullets: [
        {
          id: 'b-exp-8',
          content: 'Taught basic computer literacy and logical problem solving to groups of 20 high school students.',
        },
      ],
    },
  ],
  educations: [
    {
      id: 'edu-btech',
      institution: 'Illinois Institute of Technology',
      degree: 'Bachelor of Science',
      field: 'Computer Science',
      startDate: '2018-08',
      endDate: '2022-05',
      cgpa: '3.85',
      additionalDetails: 'Dean’s Honor List; Distributed Computing Focus',
    },
    {
      id: 'edu-hsc',
      institution: 'Oakridge High School',
      degree: 'Higher Secondary Certificate',
      field: 'Science',
      startDate: '2016-06',
      endDate: '2018-05',
      cgpa: '3.90',
    },
    {
      id: 'edu-ssc',
      institution: 'St. Mary Secondary School',
      degree: 'Secondary School Certificate',
      field: 'General',
      startDate: '2014-06',
      endDate: '2016-05',
      cgpa: '3.95',
    },
  ],
  projects: [
    {
      id: 'proj-data-pipeline',
      projectName: 'StreamForge ETL Engine',
      shortDesc: 'Automated stream-and-batch data pipeline framework ingesting IoT telemetry data.',
      technologies: ['Python', 'Apache Kafka', 'Apache Airflow', 'PostgreSQL', 'Docker'],
      startDate: '2023-03',
      endDate: '2023-09',
      bullets: [
        {
          id: 'b-proj-1',
          content: 'Engineered an end-to-end data pipeline processing 10,000 telemetry events/sec with Kafka and Python workers.',
        },
        {
          id: 'b-proj-2',
          content: 'Orchestrated automated daily ETL aggregations into PostgreSQL data warehouse using Airflow DAGs.',
        },
      ],
      existingBullets: [],
      verifiedFacts: [],
    },
    {
      id: 'proj-order-matcher',
      projectName: 'Nexus Order Matching Engine',
      shortDesc: 'Low-latency in-memory limit order book matcher supporting concurrent trading accounts.',
      technologies: ['C++', 'Go', 'Redis', 'Docker'],
      startDate: '2022-08',
      endDate: '2022-12',
      bullets: [
        {
          id: 'b-proj-3',
          content: 'Constructed an in-memory lock-free matching engine executing 50,000 limit orders per second at sub-millisecond latencies.',
        },
      ],
      existingBullets: [],
      verifiedFacts: [],
    },
    {
      id: 'proj-web-app',
      projectName: 'RecipeMaster Web Portal',
      shortDesc: 'Social recipe sharing responsive web application.',
      technologies: ['React', 'Node.js', 'Express', 'MongoDB'],
      startDate: '2021-02',
      endDate: '2021-05',
      bullets: [
        {
          id: 'b-proj-4',
          content: 'Built responsive recipe discovery dashboard with client-side fuzzy search and bookmarking.',
        },
      ],
      existingBullets: [],
      verifiedFacts: [],
    },
  ],
  skills: [
    { name: 'Python', category: 'Programming Languages' },
    { name: 'SQL', category: 'Programming Languages' },
    { name: 'JavaScript', category: 'Programming Languages' },
    { name: 'Apache Kafka', category: 'Data / AI' },
    { name: 'Apache Airflow', category: 'Data / AI' },
    { name: 'PostgreSQL', category: 'Databases' },
    { name: 'Snowflake', category: 'Databases' },
    { name: 'Docker', category: 'Tools' },
    { name: 'Git', category: 'Tools' },
    { name: 'Figma', category: 'Tools' },
    { name: 'Canva', category: 'Tools' },
  ],
  leaderships: [
    {
      id: 'lead-hackathon',
      organization: 'Midwest Hackathon Collective',
      position: 'Lead Technical Organizer',
      dates: '2022-01 to 2022-10',
      responsibilities: 'Organized and mentored 300+ collegiate participants in cloud software and data engineering tracks.',
      achievements: 'Coordinated 48-hour hackathon operations and conducted hands-on cloud data workshops for 300+ attendees.',
    },
  ],
  certifications: [
    {
      id: 'cert-cloud-data',
      certification: 'AWS Certified Data Analytics - Specialty',
      organization: 'Amazon Web Services',
      date: '2023-06',
    },
    {
      id: 'cert-social-media',
      certification: 'Certified Digital Social Media Specialist',
      organization: 'Marketing Association',
      date: '2019-04',
    },
    {
      id: 'cert-first-aid',
      certification: 'Standard First Aid & CPR',
      organization: 'Red Cross',
      date: '2018-03',
    },
  ],
  achievements: [],
};
