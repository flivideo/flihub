/** Test callers: a person proves it with the run's token; anyone else only names itself. */
export const TOKEN = 'a-test-token-of-this-run';

export const asCaller = (principal: string): Record<string, string> => ({
  'x-fli-principal': principal,
  ...(principal.startsWith('human') ? { authorization: `Bearer ${TOKEN}` } : {}),
});
export const AS_DAVID = asCaller('human:ui');
