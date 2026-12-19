export type Sex = 'female' | 'male';
export type Smoker = 'no' | 'yes';
export type Region = 'northeast' | 'northwest' | 'southeast' | 'southwest';
export type BmiCategory = 'Underweight' | 'Normal' | 'Overweight';

export interface CustomerInput {
  age: number;
  sex: Sex;
  bmi: number;
  children: number;
  smoker: Smoker;
  region: Region;
}

export interface FeatureContribution {
  key: string;
  label: string;
  group: 'Numeric (Scaled)' | 'Numeric' | 'Categorical (One-Hot)' | 'Engineered BMI';
  rawValue: string;
  transformedValue: number;
  coefficient: number;
  contribution: number;
}

export interface PredictionResult {
  input: CustomerInput;
  predictedCharges: number;
  monthlyEquivalent: number;
  bmiCategory: BmiCategory;
  intercept: number;
  contributions: FeatureContribution[];
}

export interface InsuranceRecord extends CustomerInput {
  id: number;
  actualCharges: number;
  predictedCharges: number;
  residual: number;
  bmiCategory: BmiCategory;
}

export interface ModelMetrics {
  algorithm: string;
  r2: number;
  adjusted_r2: number;
  mae: number;
  rmse: number;
  train_rows: number;
  test_rows: number;
  features_after_preprocessing: number;
  random_state: number;
  test_size: number;
}

/**
 * Exact parameters extracted from insurance_model.joblib (fitted on the 895-row
 * training split after duplicate removal and leakage-safe ColumnTransformer).
 */
export const TRAINED_MODEL_PARAMS = {
  modelVersion: '1.0.0',
  algorithm: 'Linear Regression',
  scalerMean: {
    age: 39.05251396648045,
    bmi: 30.568061452513966,
  },
  scalerScale: {
    age: 14.058240067366341,
    bmi: 6.034350831457966,
  },
  intercept: 7264.718466013143,
  coefficients: {
    scaledAge: 3560.4491856099608,
    scaledBmi: 1925.5073760993287,
    children: 430.4671594866501,
    sexMale: -100.47343160024562,
    smokerYes: 22723.18825918551,
    regionNorthwest: -357.9241225992504,
    regionSoutheast: -956.0253427788851,
    regionSouthwest: -686.3991415555943,
    bmiNormal: 1110.909821396788,
    bmiOverweight: 1151.8191541857243,
  },
} as const;

export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25.0) return 'Normal';
  return 'Overweight';
}

function parseStrictNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }
  return Number.NaN;
}

export function validateCustomerInput(raw: unknown): {
  valid: boolean;
  error?: string;
  data?: CustomerInput;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const age = parseStrictNumber(obj.age);
  const bmi = parseStrictNumber(obj.bmi);
  const children = parseStrictNumber(obj.children);
  const sex = (typeof obj.sex === 'string' ? obj.sex.trim().toLowerCase() : '') as Sex;
  const smoker = (typeof obj.smoker === 'string' ? obj.smoker.trim().toLowerCase() : '') as Smoker;
  const region = (typeof obj.region === 'string' ? obj.region.trim().toLowerCase() : '') as Region;

  if (!Number.isFinite(age) || age < 0 || age > 120) {
    return { valid: false, error: 'Age must be a valid number between 0 and 120.' };
  }
  if (!Number.isFinite(bmi) || bmi <= 0 || bmi > 100) {
    return { valid: false, error: 'BMI must be greater than 0 and at most 100.' };
  }
  if (!Number.isInteger(children) || children < 0 || children > 20) {
    return { valid: false, error: 'Children must be a non-negative integer.' };
  }
  if (sex !== 'male' && sex !== 'female') {
    return { valid: false, error: 'Sex must be "male" or "female".' };
  }
  if (smoker !== 'yes' && smoker !== 'no') {
    return { valid: false, error: 'Smoker must be "yes" or "no".' };
  }
  if (
    region !== 'northeast' &&
    region !== 'northwest' &&
    region !== 'southeast' &&
    region !== 'southwest'
  ) {
    return {
      valid: false,
      error: 'Region must be one of northeast, northwest, southeast, southwest.',
    };
  }

  return {
    valid: true,
    data: { age, sex, bmi, children, smoker, region },
  };
}

