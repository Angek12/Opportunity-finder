import { PrismaClient, Role, OpportunityCategory, OpportunityMode, PublicationStatus, EducationLevel, OpportunityStatus, ApplicationStatus } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function hash(pw: string) {
  return argon2.hash(pw, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log('🌱 Seeding database...');

  // ---------------------------------------------------------------------
  // 1. Super Admin (you)
  // ---------------------------------------------------------------------
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'angeekevinee@gmail.com';
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || 'ChangeMe!12345';

  const superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { role: Role.SUPER_ADMIN, isActive: true, isEmailVerified: true },
    create: {
      email: superAdminEmail,
      passwordHash: await hash(superAdminPassword),
      firstName: process.env.SUPER_ADMIN_FIRST_NAME || 'Ange',
      lastName: process.env.SUPER_ADMIN_LAST_NAME || 'Admin',
      role: Role.SUPER_ADMIN,
      isActive: true,
      isEmailVerified: true,
      profile: { create: { country: 'Rwanda' } },
      notificationPref: { create: {} },
    },
  });
  console.log(`✅ Super admin ready: ${superAdmin.email} (password: ${superAdminPassword} — change this after first login)`);

  // ---------------------------------------------------------------------
  // 2. An editor and a sample student
  // ---------------------------------------------------------------------
  const editor = await prisma.user.upsert({
    where: { email: 'editor@opportunityfinder.dev' },
    update: {},
    create: {
      email: 'editor@opportunityfinder.dev',
      passwordHash: await hash('Editor!12345'),
      firstName: 'Editorial',
      lastName: 'Team',
      role: Role.EDITOR,
      isActive: true,
      isEmailVerified: true,
      profile: { create: {} },
      notificationPref: { create: {} },
    },
  });

  const student = await prisma.user.upsert({
    where: { email: 'student@opportunityfinder.dev' },
    update: {},
    create: {
      email: 'student@opportunityfinder.dev',
      passwordHash: await hash('Student!12345'),
      firstName: 'Demo',
      lastName: 'Student',
      role: Role.STUDENT,
      isActive: true,
      isEmailVerified: true,
      profile: {
        create: {
          country: 'Rwanda',
          nationality: 'Rwanda',
          educationLevel: EducationLevel.UNDERGRADUATE,
          institution: 'University of Rwanda',
          graduationYear: 2027,
          fieldOfStudy: 'Computer Science',
          skills: ['JavaScript', 'Python', 'Public Speaking', 'Leadership'],
          interests: ['AI', 'Women in Tech', 'Entrepreneurship'],
          preferredCountries: ['Rwanda', 'Kenya', 'United States'],
          preferredCategories: [OpportunityCategory.SCHOLARSHIP, OpportunityCategory.FELLOWSHIP, OpportunityCategory.BOOTCAMP],
          fundingPreference: 'FULLY_FUNDED',
          studyWorkPreference: 'ANY',
          bio: 'Aspiring software engineer passionate about AI for social impact.',
          profileCompleteness: 80,
        },
      },
      notificationPref: { create: {} },
    },
  });

  // ---------------------------------------------------------------------
  // 3. Organizations
  // ---------------------------------------------------------------------
  const orgNames = [
    { name: 'Mastercard Foundation', country: 'Canada', verified: true },
    { name: 'Google Africa', country: 'Kenya', verified: true },
    { name: 'DAAD', country: 'Germany', verified: true },
    { name: 'African Leadership Academy', country: 'South Africa', verified: true },
    { name: 'Andela', country: 'Nigeria', verified: true },
  ];
  const organizations = [];
  for (const o of orgNames) {
    organizations.push(await prisma.organization.upsert({ where: { name: o.name }, update: {}, create: o }));
  }

  // ---------------------------------------------------------------------
  // 4. Tags
  // ---------------------------------------------------------------------
  const tagNames = ['women-in-tech', 'fully-funded', 'remote', 'leadership', 'undergraduate', 'AI', 'climate', 'entrepreneurship'];
  const tags = [];
  for (const name of tagNames) {
    tags.push(await prisma.tag.upsert({ where: { name }, update: {}, create: { name } }));
  }

  // ---------------------------------------------------------------------
  // 5. Opportunities
  // ---------------------------------------------------------------------
  const opportunitiesData = [
    {
      title: 'Mastercard Foundation Scholars Program',
      organizationId: organizations[0].id,
      description:
        'A comprehensive scholarship providing full funding for undergraduate and graduate studies to young African leaders, including tuition, accommodation, and leadership development.',
      summary: 'Full scholarship for African undergraduate & graduate students.',
      category: OpportunityCategory.SCHOLARSHIP,
      mode: OpportunityMode.IN_PERSON,
      location: 'Multiple African universities',
      eligibleCountries: ['Rwanda', 'Kenya', 'Uganda', 'Nigeria', 'Ghana'],
      educationLevels: [EducationLevel.UNDERGRADUATE, EducationLevel.MASTERS],
      fieldsOfStudy: ['Computer Science', 'Engineering', 'Public Health', 'Business'],
      requiredSkills: ['Leadership', 'Community Service'],
      isFunded: true,
      fundingDetails: 'Full tuition, accommodation, stipend, and mentorship.',
      applicationFee: 0,
      deadline: daysFromNow(2),
      durationText: '4 years',
      eligibilityRequirements: 'Must be a young African with demonstrated leadership potential and financial need.',
      benefits: ['Full tuition coverage', 'Living stipend', 'Mentorship', 'Internship placement'],
      requiredDocuments: ['Academic transcripts', 'Personal statement', 'Two recommendation letters'],
      applicationUrl: 'https://mastercardfdn.org/scholars/apply',
      tagNames: ['fully-funded', 'leadership', 'undergraduate'],
      publicationStatus: PublicationStatus.PUBLISHED,
      isFeatured: true,
    },
    {
      title: 'Google Africa Developer Scholarship',
      organizationId: organizations[1].id,
      description:
        'A scholarship program offering free access to Android and web development courses, mentorship, and community support for aspiring developers across Africa.',
      summary: 'Free developer training and mentorship for African tech talent.',
      category: OpportunityCategory.BOOTCAMP,
      mode: OpportunityMode.ONLINE,
      eligibleCountries: [],
      educationLevels: [],
      fieldsOfStudy: ['Computer Science', 'Software Engineering', 'Information Technology'],
      requiredSkills: ['JavaScript', 'Problem Solving'],
      isFunded: true,
      fundingDetails: 'Free course access plus a completion stipend.',
      applicationFee: 0,
      deadline: daysFromNow(10),
      durationText: '6 months',
      eligibilityRequirements: 'Open to all aspiring developers aged 18+ across Africa.',
      benefits: ['Free training', 'Certificate', 'Community mentorship'],
      requiredDocuments: ['Resume', 'Short motivation essay'],
      applicationUrl: 'https://developers.google.com/africa/scholarship/apply',
      tagNames: ['remote', 'AI'],
      publicationStatus: PublicationStatus.PUBLISHED,
      isFeatured: true,
    },
    {
      title: 'DAAD Graduate Scholarship — Development Studies',
      organizationId: organizations[2].id,
      description:
        'A fully funded master\'s scholarship in Germany for students from developing countries pursuing degrees related to sustainable development.',
      summary: 'Fully funded German master\'s scholarship in development studies.',
      category: OpportunityCategory.SCHOLARSHIP,
      mode: OpportunityMode.IN_PERSON,
      location: 'Germany',
      eligibleCountries: ['Rwanda', 'Kenya', 'Tanzania', 'Ethiopia'],
      educationLevels: [EducationLevel.MASTERS],
      fieldsOfStudy: ['Development Studies', 'Public Policy', 'Economics'],
      requiredSkills: [],
      isFunded: true,
      fundingDetails: 'Tuition, monthly stipend, travel allowance, health insurance.',
      applicationFee: 0,
      deadline: daysFromNow(45),
      durationText: '2 years',
      eligibilityRequirements: 'Bachelor\'s degree with at least 2 years of professional experience.',
      benefits: ['Full tuition', 'Monthly stipend', 'Travel allowance'],
      requiredDocuments: ['Bachelor degree certificate', 'CV', 'Letter of motivation', 'Two references'],
      applicationUrl: 'https://www.daad.de/en/scholarship/apply',
      tagNames: ['fully-funded'],
      publicationStatus: PublicationStatus.PUBLISHED,
    },
    {
      title: 'African Leadership Academy Global Scholars Program',
      organizationId: organizations[3].id,
      description:
        'An online leadership and entrepreneurship program for African high school students, culminating in a certificate and access to a pan-African alumni network.',
      summary: 'Online leadership program for African high schoolers.',
      category: OpportunityCategory.LEADERSHIP_PROGRAM,
      mode: OpportunityMode.ONLINE,
      eligibleCountries: [],
      educationLevels: [EducationLevel.HIGH_SCHOOL],
      fieldsOfStudy: [],
      requiredSkills: ['Leadership', 'Communication'],
      isFunded: false,
      applicationFee: 0,
      deadline: daysFromNow(1),
      durationText: '10 weeks',
      eligibilityRequirements: 'African high school students aged 15-19.',
      benefits: ['Certificate', 'Alumni network access', 'Mentorship'],
      requiredDocuments: ['School ID', 'Essay'],
      applicationUrl: 'https://africanleadershipacademy.org/global-scholars/apply',
      tagNames: ['leadership', 'women-in-tech'],
      publicationStatus: PublicationStatus.PUBLISHED,
    },
    {
      title: 'Andela Technical Leadership Fellowship',
      organizationId: organizations[4].id,
      description:
        'A fellowship for experienced software engineers to develop technical leadership skills while working on real client projects across Africa.',
      summary: 'Technical leadership fellowship for African software engineers.',
      category: OpportunityCategory.FELLOWSHIP,
      mode: OpportunityMode.HYBRID,
      location: 'Nigeria / Remote',
      eligibleCountries: ['Nigeria', 'Kenya', 'Rwanda', 'Uganda', 'Egypt'],
      educationLevels: [EducationLevel.UNDERGRADUATE, EducationLevel.GRADUATE],
      fieldsOfStudy: ['Computer Science', 'Software Engineering'],
      requiredSkills: ['JavaScript', 'Python', 'Leadership'],
      isFunded: true,
      fundingDetails: 'Competitive stipend during the fellowship.',
      applicationFee: 0,
      deadline: daysFromNow(20),
      durationText: '12 months',
      eligibilityRequirements: 'At least 3 years of professional software engineering experience.',
      benefits: ['Stipend', 'Mentorship', 'Job placement support'],
      requiredDocuments: ['CV', 'Portfolio', 'Coding assessment'],
      applicationUrl: 'https://andela.com/fellowship/apply',
      tagNames: ['fully-funded', 'AI'],
      publicationStatus: PublicationStatus.PENDING_REVIEW,
    },
    {
      title: 'Women in Climate Tech Innovation Grant',
      organizationId: organizations[1].id,
      description:
        'A seed grant and accelerator program supporting early-stage climate technology ventures led by women across East Africa.',
      summary: 'Seed grant for women-led climate tech startups in East Africa.',
      category: OpportunityCategory.GRANT,
      mode: OpportunityMode.HYBRID,
      location: 'Nairobi, Kenya',
      eligibleCountries: ['Kenya', 'Rwanda', 'Uganda', 'Tanzania'],
      educationLevels: [],
      fieldsOfStudy: ['Environmental Science', 'Engineering', 'Business'],
      requiredSkills: ['Entrepreneurship'],
      isFunded: true,
      fundingDetails: 'Grants up to $15,000 plus accelerator support.',
      applicationFee: 0,
      deadline: daysFromNow(30),
      durationText: '6-month accelerator',
      eligibilityRequirements: 'Women-led, early-stage climate tech ventures.',
      benefits: ['Seed funding', 'Accelerator support', 'Investor network access'],
      requiredDocuments: ['Business plan', 'Pitch deck', 'Founder bios'],
      applicationUrl: 'https://climatetechgrant.africa/apply',
      tagNames: ['women-in-tech', 'climate', 'entrepreneurship'],
      publicationStatus: PublicationStatus.PUBLISHED,
      isFeatured: true,
    },
    {
      title: 'Global Undergraduate Exchange Program (UGRAD)',
      organizationId: null,
      description:
        'A U.S. State Department-funded exchange program giving undergraduate students one academic year of non-degree study at a U.S. college or university.',
      summary: 'Fully funded one-year U.S. undergraduate exchange program.',
      category: OpportunityCategory.EXCHANGE_PROGRAM,
      mode: OpportunityMode.IN_PERSON,
      location: 'United States',
      eligibleCountries: ['Rwanda', 'Kenya', 'Uganda', 'Nigeria', 'Ghana', 'Tanzania'],
      educationLevels: [EducationLevel.UNDERGRADUATE],
      fieldsOfStudy: [],
      requiredSkills: [],
      isFunded: true,
      fundingDetails: 'Full funding including travel, tuition, housing, and living stipend.',
      applicationFee: 0,
      deadline: daysFromNow(-5), // already expired, seeded to demonstrate CLOSED handling
      durationText: '1 academic year',
      eligibilityRequirements: 'Currently enrolled undergraduate student with strong academic record.',
      benefits: ['Full funding', 'Cultural exchange', 'Leadership training'],
      requiredDocuments: ['Transcript', 'Essay', 'Two recommendation letters'],
      applicationUrl: 'https://www.ugrad-program.org/apply',
      tagNames: ['fully-funded', 'undergraduate'],
      publicationStatus: PublicationStatus.PUBLISHED,
    },
  ];

  const createdOpportunities = [];
  for (const data of opportunitiesData) {
    const { tagNames: oppTagNames, ...rest } = data;
    const slug =
      rest.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Math.random().toString(36).slice(2, 8);

    const status =
      rest.deadline.getTime() < Date.now()
        ? OpportunityStatus.CLOSED
        : rest.deadline.getTime() - Date.now() < 3 * 24 * 60 * 60 * 1000
        ? OpportunityStatus.URGENT
        : rest.deadline.getTime() - Date.now() < 14 * 24 * 60 * 60 * 1000
        ? OpportunityStatus.CLOSING_SOON
        : OpportunityStatus.OPEN;

    const opportunity = await prisma.opportunity.create({
      data: {
        ...rest,
        slug,
        status,
        createdById: editor.id,
        updatedById: editor.id,
        tags: {
          create: oppTagNames.map((name) => ({ tagId: tags.find((t) => t.name === name)!.id })),
        },
      },
    });
    createdOpportunities.push(opportunity);

    // Add a couple of document checklist items per opportunity
    await prisma.opportunityDocumentItem.createMany({
      data: rest.requiredDocuments.map((docName) => ({
        opportunityId: opportunity.id,
        name: docName,
        isRequired: true,
      })),
    });
  }

  // ---------------------------------------------------------------------
  // 6. Sample saved opportunity + application for the demo student
  // ---------------------------------------------------------------------
  const scholarshipOpp = createdOpportunities[0];
  const bootcampOpp = createdOpportunities[1];

  await prisma.savedOpportunity.upsert({
    where: { userId_opportunityId: { userId: student.id, opportunityId: scholarshipOpp.id } },
    update: {},
    create: { userId: student.id, opportunityId: scholarshipOpp.id, notes: 'Deadline is very close — prioritize this!' },
  });

  const application = await prisma.application.upsert({
    where: { userId_opportunityId: { userId: student.id, opportunityId: bootcampOpp.id } },
    update: {},
    create: {
      userId: student.id,
      opportunityId: bootcampOpp.id,
      status: ApplicationStatus.PREPARING,
      notes: 'Drafting my motivation essay.',
    },
  });
  await prisma.applicationStatusHistory.create({
    data: { applicationId: application.id, toStatus: ApplicationStatus.PREPARING },
  });

  console.log('✅ Seed complete.');
  console.log('---------------------------------------------------');
  console.log(`Super Admin login → email: ${superAdmin.email} | password: ${superAdminPassword}`);
  console.log(`Editor login      → email: editor@opportunityfinder.dev | password: Editor!12345`);
  console.log(`Student login     → email: student@opportunityfinder.dev | password: Student!12345`);
  console.log('---------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
