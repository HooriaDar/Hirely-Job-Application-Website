// Seeds the fixed skill list (Table 8), the administrator account (REQ-F1-5: never through
// public sign-up) and, when asked, the sample data used during the course (BR-12, AS-4).
import { q, one, tx } from './db.js';
import { PRIVACY_VERSION, SKILL_GROUPS, addDays, isEmail, normalizeEmail, pktToday } from './util.js';
import { hashPassword } from './routes/auth.js';

export async function seedSkills() {
  for (const [grp, names] of Object.entries(SKILL_GROUPS)) {
    for (const name of names) {
      await q('insert into skills (name, grp) values ($1, $2) on conflict (name) do nothing', [name, grp]);
    }
  }
}

export async function seedAdmin() {
  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const pw = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Hirely Administrator').trim();
  if (!email) {
    console.warn('ADMIN_EMAIL is not set, so no administrator account was created.');
    return;
  }
  if (!isEmail(email) || pw.length < 12 || pw.length > 64) {
    console.warn('ADMIN_EMAIL must be a valid address and ADMIN_PASSWORD 12 to 64 characters. No administrator was created.');
    return;
  }
  const existing = await one('select id, role from users where email = $1', [email]);
  if (existing) {
    if (existing.role !== 'admin') console.warn(`${email} already belongs to a non-admin account; no administrator was created.`);
    return;
  }
  await tx(async (query) => {
    const [u] = await query(
      "insert into users (role, full_name, email, password_hash, activated_at) values ('admin', $1, $2, $3, now()) returning id",
      [name, email, await hashPassword(pw)],
    );
    await query('insert into consent_records (user_id, version) values ($1, $2)', [u.id, PRIVACY_VERSION]);
  });
  console.log(`Administrator account created for ${email}.`);
}

const SAMPLE_EMPLOYERS = [
  {
    email: 'hr@pixelforge.example.com', org: 'PixelForge Studio', contact: 'Sara Ahmed', status: 'approved',
    website: 'https://pixelforge.example.com',
    description: 'PixelForge is a small remote design and web studio that builds websites and brand material for local businesses in Pakistan.',
  },
  {
    email: 'jobs@datanest.example.com', org: 'DataNest Analytics', contact: 'Usman Tariq', status: 'approved',
    website: 'https://datanest.example.com',
    description: 'DataNest helps small companies clean, analyse and report on their sales and customer data with Python and spreadsheets.',
  },
  {
    email: 'team@inkwell.example.com', org: 'Inkwell Content Co.', contact: 'Ayesha Khan', status: 'approved',
    website: 'https://inkwell.example.com',
    description: 'Inkwell writes blog posts, product copy and social media content for start-ups and online shops in English and Urdu.',
  },
  {
    email: 'contact@brightpath.example.com', org: 'BrightPath Tutors', contact: 'Hamza Ali', status: 'approved',
    website: 'https://brightpath.example.com',
    description: 'BrightPath runs online tutoring for O and A level students and needs patient tutors for evening sessions over video call.',
  },
  {
    email: 'founder@greenleaf.example.com', org: 'GreenLeaf Startup', contact: 'Bilal Raza', status: 'pending',
    website: 'https://greenleaf.example.com',
    description: 'GreenLeaf is an early start-up building an app that helps households track and cut their electricity use.',
  },
];

const SAMPLE_LISTINGS = [
  ['hr@pixelforge.example.com', 'Junior Web Developer (React)', 8, 'beginner', 25, ['Web Development'],
    'Help us build and fix pages on client websites using React and Tailwind CSS. You will get small, well defined tasks each week and a code review on every change. Good for a second or third year student who has built at least one website.'],
  ['hr@pixelforge.example.com', 'UI/UX Design Assistant', 6, 'intermediate', 30, ['UI/UX Design', 'Graphic Design'],
    'Turn rough sketches into clean screens in Figma, prepare small icon sets and check designs for spacing and colour issues. You should have done some design coursework or personal projects. Weekly online meeting on Sunday evening.'],
  ['jobs@datanest.example.com', 'Data Analysis Intern (Python)', 10, 'intermediate', 40, ['Python', 'Data Analysis'],
    'Clean messy sales spreadsheets, write short Python scripts with pandas and prepare a weekly summary chart for our clients. Some coursework in Python and statistics is needed. Fully remote with flexible hours around your classes.'],
  ['jobs@datanest.example.com', 'Data Entry Assistant', 5, 'beginner', 15, ['Data Entry'],
    'Copy product and price details from supplier PDFs into a shared Google Sheet and check them for mistakes. Clear instructions and a short video guide are given on the first day. No earlier experience needed.'],
  ['jobs@datanest.example.com', 'Machine Learning Project Helper', 12, 'advanced', 50, ['Machine Learning', 'Python'],
    'Train and compare simple classification models on client data, write up the results and help prepare a short report. You should have done earlier project or paid work with scikit-learn or similar tools.'],
  ['team@inkwell.example.com', 'Content Writer (Tech Blogs)', 6, 'beginner', 20, ['Content Writing', 'Research Assistance'],
    'Write two 800-word blog posts a week on technology topics from a brief we give you. We edit every post with you, so this is a good first writing job. Samples of any earlier writing help but are not required.'],
  ['team@inkwell.example.com', 'Social Media Assistant', 4, 'beginner', 35, ['Social Media Management', 'Digital Marketing'],
    'Schedule posts for two small online shops, reply to simple comments and suggest ideas for weekly posts. Training is given on the tools we use. About four hours a week, spread over the week as you like.'],
  ['team@inkwell.example.com', 'English to Urdu Translator', 5, 'intermediate', 28, ['Translation', 'Copywriting'],
    'Translate product descriptions and short marketing texts from English into clear Urdu and check the final layout. You should be confident writing in both languages and have done some translation before.'],
  ['contact@brightpath.example.com', 'Online Maths Tutor (O Levels)', 6, 'intermediate', 45, ['Tutoring'],
    'Teach O level maths to small groups over video call three evenings a week. Lesson plans and past papers are provided. You should have strong grades in maths and some experience explaining it to others.'],
  ['contact@brightpath.example.com', 'Tutoring Support Assistant', 3, 'beginner', 20, ['Virtual Assistance', 'Customer Support'],
    'Keep the weekly class timetable up to date, answer parent questions by email from our template replies and remind tutors about their sessions. Clear guides are provided and no experience is needed.'],
];

