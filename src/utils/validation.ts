export interface ValidationResult {
  valid: boolean;
  fieldErrors: Record<string, string>;
}

export function validatePlanDraft(input: {
  title: string;
  date: string;
  time: string;
  budgetMin: number;
  budgetMax: number;
}): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  const trimmedTitle = input.title.trim();

  if (!trimmedTitle) {
    fieldErrors.title = 'Please enter a name for your shared plan.';
  } else if (trimmedTitle.length < 3) {
    fieldErrors.title = 'Plan name must be at least 3 characters.';
  } else if (trimmedTitle.length > 60) {
    fieldErrors.title = 'Plan name must be 60 characters or fewer.';
  }

  if (!input.date) {
    fieldErrors.date = 'Select a date for the plan.';
  }

  if (!input.time) {
    fieldErrors.time = 'Select a time slot.';
  }

  if (input.budgetMin < 0 || input.budgetMax < input.budgetMin) {
    fieldErrors.budget = 'Maximum budget must be at least the minimum budget.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function validateChatMessage(text: string): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  const trimmed = text.trim();

  if (!trimmed) {
    fieldErrors.text = 'Type a message before sending.';
  } else if (trimmed.length > 500) {
    fieldErrors.text = 'Messages must be 500 characters or fewer.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}
