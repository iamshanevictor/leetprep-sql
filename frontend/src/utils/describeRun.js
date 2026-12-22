export function describeRun(result) {
  const count = result?.rows?.length || 0;

  return `${count} ${count === 1 ? "row" : "rows"} returned. Submit to check your answer.`;
}