const SAMPLE_MENTORS = [
  ['Ahmed Raza', 'Computer Science, Batch 2022', 'Software Engineer (alumnus)', 'Remote internships, React, interview preparation'],
  ['Fatima Noor', 'Computer Engineering, Batch 2023', 'Data Analyst (alumna)', 'Data analysis, Python, CV review'],
  ['Hassan Iqbal', 'Management Sciences, Batch 2025', 'Final year student', 'Freelancing on Upwork and Fiverr, pricing your work'],
  ['Zainab Shah', 'Electrical Engineering, Batch 2021', 'Product Designer (alumna)', 'UI/UX portfolios, design jobs'],
];

export async function seedSampleData() {
  if (process.env.SEED_SAMPLE_DATA !== 'true') return;
  const pw = process.env.SEED_PASSWORD || '';
  if (pw.length < 8 || pw.length > 64) {
    console.warn('SEED_SAMPLE_DATA is true but SEED_PASSWORD is not 8 to 64 characters, so no sample data was added.');
    return;
  }
  if (await one('select id from users where email = $1', [SAMPLE_EMPLOYERS[0].email])) return; // already seeded
  const hash = await hashPassword(pw);
  const today = pktToday();
  await tx(async (query) => {
    const ids = {};
    for (const e of SAMPLE_EMPLOYERS) {
      const [u] = await query(
        "insert into users (role, full_name, email, password_hash, activated_at) values ('employer', $1, $2, $3, now()) returning id",
        [e.contact, e.email, hash],
      );
      ids[e.email] = u.id;
      await query(
        `insert into employers (user_id, org_name, contact_person, description, website, status, terms_accepted_at)
         values ($1, $2, $3, $4, $5, $6, now())`,
        [u.id, e.org, e.contact, e.description, e.website, e.status],
      );
      await query('insert into consent_records (user_id, version) values ($1, $2)', [u.id, PRIVACY_VERSION]);
    }
    const skills = await query('select id, name from skills');
    const skillId = (name) => skills.find((s) => s.name === name).id;
    let i = 0;
    for (const [email, title, hours, level, days, skillNames, description] of SAMPLE_LISTINGS) {
      i += 1;
      const [l] = await query(
        `insert into listings (employer_id, title, description, weekly_hours, experience_level, deadline, status,
                               submitted_at, approved_at)
         values ($1, $2, $3, $4, $5, $6, 'approved', now() - ($7::int * interval '1 hour'), now() - ($7::int * interval '1 hour'))
         returning id`,
        [ids[email], title, description, hours, level, addDays(today, days), i * 5],
      );
      for (const s of skillNames) await query('insert into listing_skills (listing_id, skill_id) values ($1, $2)', [l.id, skillId(s)]);
    }
    // One listing waiting in the administrator's queue.
    const [pending] = await query(
      `insert into listings (employer_id, title, description, weekly_hours, experience_level, deadline)
       values ($1, $2, $3, 8, 'beginner', $4) returning id`,
      [ids['hr@pixelforge.example.com'], 'Video Editing for Client Reels',
        'Edit short 30 to 60 second videos for client social media pages from raw clips we send you, adding captions and music from our licensed library.',
        addDays(today, 20)],
    );
    await query('insert into listing_skills (listing_id, skill_id) values ($1, $2)', [pending.id, skillId('Video Editing')]);

    for (const [name, dept, role, areas] of SAMPLE_MENTORS) {
      const email = `${name.toLowerCase().replace(/\s+/g, '.')}@mentors.example.com`;
      await query(
        'insert into mentors (name, dept_batch, role_title, areas, email, agreed_on) values ($1, $2, $3, $4, $5, $6)',
        [name, dept, role, areas, email, addDays(today, -7)],
      );
    }

    const [student] = await query(
      "insert into users (role, full_name, email, password_hash, activated_at) values ('student', $1, $2, $3, now()) returning id",
      ['Demo Student', 'demo.student@giki.edu.pk', hash],
    );
    await query('insert into consent_records (user_id, version) values ($1, $2)', [student.id, PRIVACY_VERSION]);
    const [post] = await query(
      'insert into posts (author_id, title, body) values ($1, $2, $3) returning id',
      [student.id, 'How many hours a week is realistic during midterms?',
        'I want to take a remote job next semester. For those who already work, how many hours a week did you manage during midterms without falling behind?'],
    );
    await query('insert into posts (author_id, parent_id, body) values ($1, $2, $3)', [
      student.id, post.id, 'Answering my own question after a month: 5 to 6 hours was fine, 10 was too much in exam week.',
    ]);
  });
  console.log('Sample data added (employers, listings, mentors, a demo student and a discussion post).');
}
