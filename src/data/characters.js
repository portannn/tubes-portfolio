/**
 * Team data: bios, avatarUrl, projects, experience, contact details.
 *
 * The site loads the roster from the API (mockapi.io). This file is the source that
 * scripts/seed-mockapi.mjs uploads, and the "Use offline copy" fallback. After editing it,
 * run the seed script again so the API has the same data.
 */
export const CHARACTERS = [
  {
    id: 'dio',
    code: '01',
    name: 'Dio',
    fullName: 'Mohamad Dio Ridian',
    element: 'black-fire',
    role: 'System Analyst, Web Developer & UI/UX Designer',
    classTitle: 'System Analyst',
    tagline:
      'Analyzing business needs, developing scalable web applications, and designing user-centered digital experiences.',
    accentHex: '#e60012',
    secondaryHex: '#7a0009',
    accentRgb: '230, 0, 18',
    theme: {
      accent: '#e60012',
      deep: '#7a0009',
      bright: '#ff2b3b',
      text: '#ff5c68',
      onAccent: '#f5f5f5',
      onAccentShadow: '#0f0f0f',
      onPaper: '#d00010',
      titleShadow: '#e60012',
      rgb: '230, 0, 18',
      hatch: 'rgba(230, 0, 18, 0.30)',
    },
    avatarUrl: '/avatars/dio-formal.jpg',
    teaserAvatarUrl: '/team/dio.jpg',
    shardAvatarUrl: '/team/dio-shard.png?v=2',
    cardFrontUrl: '/team/dio-cutout.png',
    stats: [
      { label: 'System Analysis', value: 94 },
      { label: 'Web Dev', value: 90 },
      { label: 'UI/UX Design', value: 92 },
    ],
    topSkills: ['Laravel', 'React / Next.js', 'Figma', 'Visual Paradigm'],
    about: {
      headline: 'Bridging business objectives and technical implementation.',
      paragraphs: [
        'Passionate System Analyst, Web Developer, and UI/UX Designer with a strong interest in analyzing business needs, developing scalable web applications, and designing user-centered digital experiences. Experienced in gathering and documenting system requirements, modeling business processes, designing intuitive user interfaces, and building responsive web solutions.',
        'Skilled in system analysis, business process modeling, web development, Figma, and data analysis, with the ability to bridge business objectives and technical implementation. Committed to continuous learning and leveraging emerging technologies to create innovative, efficient, and impactful digital products.',
      ],
      location: 'Jakarta, Indonesia',
      status: 'Open for Opportunities',
      focus: 'System Analysis, Web Dev & UI/UX',
    },
    experience: [
      {
        id: 'lms-intern',
        period: 'Jul 2026 - Sep 2026',
        type: 'Internship',
        title: 'Full Stack Web Developer Intern',
        organization: 'Vocational High School 1 Barunawati Jakarta',
        description:
          'Collaborated to design and develop a web-based Learning Management System (LMS). Designed system architecture with UML diagrams, built frontend and backend components, and prepared comprehensive technical documentation.',
        tools: ['Visual Paradigm', 'UML Modeling', 'UI/UX Design', 'Full-Stack Web', 'Database Integration'],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'During my internship at Vocational High School 1 Barunawati, I collaborated with a development team to design and develop a web-based Learning Management System (LMS) aimed at supporting and improving digital learning activities for teachers and students. The project was developed as a practical solution to facilitate the management of learning materials, assignments, assessments, attendance, grades, and other academic activities through an integrated digital platform. Working in a remote environment, I actively participated throughout the software development lifecycle (SDLC), starting from requirements analysis and system planning to system design, implementation, testing, debugging, evaluation, and technical documentation.',
            ],
          },
          {
            heading: 'Analysis & Planning',
            paragraphs: [
              "During the analysis and planning phase, I contributed to identifying the functional requirements of the LMS based on the needs of different users, particularly administrators, teachers, and students. I analyzed the expected workflows and interactions between users and the system to ensure that the proposed features could support the school's learning processes effectively. I also helped translate these requirements into structured system designs and functional specifications that could be used as a reference during the development process.",
            ],
          },
          {
            heading: 'System Architecture & UML Modeling',
            paragraphs: [
              'One of my primary responsibilities was designing and modeling the system architecture using Visual Paradigm. I created and refined various UML diagrams, including Use Case Diagrams, Activity Diagrams, Sequence Diagrams, Class Diagrams, and other supporting system models. These diagrams were used to represent user interactions, business processes, system workflows, object relationships, and functional requirements. Through this process, I gained practical experience in system analysis and design while learning how to transform real-world business requirements into structured technical models that could be understood by both developers and stakeholders.',
            ],
          },
          {
            heading: 'UI/UX Design',
            paragraphs: [
              'I was also involved in designing the UI/UX of the LMS, focusing on creating an intuitive, consistent, and user-friendly interface for different types of users. I considered navigation structure, information hierarchy, layout consistency, usability, accessibility, and responsive design when developing the interface concepts. The design process focused on making important learning features easy to access while reducing unnecessary complexity for teachers and students.',
            ],
          },
          {
            heading: 'Full-Stack Development',
            paragraphs: [
              'On the development side, I contributed to building both the frontend and backend components of the LMS. My responsibilities included implementing user interface components, developing system functionalities, connecting application features with the database, and supporting communication between the user interface and server-side logic. I worked with web development technologies and frameworks to translate the system designs and requirements into functional application features.',
              'Database integration was another important part of my responsibilities. I worked with the database structure to ensure that information generated by different system features could be stored, retrieved, and managed properly.',
            ],
          },
          {
            heading: 'Collaboration & Testing',
            paragraphs: [
              'Throughout the development process, I collaborated closely with my teammate to implement, test, debug, and refine the system. We divided development tasks, discussed technical problems, reviewed system functionality, and evaluated the results of each implementation. When errors or unexpected behaviors occurred, I participated in troubleshooting and debugging to identify the underlying causes and determine appropriate solutions.',
              'I was also involved in the testing and evaluation stage of the project. I reviewed implemented features to ensure that they functioned according to the defined requirements and user workflows.',
            ],
          },
          {
            heading: 'Documentation',
            paragraphs: [
              'In addition to technical development, I prepared comprehensive technical documentation and internship reports throughout the project. The documentation covered the system background, requirements analysis, system architecture, UML modeling, database design, UI/UX design, implementation, testing, evaluation, and conclusions.',
            ],
          },
        ],
      },
      {
        id: 'al-muddatsiriyah-intern',
        period: 'Jun 2025 - Sep 2025',
        type: 'Internship',
        title: 'Full Stack Database Developer Intern',
        organization: 'Islamic Elementary School Al-Muddatsiriyah',
        description:
          'Contributed to the design and development of a web-based Student Database Management System. Utilized Visual Paradigm for system modeling, Laravel for development, and Figma for UI/UX design.',
        tools: ['Laravel', 'MySQL', 'Figma', 'Visual Paradigm', 'Microsoft Excel'],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'During my internship at Islamic Elementary School Al-Muddatsiriyah, I was involved in the development of a web-based Student Database Management System designed to improve the organization, management, accessibility, and accuracy of student-related information. The project aimed to provide a more structured digital solution for managing student data and reducing the limitations associated with manual data management. Throughout the internship, I actively contributed to several stages of the software development process, including system analysis, UI/UX design, data management, system implementation, testing, validation, and project documentation.',
            ],
          },
          {
            heading: 'System Analysis',
            paragraphs: [
              'One of my main responsibilities was assisting in the analysis of the existing student data management process. I examined how student information was collected, organized, stored, and accessed to identify potential challenges and areas for improvement. Based on this analysis, I contributed to defining system requirements and determining the necessary functionalities to support more efficient and structured student data management.',
            ],
          },
          {
            heading: 'Laravel Development',
            paragraphs: [
              'On the development side, I utilized Laravel as the primary web development framework to assist in building the student database management website. I contributed to implementing system features and ensuring proper communication between the user interface, backend processes, and database. I also worked with database-related processes, including storing, retrieving, updating, and managing student information. This experience provided me with practical knowledge of backend development and strengthened my understanding of how Laravel-based applications interact with relational databases.',
            ],
          },
          {
            heading: 'Data Validation',
            paragraphs: [
              'I was also responsible for managing and validating student data to help maintain the accuracy, consistency, and reliability of information within the system. This included reviewing existing datasets, identifying incomplete or inconsistent records, organizing student information, and ensuring that data followed the required structure and format. I utilized Microsoft Excel to assist with data preparation, organization, validation, and analysis before the information was integrated into the web-based system.',
            ],
          },
          {
            heading: 'UI/UX Design',
            paragraphs: [
              'In addition to database management, I contributed to the UI/UX design process using Figma. I designed and developed interface concepts and prototypes with a focus on usability, clarity, consistency, and ease of navigation. I considered information hierarchy, layout structure, navigation flow, user interaction, and overall visual consistency to ensure that users could manage and access student information efficiently.',
            ],
          },
          {
            heading: 'System Modeling & Documentation',
            paragraphs: [
              'For system analysis and documentation, I utilized Visual Paradigm to create system models and supporting documentation. I contributed to developing diagrams that represented system processes, user interactions, system components, and relationships between relevant data entities. These models helped provide a clearer understanding of the system structure and served as references throughout the development process.',
              'I also participated in testing, debugging, and system evaluation. I reviewed implemented functionalities to ensure that they operated according to the defined requirements and user workflows.',
            ],
          },
        ],
      },
      {
        id: 'gdsc-member',
        period: 'Feb 2023 - Aug 2024',
        type: 'Community',
        title: 'Member, Google Developer Student Clubs',
        organization: 'GDSC on Campus, Telkom University Jakarta Chapter',
        description:
          'Part of a technology-focused student community that provided opportunities to expand knowledge, explore new technologies, and connect with fellow students interested in software development and digital innovation.',
        tools: ['Software Development', 'Tech Community', 'Collaboration', 'Networking'],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'As a member of Google Developer Student Clubs (GDSC) on Campus, Telkom University Jakarta Chapter, I was part of a technology-focused student community that provided opportunities to expand my knowledge, explore new technologies, and connect with fellow students who shared similar interests in software development, technology, and digital innovation.',
            ],
          },
          {
            heading: 'Learning & Development',
            paragraphs: [
              'Throughout my involvement in the community, I participated in various activities, learning sessions, discussions, and knowledge-sharing opportunities related to technology and software development. These activities allowed me to gain additional exposure to topics and practices beyond what I encountered in academic coursework. I was able to learn from fellow students, explore different perspectives, and become more familiar with the broader technology ecosystem.',
            ],
          },
          {
            heading: 'Collaboration & Networking',
            paragraphs: [
              'As a community member, I also had opportunities to interact and collaborate with students from different academic and technical backgrounds. These interactions helped me improve my communication and teamwork skills while allowing me to exchange ideas, discuss technical topics, and learn from the experiences of other members.',
              'My involvement in GDSC also supported my professional development by providing an environment where I could strengthen my networking and interpersonal skills. I gained experience communicating with peers, participating in collaborative activities, and adapting to different working and learning environments.',
            ],
          },
          {
            heading: 'Impact',
            paragraphs: [
              'Overall, this experience broadened my perspective on technology and software development while strengthening my communication, teamwork, networking, collaboration, and continuous-learning skills. It also contributed to my personal and professional growth as an Information Systems student and aspiring technology professional.',
            ],
          },
        ],
      },
      {
        id: 'inaba-intern',
        period: 'Feb 2022 - May 2022',
        type: 'Field Work Practice',
        title: 'Graphic Design Intern',
        organization: 'Universitas Indonesia Membangun (INABA)',
        description:
          'Created and edited visual content for student recruitment and promotional activities. Utilized Adobe Photoshop, CorelDRAW, and Filmora to produce engaging visual and video content.',
        tools: ['Adobe Photoshop', 'CorelDRAW', 'Filmora', 'Visual Communication'],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              "During my Field Work Practice at Universitas Indonesia Membangun (INABA), I worked as a Graphic Design Intern supporting the university's promotional and communication activities. My responsibilities primarily focused on creating and editing visual content for student recruitment and other institutional needs based on design materials and references provided by the team.",
            ],
          },
          {
            heading: 'Graphic Design',
            paragraphs: [
              'I edited student admission and registration posters using Adobe Photoshop and CorelDRAW, refining layouts, typography, images, and visual elements to produce clear and engaging promotional materials. I worked with existing design assets and prepared materials provided by the team, making adjustments and ensuring that the final designs were visually consistent and suitable for publication.',
            ],
          },
          {
            heading: 'Video Editing',
            paragraphs: [
              'In addition to graphic design, I also contributed to video editing using Filmora. I edited video materials by arranging provided footage, adding text and visual elements, adjusting transitions, and refining the overall presentation to create more engaging video content.',
            ],
          },
          {
            heading: 'Skills Gained',
            paragraphs: [
              'This experience strengthened my practical skills in Adobe Photoshop, CorelDRAW, and Filmora, while also improving my understanding of visual communication, graphic design principles, content editing, attention to detail, and working according to organizational requirements and provided design guidelines.',
            ],
          },
        ],
      },
    ],
    education: [
      {
        period: '2023 – 2027',
        type: 'University',
        degree: 'Information Systems',
        institution: 'Telkom University Jakarta',
        highlights:
          'Studying Information Systems with a focus on business process analysis, system development, database management, and information technology. Developing skills in analyzing business requirements, designing effective digital solutions, and integrating technology to improve organizational processes and efficiency.',
      },
      {
        period: '2020 – 2023',
        type: 'Vocational High School',
        degree: 'Multimedia',
        institution: 'Vocational High School 1 Barunawati Jakarta',
        highlights:
          'Studied Multimedia with a focus on graphic design, visual communication, video production, and digital media. Developed practical skills in creating visual content, editing multimedia projects, and applying creative design principles across digital platforms.',
      },
    ],
    projects: [
      {
        id: 'subsense',
        title: 'Subsense',
        category: 'TechSprint Innovation Cup 2026',
        groups: ['UI/UX'],
        period: '2026',
        role: 'System Analyst & UI/UX Designer',
        description:
          'Subscription management & financial tracking app designed for TechSprint Innovation Cup 2026. Features intuitive interfaces with subscription analytics, smart reminders, and spending dashboards.',
        tech: ['Figma', 'UI/UX Design', 'Subscription Analytics', 'Financial Tracking'],
        link: '#projects',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Subsense is a subscription management and personal financial tracking application created for the TechSprint Innovation Cup 2026. The product addresses the growing problem of recurring digital expenses going unnoticed across streaming platforms, SaaS tools, and utility memberships.',
            ],
          },
          {
            heading: 'Problem & Objectives',
            paragraphs: [
              'Many users struggle to keep track of multiple billing cycles, free-trial expirations, and cumulative monthly subscription costs. Subsense aims to consolidate every recurring commitment into one clear dashboard so users can audit spending and cancel unused services proactively.',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Subscription Analytics: Visualizes monthly and yearly recurring expenditure breakdowns by category to highlight spending patterns.',
              '• Smart Billing Reminders: Sends timely pre-renewal alerts before automatic deductions occur, preventing accidental charges.',
              '• Spending Dashboards: Interactive overview displaying active plans, upcoming due dates, and potential monthly savings.',
            ],
          },
          {
            heading: 'Design & Analysis Approach',
            paragraphs: [
              'Focused on clear information hierarchy, calm dark-surface readability, and low-friction subscription onboarding flows. User journeys were mapped from requirement discovery through interactive Figma prototypes to ensure effortless navigation across mobile viewports.',
            ],
          },
        ],
      },
      {
        id: 'edura',
        title: 'Edura',
        category: 'Mobile E-Learning Platform',
        groups: ['Mobile', 'UI/UX'],
        period: '2025',
        role: 'UI/UX Designer & Product Concept',
        description:
          'Mobile-based e-learning platform providing affordable and accessible learning. Features structured roadmaps, premium courses, digital certificates, and gamification elements like badges.',
        tech: ['Figma', 'Mobile UI/UX', 'Gamification', 'E-Learning'],
        link: '#projects',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Edura is a mobile-based e-learning platform built around the mission of making structured skill acquisition affordable and accessible. Designed for students and self-learners, the app organizes learning paths into digestible milestones that maintain long-term motivation.',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Structured Learning Roadmaps: Guides learners step-by-step from foundational concepts to specialized competencies.',
              '• Premium & Accessible Courses: Curated modules featuring video lessons, reading summaries, and progress tracking.',
              '• Digital Certificates: Verifiable completion credentials generated once learners finish course assessments.',
              '• Gamification Elements: Achievement badges, streak trackers, and milestone rewards designed to sustain engagement.',
            ],
          },
          {
            heading: 'UX & Interface Highlights',
            paragraphs: [
              'Designed intuitive navigation patterns tailored for thumb-friendly mobile study sessions, combining clean lesson cards with visual progress rings and straightforward course discovery filters.',
            ],
          },
        ],
      },
      {
        id: 'finoria',
        title: 'Finoria',
        category: 'Mobile Banking Application',
        groups: ['Mobile', 'UI/UX'],
        period: '2025',
        role: 'UI/UX & System Flow Designer',
        description:
          'Smart and secure mobile banking application focusing on financial inclusion. Features biometric authentication, smart budgeting tools, and financial education modules.',
        tech: ['Figma', 'Fintech UX', 'Biometrics', 'Smart Budgeting'],
        link: '#projects',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Finoria is a smart and secure mobile banking concept centered on improving financial inclusion and everyday money management. The application pairs trustworthy banking workflows with accessible guidance so both first-time digital banking users and experienced savers feel confident.',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Biometric Authentication: Fast, secure login and transaction confirmation using fingerprint and facial verification flows.',
              '• Smart Budgeting Tools: Automated spending categorization, customizable monthly limits, and visual savings goal tracking.',
              '• Financial Education Modules: Bite-sized literacy cards integrated directly into the banking experience to build healthier financial habits.',
            ],
          },
          {
            heading: 'Security & Usability Focus',
            paragraphs: [
              'Mapped end-to-end transaction verification flows to minimize user error while keeping critical actions—transfers, bill payments, and budget adjustments—clear, transparent, and trustworthy.',
            ],
          },
        ],
      },
      {
        id: 'qateringgo',
        title: 'QateringGo',
        category: 'Web Catering Marketplace',
        groups: ['Web', 'UI/UX'],
        period: '2025',
        role: 'System Analyst & Web UI/UX Designer',
        description:
          'Web-based catering marketplace connecting customers, corporate clients, and vendors. Designed seamless workflows for online ordering, digital payments, and real-time order tracking.',
        tech: ['System Analysis', 'Figma', 'Web Marketplace', 'Order Tracking'],
        link: '#projects',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'QateringGo is a web-based catering marketplace designed to connect everyday customers, corporate event planners, and verified catering vendors on one unified platform. It simplifies discovering menus, comparing packages, and coordinating bulk food deliveries.',
            ],
          },
          {
            heading: 'Multi-Stakeholder Workflows',
            paragraphs: [
              '• Customer & Corporate Ordering: Supports customizable meal packages, scheduled event deliveries, and transparent quotation flows.',
              '• Vendor Management: Enables catering partners to showcase menus, manage incoming orders, and update preparation milestones.',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Online Ordering & Package Customization: Flexible portion selection and dietary filtering for personal or corporate events.',
              '• Digital Payments: Streamlined checkout workflow supporting transparent invoicing and digital payment confirmations.',
              '• Real-Time Order Tracking: Status timeline keeping buyers updated from order confirmation and kitchen preparation through delivery.',
            ],
          },
        ],
      },
    ],
    skillGroups: {
      hard: [
        {
          category: 'Frontend',
          items: ['HTML', 'CSS', 'JavaScript', 'React.js', 'Next.js', 'Tailwind CSS'],
        },
        {
          category: 'Backend',
          items: ['Laravel', 'PHP', 'MySQL', 'Bootstrap', 'Git'],
        },
        {
          category: 'Design & Analysis',
          items: [
            'Figma',
            'Visual Paradigm',
            'Photoshop',
            'CorelDRAW',
            'Filmora',
            'Microsoft Excel',
            'Power BI',
            'Microsoft Word',
          ],
        },
      ],
      soft: [
        {
          category: 'Interpersonal',
          items: ['Communication', 'Teamwork', 'Networking', 'Collaboration'],
        },
        {
          category: 'Self-Management',
          items: [
            'Problem Solving',
            'Time Management',
            'Adaptability',
            'Attention to Detail',
            'Continuous Learning',
          ],
        },
      ],
    },
    contact: {
      email: 'dio@portfolio.dev',
      github: 'https://github.com',
      linkedin: 'https://linkedin.com',
    },
  },
  {
    id: 'fahmi',
    code: '02',
    name: 'Fahmi',
    fullName: 'Muhammad Fahmi Yusuf',
    element: 'lightning',
    role: 'Web Developer & Data Analyst',
    classTitle: 'Data & Web Specialist',
    tagline:
      'Combining web development, data analysis, and structured administration to solve real-world problems.',
    accentHex: '#facc15',
    secondaryHex: '#854d0e',
    accentRgb: '250, 204, 21',
    theme: {
      accent: '#facc15',
      deep: '#854d0e',
      bright: '#fef08a',
      text: '#fde047',
      onAccent: '#0f0f0f',
      onAccentShadow: '#f5f5f5',
      onPaper: '#a16207',
      titleShadow: '#b88600',
      rgb: '250, 204, 21',
      hatch: 'rgba(250, 204, 21, 0.24)',
    },
    avatarUrl: '/avatars/fahmi-formal.jpg',
    teaserAvatarUrl: '/team/fahmi.jpg',
    shardAvatarUrl: '/team/fahmi-shard.png?v=2',
    cardFrontUrl: '/team/fahmi-cutout.png',
    stats: [
      { label: 'Web Dev', value: 88 },
      { label: 'Data Analysis', value: 91 },
      { label: 'Administration', value: 93 },
    ],
    topSkills: ['React / Next.js', 'SQL & Python', 'Microsoft Excel', 'PHP & MySQL'],
    about: {
      headline:
        'Applying web development, data analysis, and structured administration to solve real-world problems.',
      paragraphs: [
        'I am Muhammad Fahmi Yusuf, an active undergraduate Information Systems student at Telkom University Jakarta with a strong interest in Web Development, Data Analysis, and applying information technology to solve real-world challenges.',
        'Experienced in administration and data processing using Microsoft Excel, SQL, and foundational Python, and familiar with web development using HTML, CSS, JavaScript, PHP, React, Next.js, and MySQL. Backed by 3+ professional work experiences and 1 Data Analytics certification, I am detail-oriented, a fast learner, and thrive in collaborative teams.',
      ],
      location: 'Jakarta, Indonesia',
      status: 'Open for Opportunities',
      focus: 'Web Development, Data Analysis & Administration',
    },
    experience: [
      {
        id: 'manbaul-chairat-staff',
        period: 'Jan 2023 – May 2023',
        type: 'Teaching & Admin',
        title: 'Instructor & Administrative Staff',
        organization: 'MI Manbaul Chairat · Jakarta Barat',
        description:
          'Taught Arabic language across 3 elementary classes (Grades 3–6 MI), managed school documents and administrative records using Microsoft Word & Excel, and maintained active communication with teaching staff.',
        tools: [
          'Microsoft Excel',
          'Microsoft Word',
          'Document Management',
          'Arabic Instruction',
          'Team Coordination',
        ],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Served as an Instructor and Administrative Staff member at MI Manbaul Chairat (Jakarta Barat) from January to May 2023, balancing classroom instruction across multiple grade levels with structured school data administration.',
            ],
          },
          {
            heading: 'Key Responsibilities',
            paragraphs: [
              '• Taught Arabic language to Grades 3–6 MI across 3 active classes.',
              '• Managed institutional documents, academic files, and school data using Microsoft Word and Microsoft Excel.',
              '• Maintained active, structured communication and coordination with fellow teaching staff to support daily school operations.',
            ],
          },
        ],
      },
      {
        id: 'al-kaffah-staff',
        period: 'Sep 2022 – Dec 2022',
        type: 'Teaching & Admin',
        title: 'Teaching Assistant & Administrative Staff',
        organization: 'Pondok Pesantren Al Kaffah · Tangerang',
        description:
          'Taught Mutholaah to 20 seventh-grade (Class 1 MTs) students, managed academic records and attendance tracking in Microsoft Excel, and supported daily institutional operations and class preparation.',
        tools: [
          'Microsoft Excel',
          'Attendance Tracking',
          'Academic Administration',
          'Mutholaah Instruction',
          'Daily Operations',
        ],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Worked as a Teaching Assistant and Administrative Staff member at Pondok Pesantren Al Kaffah (Tangerang) from September to December 2022, supporting both classroom learning and organized administrative tracking.',
            ],
          },
          {
            heading: 'Key Responsibilities',
            paragraphs: [
              '• Taught Mutholaah to 20 students in Class 1 MTs.',
              '• Managed academic records and structured student attendance logs using Microsoft Excel.',
              '• Supported daily institutional operations and classroom preparation alongside staff and instructors.',
            ],
          },
        ],
      },
      {
        id: 'daar-el-manshur-staff',
        period: 'Jun 2022 – Aug 2022',
        type: 'Teaching & Admin',
        title: 'Administrative Staff & Instructor',
        organization: 'Pondok Pesantren Daar El Manshur · Depok',
        description:
          'Taught Shorof to 42 ninth-grade (Class 3 MTs) students, managed student records and academic documentation with Microsoft Word & Excel, and coordinated with instructors and staff for smooth operations.',
        tools: [
          'Microsoft Excel',
          'Microsoft Word',
          'Student Data Management',
          'Shorof Instruction',
          'Operational Coordination',
        ],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Served as Administrative Staff and Instructor at Pondok Pesantren Daar El Manshur (Depok) from June to August 2022, handling classroom instruction for senior MTs students alongside digital student documentation.',
            ],
          },
          {
            heading: 'Key Responsibilities',
            paragraphs: [
              '• Taught Shorof to 42 students in Class 3 MTs.',
              '• Managed student records and academic documentation systematically using Microsoft Word and Microsoft Excel.',
              '• Coordinated closely with instructors and administrative staff to keep daily institutional operations running smoothly.',
            ],
          },
        ],
      },
    ],
    education: [
      {
        period: '2023 – Present',
        type: 'University',
        degree: 'Bachelor of Information Systems (S1) · GPA 3.18',
        institution: 'Telkom University Jakarta',
        highlights:
          'Studying Information Systems with relevant coursework in Database Systems (Basis Data), Systems Analysis (Analisis Sistem), and Business Statistics (Statistika Bisnis), complemented by 1 Data Analytics Certification.',
      },
    ],
    projects: [],
    skillGroups: {
      hard: [
        {
          category: 'Web Development',
          items: ['HTML', 'CSS', 'JavaScript', 'PHP', 'React', 'Next.js', 'MySQL'],
        },
        {
          category: 'Data Analysis',
          items: [
            'Microsoft Excel',
            'Pivot Table',
            'VLOOKUP / HLOOKUP',
            'SQL',
            'Python',
            'Data Visualization',
          ],
        },
        {
          category: 'IT & Technical',
          items: ['Computer Networking', 'Troubleshooting', 'Microsoft Word'],
        },
      ],
      soft: [
        {
          category: 'Administration',
          items: [
            'Document Management',
            'Data Recording',
            'Team Coordination',
            'Digital Archiving',
          ],
        },
        {
          category: 'Languages & Strengths',
          items: [
            'Indonesian',
            'English',
            'Arabic',
            'Attention to Detail',
            'Fast Learner',
            'Teamwork',
          ],
        },
      ],
    },
    contact: {
      email: 'fahmi@portfolio.dev',
      github: 'https://github.com',
      linkedin: 'https://linkedin.com',
    },
  },
  {
    id: 'triztan',
    code: '03',
    name: 'Triztan',
    fullName: 'Triztan Fairuz Portanio Herangga',
    element: 'dark-light',
    role: 'Backend & Cloud Engineer',
    classTitle: 'AI Engineer',
    tagline: 'Building RAG-powered AI tools and the backends that keep them honest.',
    accentHex: '#88205c',
    secondaryHex: '#4c1034',
    accentRgb: '136, 32, 92',
    theme: {
      accent: '#88205c',
      deep: '#4c1034',
      bright: '#b53880',
      text: '#df7ab3',
      onAccent: '#f5f5f5',
      onAccentShadow: '#0f0f0f',
      onPaper: '#75184d',
      titleShadow: '#88205c',
      rgb: '136, 32, 92',
      hatch: 'rgba(176, 48, 122, 0.34)',
    },
    avatarUrl: '/avatars/triztan-formal.jpg?v=2',
    teaserAvatarUrl: '/team/triztan.png',
    shardAvatarUrl: '/team/triztan-shard.png?v=2',
    cardFrontUrl: '/team/triztan-cutout.png',
    stats: [
      { label: 'Applied AI', value: 90 },
      { label: 'Backend', value: 88 },
      { label: 'Data', value: 82 },
    ],
    topSkills: ['RAG / LLM', 'Python / FastAPI', 'SQL', 'Docker'],
    about: {
      headline: 'Turning company documents into answers people can check.',
      paragraphs: [
        'Information Systems student with a dual focus on data analytics and applied AI. Hands-on experience building a RAG-based chatbot, including hybrid retrieval, source citation, and LLM routing between on-premise and commercial models.',
        'Strong foundation in data mining, business intelligence, and SQL, with practical skills in Python, FastAPI, Express.js, and Flutter. Analytical, detail-oriented, and comfortable testing and debugging systems end to end in team projects.',
      ],
      location: 'Jakarta, Indonesia',
      status: 'Open for Opportunities',
      focus: 'Applied AI, RAG & Backend Systems',
    },
    experience: [
      {
        id: 'idx-intern',
        period: 'Jul 2026 - Sep 2026',
        type: 'Internship',
        title: 'Software Developer Intern',
        organization: 'Indonesia Stock Exchange (IDX)',
        description:
          'Built a proof-of-concept enterprise RAG chatbot in a two-person team, with LLM routing between an on-premise model and commercial APIs. Worked on the RAG pipeline, chat history, PDF export, source citations and confidence scoring.',
        tools: ['Python', 'FastAPI', 'Next.js', 'PostgreSQL', 'ChromaDB', 'LangChain', 'Ollama', 'Docker'],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'During my internship at the Indonesia Stock Exchange, I worked in a two-person team on a proof of concept for an enterprise chatbot that answers questions from documents the organisation uploads. The requirements came from a function in an internal software requirements specification, and the goal was to show that such a chatbot could be useful without sending confidential data to outside providers.',
            ],
          },
          {
            heading: 'My Responsibilities',
            paragraphs: [
              '• RAG pipeline: hybrid retrieval that combines dense vector search (ChromaDB) with BM25 keyword search, and query rewriting that turns the chat history into a standalone search query.',
              '• Answers users can check: source citations for every answer and a confidence score based on retrieval similarity.',
              '• Chat history and PDF export of conversations.',
              '• Contributed to the routing between an on-premise LLM (Ollama) and commercial APIs (Groq, Gemini, Mistral, Cloudflare), so sensitive or PII-containing prompts stay on-premise.',
            ],
          },
          {
            heading: 'Testing & Debugging',
            paragraphs: [
              'The project ended with 248 automated tests and a 63-scenario acceptance test. I traced the failing scenarios to six root causes and fixed the ones that were bugs, including a ranking bug where keyword (BM25) matches on exact identifiers were cut off before they reached the answer, and a typo-tolerance gap that let a sensitive prompt slip past the on-premise routing check.',
            ],
          },
          {
            heading: 'Collaboration',
            paragraphs: [
              'The work was split flexibly: we agreed on each feature before building it. My teammate focused mainly on authentication, multi-factor login, guardrails, the helpdesk and most of the frontend, while I focused on retrieval and the answer pipeline.',
            ],
          },
        ],
      },
    ],
    education: [
      {
        period: '2023 – Present',
        type: 'University',
        degree: 'Information Systems',
        institution: 'Telkom University Jakarta',
        highlights:
          'GPA 3.71/4.00. Studying how information systems, software and business processes fit together, with a growing focus on AI and RAG. Currently working on a capstone project and a final thesis.',
      },
      {
        period: '2019 – 2022',
        type: 'Senior High School',
        degree: 'Social Studies',
        institution: 'SMA Yayasan Pupuk Kaltim, Bontang',
        highlights: 'Completed senior high school with a focus on social studies.',
      },
    ],
    projects: [
      {
        id: 'enterprise-rag-chatbot',
        title: 'Enterprise RAG Chatbot',
        category: 'Internship Proof of Concept',
        groups: ['Web', 'Backend'],
        period: '2026',
        role: 'RAG & Backend Developer',
        description:
          'Enterprise chatbot grounded in company documents. Sensitive prompts stay on a local on-premise LLM, everything else can use commercial APIs, and low-confidence answers escalate to a human helpdesk.',
        tech: ['Python', 'FastAPI', 'Next.js', 'PostgreSQL', 'ChromaDB', 'LangChain', 'Ollama', 'Docker'],
        link: 'https://github.com/jonathankenan/enterprise-rag-chatbot',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'A proof of concept built during my internship at the Indonesia Stock Exchange in a two-person team. Users ask questions and get answers grounded in documents the organisation uploaded. Before a prompt reaches any model it is checked: if it contains sensitive keywords or personal data, it is forced to the on-premise model so nothing confidential leaves the building.',
              'Repository: https://github.com/jonathankenan/enterprise-rag-chatbot',
            ],
          },
          {
            heading: 'Retrieval Pipeline (my part)',
            paragraphs: [
              '• Hybrid retrieval: ChromaDB dense vectors (all-MiniLM-L6-v2 embeddings) combined with BM25 keyword search through LangChain’s EnsembleRetriever.',
              '• Query rewriting: the chat history is condensed into a standalone search query, so follow-up questions still find the right passages.',
              '• Source citations and a confidence score for every answer, chat history, and PDF export of a conversation.',
            ],
          },
          {
            heading: 'LLM Routing & Privacy',
            paragraphs: [
              '• Five LLM backends behind one interface: Ollama on-premise plus Groq, Gemini, Mistral and Cloudflare Workers AI.',
              '• Personal data is masked with Microsoft Presidio before it reaches a model and restored in the reply, and an IT admin can force every request on-premise.',
              '• When retrieval confidence is too low, the system opens a helpdesk ticket instead of guessing.',
            ],
          },
          {
            heading: 'Quality',
            paragraphs: [
              '248 automated tests and a 63-scenario acceptance test, with the failures traced to six root causes. Authentication, MFA, guardrails and the helpdesk were built mainly by my teammate.',
            ],
          },
        ],
      },
      {
        id: 'gymbro',
        title: 'Gymbro',
        category: 'Fitness Mobile App (Team Project)',
        groups: ['Mobile', 'Backend'],
        period: 'Apr - Jun 2026',
        role: 'Full-Stack Developer, Workout Catalogue Module',
        description:
          'Fitness and lifestyle mobile app built by a 7-person Scrum team, where every member owned one feature module end to end. I built the workout catalogue and discovery module, from database schema to Flutter screens.',
        tech: ['Flutter', 'Express.js', 'MySQL', 'REST API', 'Scrum', 'Git'],
        link: 'https://github.com/PPL-Kelompok-C-Tugas-Besar/S1SIKJ2305-KELC',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Gymbro is the team project for the Software Engineering Project course at Telkom University: a fitness app for students with a workout catalogue, progress tracking and a simulated supplement marketplace. One Flutter app serves both users and admins, backed by an Express REST API and a cloud-hosted MySQL database.',
              'Repository: https://github.com/PPL-Kelompok-C-Tugas-Besar/S1SIKJ2305-KELC',
            ],
          },
          {
            heading: 'My Module: Workout Catalogue & Discovery',
            paragraphs: [
              '• MySQL schema and seed data for the exercise catalogue.',
              '• Express REST endpoints that serve the catalogue.',
              '• Flutter screens with filters by muscle group and difficulty, and exercise detail pages with visual guides and written instructions.',
              '• Refactored the home screen and introduced a shared colour palette so the screens look consistent.',
            ],
          },
          {
            heading: 'Working With the Team',
            paragraphs: [
              'Other modules depend on the catalogue data, such as workout sessions and daily recommendations, so the endpoints had to fit what teammates needed. The team worked in two Scrum sprints over 11 weeks, tracked in Jira, with a feature-branch workflow and pull requests into a shared develop branch.',
            ],
          },
        ],
      },
      {
        id: 'coinpath',
        title: 'Coinpath',
        category: 'Personal Budgeting PWA',
        groups: ['Web'],
        period: '2026',
        role: 'Solo Developer',
        description:
          'A personal budgeting app: track spending against per-category monthly limits and an allowance, follow savings goals, and see where the money went. Installable, works offline, and syncs through Firebase.',
        tech: ['Vanilla JS', 'PWA', 'Firebase', 'Firestore', 'Vercel', 'Playwright'],
        link: 'https://coinpath-app.vercel.app/',
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Coinpath is a rupiah-first budgeting app that I built on my own. It is deliberately small: no framework and no build step, just HTML, CSS and JavaScript, with Firebase for sign-in and data and Vercel for hosting.',
              'Live: https://coinpath-app.vercel.app/',
              'Repository: https://github.com/portannn/coinpath-app',
            ],
          },
          {
            heading: 'Features',
            paragraphs: [
              '• Five screens: home, budgets, trends, history and more, all following one selected month.',
              '• Per-category limits with colour-coded warnings, savings goals, recurring transactions, and CSV import and export.',
              '• Hand-rolled charts (no chart library) and light and dark themes.',
              '• A "left today" figure and a need/want tag on every expense, to make impulse spending visible on the day it happens.',
            ],
          },
          {
            heading: 'Offline & Sync',
            paragraphs: [
              'The app installs to the home screen and works offline through a service worker and Firestore’s local cache. A sync indicator tells offline, saving, reconnecting and error apart, because each one has a different fix. Firestore security rules keep every user’s data private, and Playwright test suites cover the logic and the main UI flows.',
            ],
          },
        ],
      },
    ],
    skillGroups: {
      hard: [
        {
          category: 'AI & Data',
          items: ['RAG', 'LLM Integration', 'LangChain', 'ChromaDB', 'Ollama', 'Python', 'SQL', 'K-Means / CRISP-DM'],
        },
        {
          category: 'Backend',
          items: ['FastAPI', 'Express.js', 'REST APIs', 'PostgreSQL', 'MySQL', 'Firebase / Firestore'],
        },
        {
          category: 'Frontend & Tools',
          items: ['Next.js', 'Flutter', 'JavaScript', 'Git / GitHub', 'Docker', 'Vercel', 'Playwright', 'Linux'],
        },
      ],
      soft: [
        {
          category: 'Interpersonal',
          items: ['Teamwork', 'Communication', 'Scrum Collaboration'],
        },
        {
          category: 'Self-Management',
          items: ['Analytical Thinking', 'Attention to Detail', 'Testing & Debugging', 'Continuous Learning'],
        },
      ],
    },
    contact: {
      email: 'kingswata@gmail.com',
      github: 'https://github.com/portannn',
      linkedin: 'https://linkedin.com/in/triztan-2005',
    },
  },
  {
    id: 'seto',
    code: '04',
    name: 'Seto',
    fullName: 'Seto Romie Dharmansyah',
    element: 'water',
    role: 'Full-Stack Web & Mobile Developer',
    classTitle: 'Full-Stack Architect',
    tagline:
      'Engineering dynamic, responsive, and client-centric web and cross-platform applications.',
    accentHex: '#38bdf8',
    secondaryHex: '#0c4a6e',
    accentRgb: '56, 189, 248',
    theme: {
      accent: '#38bdf8',
      deep: '#0c4a6e',
      bright: '#7dd3fc',
      text: '#7dd3fc',
      onAccent: '#0f0f0f',
      onAccentShadow: '#f5f5f5',
      onPaper: '#0369a1',
      titleShadow: '#0284c7',
      rgb: '56, 189, 248',
      hatch: 'rgba(56, 189, 248, 0.28)',
    },
    avatarUrl: '/avatars/seto-formal.jpg',
    teaserAvatarUrl: '/team/seto.jpg',
    cardFrontUrl: '/team/seto-cutout.png',
    stats: [
      { label: 'Full-Stack Web', value: 93 },
      { label: 'REST API & DB', value: 91 },
      { label: 'Mobile & UI/UX', value: 88 },
    ],
    topSkills: ['Laravel', 'Next.js', 'Node.js', 'Flutter'],
    about: {
      headline: 'Building scalable full-stack solutions from technical requirements to deployment.',
      paragraphs: [
        'Passionate Web Developer and Information Systems student at Telkom University Jakarta with practical experience in engineering dynamic, responsive, and client-centric web applications. Experienced in developing full-stack web solutions from initial technical requirements to deployment, ensuring scalable database structures and clean interface design.',
        'Skilled in modern web and cross-platform technologies including Laravel, Next.js, Node.js, Flutter, and relational database management (MySQL / SQL). Demonstrates strong analytical thinking, collaborative teamwork, and proactive technical problem-solving to overcome complex development hurdles and build impactful digital experiences.',
        'Interests span Web App Development, Mobile App Development, and Game Development, alongside creative pursuits in Photography & Visual Arts, Literature & Storytelling, and Movies.',
      ],
      location: 'Jakarta, Indonesia',
      status: 'Open for Opportunities',
      focus: 'Full-Stack Web, Mobile & REST APIs',
    },
    experience: [
      {
        id: 'andal-rancang-intern',
        period: 'Jan 2022 - May 2022',
        type: 'Practical Work Experience (PWE) / Internship',
        title: 'Web Developer',
        organization: 'Andal Rancang Multi Solusi',
        description:
          'Specialized in the end-to-end development of dynamic web solutions meticulously aligned with client needs and technical specifications within a cross-functional development team.',
        tools: ['Web Development', 'HTML & CSS', 'JavaScript', 'PHP & SQL', 'Team Collaboration'],
        details: [
          {
            heading: 'Overview',
            paragraphs: [
              'Completed Practical Work Experience (PWE) / Internship as a Web Developer at Andal Rancang Multi Solusi from January 2022 to May 2022. Specialized in building dynamic web solutions carefully tailored to client requirements and technical specifications.',
            ],
          },
          {
            heading: 'Responsibilities & Engineering Workflow',
            paragraphs: [
              '• End-to-End Web Development: Contributed across requirement alignment, feature implementation, testing, and deployment of dynamic web applications.',
              '• Cross-Functional Collaboration: Worked alongside a cross-functional development team to deliver maintainable code, validate functionality, and meet technical objectives.',
            ],
          },
          {
            heading: 'Professional & Analytical Growth',
            paragraphs: [
              'Strengthened professional communication, sharp critical thinking, proactive technical problem-solving, and rigorous time management throughout real-world project delivery cycles.',
            ],
          },
        ],
      },
    ],
    education: [
      {
        period: '2023 – 2027',
        type: 'University',
        degree: 'Information Systems',
        institution: 'Telkom University Jakarta',
        highlights:
          'Studying Information Systems with a strong focus on web application development, database management, software engineering, and business process integration. Actively applying software development practices, optimizing relational database architectures, and engineering robust web systems to solve real-world problems.',
      },
    ],
    projects: [
      {
        id: 'car-dealer-marketplace',
        title: 'Car Dealer Marketplace',
        category: 'Full-Stack Automotive Platform',
        groups: ['Web', 'Backend'],
        period: '2025',
        role: 'Full-Stack Developer',
        description:
          'Full-stack automotive marketplace architected with a Laravel 12 REST API backend and Next.js 16 (TypeScript) frontend, featuring vehicle inventory CRUD, sales transaction processing, and NHTSA API integration.',
        tech: ['Laravel 12', 'Next.js 16', 'TypeScript', 'Laravel Sanctum', 'Tailwind CSS', 'MySQL'],
        link: 'https://github.com/XetoND/Car-Marketplace',
        details: [
          {
            heading: 'Background & Objectives',
            paragraphs: [
              'Background: Independent used-car dealers and private sellers often manage vehicle listings across scattered spreadsheets and chat apps, making inventory tracking, standardized vehicle specifications, and purchase confirmation error-prone.',
              'Objectives: Build a centralized full-stack automotive marketplace with standardized make/model data from NHTSA, transparent buyer-to-seller booking transactions, and an admin approval workflow to prevent double-booking.',
              'Repository: https://github.com/XetoND/Car-Marketplace',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Authentication & Ownership Security: Public browsing routes (/api/mobils) paired with Laravel Sanctum Bearer token protection (auth:sanctum) and server-side owner_id validation on listing updates and deletions.',
              '• Vehicle Inventory Management (CRUD): Multi-parameter catalog filtering by search query, brand, year, and location, plus vehicle photo uploads (up to 5 MB) across /mobil, /jual, /edit, and /dashboard.',
              '• Atomic Sales Transactions & Admin Panel: Database-transactional purchase creation with automatic 5% admin fee calculation, booked status locking, self-purchase prevention, and admin confirmation endpoints.',
              '• NHTSA External API Integration: Fetches standardized vehicle brands and models from NHTSA vPIC API with local database caching (brand_cache and model_cache) for faster lookups.',
            ],
          },
          {
            heading: 'Technology Stack',
            paragraphs: [
              '• Backend: Laravel 12 (PHP 8.2), Laravel Sanctum, Laravel Reverb, MySQL / SQLite.',
              '• Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS.',
              '• External Services & Testing: NHTSA vPIC REST API, Postman.',
            ],
          },
          {
            heading: 'My Contribution',
            paragraphs: [
              '• Architected the relational database schema, REST API controllers (MobilController, TransaksiController, NhtsaController), and Sanctum authentication middleware end-to-end.',
              '• Built the responsive Next.js TypeScript frontend pages (catalog, vehicle detail, seller dashboard, booking checkout, and admin confirmation panel) and integrated API caching for NHTSA vehicle lookups.',
            ],
          },
        ],
      },
      {
        id: 'gymbro',
        title: 'GymBro',
        category: 'Cross-Platform Fitness & Workout Tracker',
        groups: ['Mobile', 'Backend'],
        period: '2026',
        role: 'Backend & Mobile App Developer',
        description:
          'Cross-platform fitness and workout tracking application featuring a Node.js (Express 5) + MySQL REST API paired with a Flutter mobile client, MET-based calorie estimation, progress history, and an admin management suite.',
        tech: ['Node.js', 'Express 5', 'MySQL', 'Flutter', 'JWT Auth', 'Cloudinary'],
        link: 'https://github.com/portannn/gymbro-personal',
        details: [
          {
            heading: 'Background & Objectives',
            paragraphs: [
              'Background: Many beginner gym-goers struggle to follow structured workout routines, estimate calories burned accurately based on body weight, and keep a consistent log of weight progression in one mobile app.',
              'Objectives: Deliver a cross-platform fitness tracker backed by a reliable REST API that personalizes onboarding goals, calculates MET-based calorie expenditure per session, and provides admins with a clean catalog management workflow.',
              'Repository: https://github.com/portannn/gymbro-personal',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Secure JWT Auth & Onboarding: Registration and login with bcrypt password hashing, persistent Flutter token storage via flutter_secure_storage, and personalized onboarding for gender, fitness goals, current weight, and target weight.',
              '• Workout Catalog & MET Calorie Engine: Structured exercise and workout program library with POST /api/calories/calculate computing burned calories via duration × (MET × 3.5 × weight_kg) / 200.',
              '• History & Weight Progress Tracking: Paginated workout history logs (GET/POST /api/users/history) and weight progression tracking screens.',
              '• Admin Suite & Cloudinary Media Pipeline: Role-based admin CRUD (requireAdmin) for users, workouts, exercises, and supplements, with multipart media uploads via Multer and Cloudinary.',
            ],
          },
          {
            heading: 'Technology Stack',
            paragraphs: [
              '• Backend: Node.js, Express 5, MySQL (mysql2), bcrypt, jsonwebtoken, Multer, Cloudinary.',
              '• Mobile Client: Flutter (Dart), Provider state management, flutter_secure_storage.',
            ],
          },
          {
            heading: 'My Contribution',
            paragraphs: [
              '• Designed and implemented the Express 5 + MySQL REST API endpoints, JWT & role-based authorization middleware (verifyToken, requireAdmin), and the MET calorie calculation service.',
              '• Built the Cloudinary multipart media upload pipeline with temporary file cleanup and integrated the Flutter mobile screens for authentication, workout logging, and weight progress tracking.',
            ],
          },
        ],
      },
      {
        id: '4-abadi-portfolio',
        title: '4 Abadi — Interactive Team Portfolio',
        category: 'Interactive Web Application',
        groups: ['Web', 'UI/UX'],
        period: '2026',
        role: 'Frontend & UI/UX Developer',
        description:
          'Persona 5-inspired interactive team portfolio built with Vue 3, Vue Router, and Vite, featuring 3D parallax character cards, a Web Audio BGM player, live MockAPI CRUD editing, and responsive layouts.',
        tech: ['Vue 3', 'Vue Router', 'Vite', 'Vitest', 'MockAPI', 'Vercel'],
        link: 'https://4abadi.vercel.app/',
        details: [
          {
            heading: 'Background & Objectives',
            paragraphs: [
              'Background: Static resume websites rarely capture a development team’s personality or let visitors explore multiple members’ projects, skills, and experiences cohesively in one place.',
              'Objectives: Create a memorable, accessible, and responsive team portfolio web app where visitors can switch between team members, search and filter all team projects, inspect detailed project galleries, and update content live via a password-protected API proxy.',
              'Live Site: https://4abadi.vercel.app/',
            ],
          },
          {
            heading: 'Key Features',
            paragraphs: [
              '• Interactive Welcome & 3D Character Select: Ransom-note typography, cracked shard wall layout, spring-physics 3D parallax character cards, and custom comic/elemental page transitions.',
              '• Member Portfolio & Project Detail Pages: Per-character color themes, sticky navigation, project screenshot galleries (desktop & mobile frames), and prev/next detail navigation.',
              '• All Projects Showcase: Real-time search, member filter, and category filter (Web, Mobile, UI/UX, Backend) with live result counts.',
              '• BGM Player & Password-Protected CRUD: Continuous background music player with Web Audio fallback and a server-proxied edit mode (/api/characters) backed by MockAPI.',
            ],
          },
          {
            heading: 'Technology Stack',
            paragraphs: [
              '• Frontend: Vue 3 (Composition API), Vue Router 4, Vite 6, CSS Custom Properties.',
              '• Backend Proxy & Deployment: Node.js serverless handler (/api/characters), MockAPI, Vercel.',
              '• Testing: Vitest, Vue Test Utils, jsdom.',
            ],
          },
          {
            heading: 'My Contribution',
            paragraphs: [
              '• Built the Seto portfolio profile, custom silhouette & visual assets, responsive 3D card parallax interactions, and the Persona 5 BGM player component.',
              '• Separated per-character color themes into local code (characterThemes.js), added live profile editing support in the portfolio editor, and verified responsive layouts and unit tests.',
            ],
          },
        ],
      },
    ],
    skillGroups: {
      hard: [
        {
          category: 'Frontend & Mobile',
          items: ['Next.js', 'Flutter', 'JavaScript', 'HTML & CSS', 'Responsive UI/UX Design'],
        },
        {
          category: 'Backend & Database',
          items: [
            'Laravel',
            'Node.js (REST API)',
            'PHP',
            'Relational Database Management (MySQL / SQL)',
            'Laravel Sanctum & API Authentication',
          ],
        },
        {
          category: 'Tools & Integration',
          items: [
            'Git / Version Control',
            'Axios / Third-Party API Integration (NHTSA)',
            'Postman (API Testing)',
            'Web Design',
          ],
        },
      ],
      soft: [
        {
          category: 'Interpersonal',
          items: ['Teamwork & Collaboration', 'Effective Communication', 'Active Listening'],
        },
        {
          category: 'Self-Management',
          items: [
            'Critical Thinking',
            'Problem Solving',
            'Time Management',
            'Adaptability & Continuous Learning',
          ],
        },
      ],
    },
    contact: {
      email: 'seto@portfolio.dev',
      github: 'https://github.com/XetoND',
      linkedin: 'https://linkedin.com',
    },
  },
]
