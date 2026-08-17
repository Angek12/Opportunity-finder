import { evaluateMatch, evaluateEligibility } from '../src/utils/matchingEngine';
import { EducationLevel, OpportunityCategory, OpportunityMode } from '@prisma/client';

const baseProfile: any = {
  id: 'p1',
  userId: 'u1',
  country: 'Rwanda',
  nationality: 'Rwanda',
  dateOfBirth: new Date('2003-01-01'),
  educationLevel: EducationLevel.UNDERGRADUATE,
  institution: 'University of Rwanda',
  graduationYear: 2027,
  fieldOfStudy: 'Computer Science',
  skills: ['JavaScript', 'Leadership'],
  interests: [],
  preferredCountries: ['Rwanda'],
  preferredCategories: [OpportunityCategory.SCHOLARSHIP],
  fundingPreference: 'FULLY_FUNDED',
  studyWorkPreference: 'ANY',
  bio: null,
  avatarUrl: null,
  phone: null,
  profileCompleteness: 80,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const baseOpportunity: any = {
  id: 'o1',
  title: 'Sample Scholarship',
  slug: 'sample-scholarship-abc123',
  organizationId: null,
  description: 'A sample scholarship',
  summary: null,
  category: OpportunityCategory.SCHOLARSHIP,
  mode: OpportunityMode.ONLINE,
  location: null,
  eligibleCountries: ['Rwanda'],
  educationLevels: [EducationLevel.UNDERGRADUATE],
  fieldsOfStudy: ['Computer Science'],
  requiredSkills: ['JavaScript'],
  minAge: 18,
  maxAge: 30,
  isFunded: true,
  fundingDetails: null,
  applicationFee: 0,
  currency: 'USD',
  deadline: new Date('2027-01-01'),
  startDate: null,
  endDate: null,
  durationText: null,
  eligibilityRequirements: null,
  benefits: [],
  requiredDocuments: [],
  applicationUrl: 'https://example.com/apply',
  status: 'OPEN',
  publicationStatus: 'PUBLISHED',
  isFeatured: false,
  rejectionReason: null,
  viewsCount: 0,
  savesCount: 0,
  clicksCount: 0,
  applicationsCount: 0,
  createdById: null,
  updatedById: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('evaluateMatch', () => {
  it('gives a perfect-ish score when the profile fully matches the opportunity', () => {
    const result = evaluateMatch(baseProfile, baseOpportunity);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.reasons.every((r) => typeof r.explanation === 'string')).toBe(true);
  });

  it('lowers the score when the country is not eligible', () => {
    const opp = { ...baseOpportunity, eligibleCountries: ['Kenya'] };
    const result = evaluateMatch(baseProfile, opp);
    expect(result.score).toBeLessThan(90);
    const countryReason = result.reasons.find((r) => r.criterion === 'Country eligibility');
    expect(countryReason?.matched).toBe(false);
  });
});

describe('evaluateEligibility', () => {
  it('marks eligible when all hard criteria pass', () => {
    const result = evaluateEligibility(baseProfile, baseOpportunity);
    expect(result.eligible).toBe(true);
    expect(result.hardFails).toHaveLength(0);
  });

  it('marks ineligible when education level does not match', () => {
    const opp = { ...baseOpportunity, educationLevels: [EducationLevel.PHD] };
    const result = evaluateEligibility(baseProfile, opp);
    expect(result.eligible).toBe(false);
    expect(result.hardFails.some((r) => r.criterion === 'Education level')).toBe(true);
  });
});
