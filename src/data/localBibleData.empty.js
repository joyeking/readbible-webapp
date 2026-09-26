export async function loadLocalChapterResult() {
  return {
    verses: [],
    loading: false,
    error: 'Local Bible data is not bundled in this API-backed build.',
  };
}

export async function searchLocalBible() {
  return [];
}