export function predictInsuranceCharges(input: CustomerInput): PredictionResult {
  const { scalerMean, scalerScale, intercept, coefficients } = TRAINED_MODEL_PARAMS;

  const zAge = (input.age - scalerMean.age) / scalerScale.age;
  const zBmi = (input.bmi - scalerMean.bmi) / scalerScale.bmi;
  const isMale = input.sex === 'male' ? 1 : 0;
  const isSmoker = input.smoker === 'yes' ? 1 : 0;
  const isNorthwest = input.region === 'northwest' ? 1 : 0;
  const isSoutheast = input.region === 'southeast' ? 1 : 0;
  const isSouthwest = input.region === 'southwest' ? 1 : 0;
  const isBmiNormal = input.bmi >= 18.5 && input.bmi < 25.0 ? 1 : 0;
  const isBmiOverweight = input.bmi >= 25.0 ? 1 : 0;

  const contributions: FeatureContribution[] = [
    {
      key: 'scaled_numeric__age',
      label: 'Age (Standardized)',
      group: 'Numeric (Scaled)',
      rawValue: `${input.age} yrs`,
      transformedValue: zAge,
      coefficient: coefficients.scaledAge,
      contribution: zAge * coefficients.scaledAge,
    },
    {
      key: 'scaled_numeric__bmi',
      label: 'BMI (Standardized)',
      group: 'Numeric (Scaled)',
      rawValue: input.bmi.toFixed(1),
      transformedValue: zBmi,
      coefficient: coefficients.scaledBmi,
      contribution: zBmi * coefficients.scaledBmi,
    },
    {
      key: 'children__children',
      label: 'Dependents (Children)',
      group: 'Numeric',
      rawValue: String(input.children),
      transformedValue: input.children,
      coefficient: coefficients.children,
      contribution: input.children * coefficients.children,
    },
    {
      key: 'categorical__sex_male',
      label: 'Sex: Male (vs. Female)',
      group: 'Categorical (One-Hot)',
      rawValue: input.sex,
      transformedValue: isMale,
      coefficient: coefficients.sexMale,
      contribution: isMale * coefficients.sexMale,
    },
    {
      key: 'categorical__smoker_yes',
      label: 'Smoker: Yes (vs. No)',
      group: 'Categorical (One-Hot)',
      rawValue: input.smoker,
      transformedValue: isSmoker,
      coefficient: coefficients.smokerYes,
      contribution: isSmoker * coefficients.smokerYes,
    },
    {
      key: 'categorical__region_northwest',
      label: 'Region: Northwest (vs. Northeast)',
      group: 'Categorical (One-Hot)',
      rawValue: input.region,
      transformedValue: isNorthwest,
      coefficient: coefficients.regionNorthwest,
      contribution: isNorthwest * coefficients.regionNorthwest,
    },
    {
      key: 'categorical__region_southeast',
      label: 'Region: Southeast (vs. Northeast)',
      group: 'Categorical (One-Hot)',
      rawValue: input.region,
      transformedValue: isSoutheast,
      coefficient: coefficients.regionSoutheast,
      contribution: isSoutheast * coefficients.regionSoutheast,
    },
    {
      key: 'categorical__region_southwest',
      label: 'Region: Southwest (vs. Northeast)',
      group: 'Categorical (One-Hot)',
      rawValue: input.region,
      transformedValue: isSouthwest,
      coefficient: coefficients.regionSouthwest,
      contribution: isSouthwest * coefficients.regionSouthwest,
    },
    {
      key: 'bmi_categories__bmi_normal',
      label: 'BMI Normal (18.5 – 24.9)',
      group: 'Engineered BMI',
      rawValue: isBmiNormal === 1 ? 'Active' : 'Inactive',
      transformedValue: isBmiNormal,
      coefficient: coefficients.bmiNormal,
      contribution: isBmiNormal * coefficients.bmiNormal,
    },
    {
      key: 'bmi_categories__bmi_overweight',
      label: 'BMI Overweight (≥ 25.0)',
      group: 'Engineered BMI',
      rawValue: isBmiOverweight === 1 ? 'Active' : 'Inactive',
      transformedValue: isBmiOverweight,
      coefficient: coefficients.bmiOverweight,
      contribution: isBmiOverweight * coefficients.bmiOverweight,
    },
  ];

  const predictedCharges =
    intercept + contributions.reduce((sum, item) => sum + item.contribution, 0);

  return {
    input,
    predictedCharges,
    monthlyEquivalent: predictedCharges / 12,
    bmiCategory: getBmiCategory(input.bmi),
    intercept,
    contributions,
  };
}
