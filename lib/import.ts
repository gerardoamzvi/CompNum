import type { Question } from './quiz';

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isInteger = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

export function validateImport(input: unknown, topics: Record<string, string>) {
  if (!isRecord(input) || input.schemaVersion !== 2 || !Array.isArray(input.questions) ||
      input.questions.length === 0 || input.questions.length > 1000) throw new Error('Un fichier V2 de 1 à 1 000 questions est attendu.');
  const ids = new Set<number>();
  const legacyIds = new Set<string>();
  const errors: string[] = [];
  const questions: Question[] = [];
  for (const [index, item] of input.questions.entries()) {
    if (!isRecord(item) || !isInteger(item.id) || !isText(item.legacyId) ||
        !isInteger(item.version) || typeof item.active !== 'boolean' || item.subject !== 'competences_numeriques' ||
        !isText(item.topic) || !Object.hasOwn(topics, item.topic) || !isText(item.prompt) || !isText(item.takeaway) ||
        !Array.isArray(item.coursePages) || !item.coursePages.every(isInteger) ||
        !['single', 'multiple'].includes(String(item.answerType)) ||
        !['single', 'multiple_possible'].includes(String(item.selection)) ||
        !((item.scoringMode === 'exact_set' && item.correctionStatus === 'proposee') ||
          (item.scoringMode === 'review_only' && item.correctionStatus === 'interpretation_a_verifier')) ||
        (item.reviewNote !== undefined && !isText(item.reviewNote)) ||
        (item.referenceUrls !== undefined && (!Array.isArray(item.referenceUrls) || !item.referenceUrls.every(isText)))) {
      errors.push('Question ' + (index + 1) + ' · champs invalides.');
      continue;
    }
    const options = item.options;
    const correct = item.correctOptionIds;
    if (!Array.isArray(options) || options.length < 2 || !Array.isArray(correct) || !correct.length ||
        !options.every(option => isRecord(option) && isText(option.id) && isText(option.text) &&
          typeof option.correct === 'boolean' && isText(option.explanation)) ||
        new Set(options.map(option => option.id)).size !== options.length ||
        new Set(correct).size !== correct.length ||
        !correct.every(id => options.some(option => option.id === id && option.correct)) ||
        options.filter(option => option.correct).length !== correct.length ||
        (item.answerType === 'single' ? correct.length !== 1 : correct.length < 2) ||
        (item.selection === 'single' && correct.length !== 1)) {
      errors.push('Question ' + item.id + ' · options ou correction incohérentes.');
      continue;
    }
    if (ids.has(item.id) || legacyIds.has(item.legacyId)) {
      errors.push('Question ' + item.id + ' · ID ou legacyId en doublon.');
      continue;
    }
    ids.add(item.id);
    legacyIds.add(item.legacyId);
    questions.push(item as Question);
  }
  return { questions, errors };
}
