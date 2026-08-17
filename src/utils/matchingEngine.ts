import { Opportunity, StudentProfile } from '@prisma/client';

export interface MatchReason {
  criterion: string;
  matched: boolean;
  weight: number;
  explanation: string;
}

export interface MatchResult {
  score: number; // 0-100
  reasons: MatchReason[];
}

function calcAge(dob?: Date | null): number | null {
  if (!dob) return null;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

function overlapsCaseInsensitive(a: string[], b: string[]): string[] {
  const bLower = b.map((x) => x.toLowerCase());
  return a.filter((x) => bLower.includes(x.toLowerCase()));
}

/**
 * Weighted rubric used for BOTH the recommendation engine (ranking opportunities
 * for a student) and the eligibility checker (pass/fail explanation for one
 * specific opportunity). Weights sum to 100.
 */
const WEIGHTS = {
  country: 20,
  educationLevel: 20,
  fieldOfStudy: 20,
  skills: 15,
  age: 10,
  category: 10,
  funding: 5,
};

export function evaluateMatch(profile: StudentProfile, opportunity: Opportunity): MatchResult {
  const reasons: MatchReason[] = [];
  let score = 0;

  // --- Country / nationality eligibility ---
  const countryOpen = opportunity.eligibleCountries.length === 0;
  const countryMatch =
    countryOpen ||
    (!!profile.country && opportunity.eligibleCountries.some((c) => c.toLowerCase() === profile.country!.toLowerCase())) ||
    (!!profile.nationality &&
      opportunity.eligibleCountries.some((c) => c.toLowerCase() === profile.nationality!.toLowerCase()));
  if (countryOpen || countryMatch) {
    score += WEIGHTS.country;
    reasons.push({
      criterion: 'Country eligibility',
      matched: true,
      weight: WEIGHTS.country,
      explanation: countryOpen
        ? 'Open to applicants from all countries'
        : `Your country/nationality is on the eligible list`,
    });
  } else {
    reasons.push({
      criterion: 'Country eligibility',
      matched: false,
      weight: WEIGHTS.country,
      explanation: `This opportunity is limited to: ${opportunity.eligibleCountries.join(', ')}`,
    });
  }

  // --- Education level ---
  const eduOpen = opportunity.educationLevels.length === 0;
  const eduMatch = eduOpen || (!!profile.educationLevel && opportunity.educationLevels.includes(profile.educationLevel));
  if (eduOpen || eduMatch) {
    score += WEIGHTS.educationLevel;
    reasons.push({
      criterion: 'Education level',
      matched: true,
      weight: WEIGHTS.educationLevel,
      explanation: eduOpen
        ? 'Open to all education levels'
        : `Matches your education level (${profile.educationLevel})`,
    });
  } else {
    reasons.push({
      criterion: 'Education level',
      matched: false,
      weight: WEIGHTS.educationLevel,
      explanation: `Requires: ${opportunity.educationLevels.join(', ')}`,
    });
  }

  // --- Field of study ---
  const fieldOpen = opportunity.fieldsOfStudy.length === 0;
  const fieldMatch =
    fieldOpen || (!!profile.fieldOfStudy && overlapsCaseInsensitive([profile.fieldOfStudy], opportunity.fieldsOfStudy).length > 0);
  if (fieldOpen || fieldMatch) {
    score += WEIGHTS.fieldOfStudy;
    reasons.push({
      criterion: 'Field of study',
      matched: true,
      weight: WEIGHTS.fieldOfStudy,
      explanation: fieldOpen ? 'Open to all fields of study' : `Matches your field of study (${profile.fieldOfStudy})`,
    });
  } else {
    reasons.push({
      criterion: 'Field of study',
      matched: false,
      weight: WEIGHTS.fieldOfStudy,
      explanation: `Looking for: ${opportunity.fieldsOfStudy.join(', ')}`,
    });
  }

  // --- Skills overlap ---
  if (opportunity.requiredSkills.length === 0) {
    score += WEIGHTS.skills;
    reasons.push({
      criterion: 'Skills',
      matched: true,
      weight: WEIGHTS.skills,
      explanation: 'No specific skills required',
    });
  } else {
    const overlap = overlapsCaseInsensitive(profile.skills, opportunity.requiredSkills);
    const ratio = overlap.length / opportunity.requiredSkills.length;
    const earned = Math.round(WEIGHTS.skills * ratio);
    score += earned;
    reasons.push({
      criterion: 'Skills',
      matched: overlap.length > 0,
      weight: WEIGHTS.skills,
      explanation:
        overlap.length > 0
          ? `You have ${overlap.length}/${opportunity.requiredSkills.length} required skills: ${overlap.join(', ')}`
          : `Requires skills you haven't listed: ${opportunity.requiredSkills.join(', ')}`,
    });
  }

  // --- Age requirements ---
  const age = calcAge(profile.dateOfBirth);
  const ageOpen = !opportunity.minAge && !opportunity.maxAge;
  const ageMatch =
    ageOpen || age === null || ((opportunity.minAge ?? 0) <= age && age <= (opportunity.maxAge ?? 200));
  if (ageOpen || age === null) {
    score += WEIGHTS.age;
    reasons.push({
      criterion: 'Age requirement',
      matched: true,
      weight: WEIGHTS.age,
      explanation: ageOpen ? 'No age restriction' : 'Add your date of birth for a precise age check',
    });
  } else if (ageMatch) {
    score += WEIGHTS.age;
    reasons.push({
      criterion: 'Age requirement',
      matched: true,
      weight: WEIGHTS.age,
      explanation: `Your age (${age}) is within the required range`,
    });
  } else {
    reasons.push({
      criterion: 'Age requirement',
      matched: false,
      weight: WEIGHTS.age,
      explanation: `Requires age between ${opportunity.minAge ?? 0} and ${opportunity.maxAge ?? 'N/A'}`,
    });
  }

  // --- Category preference ---
  const categoryMatch = profile.preferredCategories.length === 0 || profile.preferredCategories.includes(opportunity.category);
  if (categoryMatch) {
    score += WEIGHTS.category;
    reasons.push({
      criterion: 'Category preference',
      matched: true,
      weight: WEIGHTS.category,
      explanation:
        profile.preferredCategories.length === 0
          ? 'You have not set a category preference'
          : `Matches your interest in ${opportunity.category.replace(/_/g, ' ').toLowerCase()}`,
    });
  } else {
    reasons.push({
      criterion: 'Category preference',
      matched: false,
      weight: WEIGHTS.category,
      explanation: `This is a ${opportunity.category.replace(/_/g, ' ').toLowerCase()} opportunity, outside your stated preferences`,
    });
  }

  // --- Funding preference ---
  const wantsFunded = profile.fundingPreference === 'FULLY_FUNDED';
  const fundingMatch = !wantsFunded || opportunity.isFunded;
  if (fundingMatch) {
    score += WEIGHTS.funding;
    reasons.push({
      criterion: 'Funding',
      matched: true,
      weight: WEIGHTS.funding,
      explanation: opportunity.isFunded ? 'This opportunity is funded' : 'Funding preference not strictly required',
    });
  } else {
    reasons.push({
      criterion: 'Funding',
      matched: false,
      weight: WEIGHTS.funding,
      explanation: 'You prefer fully-funded opportunities, but this one is not funded',
    });
  }

  return { score: Math.min(Math.round(score), 100), reasons };
}

export interface EligibilityResult {
  eligible: boolean;
  hardFails: MatchReason[];
  allCriteria: MatchReason[];
}

/**
 * Stricter than the recommendation score: an opportunity is only "eligible"
 * if the hard constraints (country, education level, field of study, age)
 * all pass. Skills/category/funding are advisory, not disqualifying.
 */
export function evaluateEligibility(profile: StudentProfile, opportunity: Opportunity): EligibilityResult {
  const { reasons } = evaluateMatch(profile, opportunity);
  const hardCriteria = ['Country eligibility', 'Education level', 'Field of study', 'Age requirement'];
  const hardFails = reasons.filter((r) => hardCriteria.includes(r.criterion) && !r.matched);

  return {
    eligible: hardFails.length === 0,
    hardFails,
    allCriteria: reasons,
  };
}
