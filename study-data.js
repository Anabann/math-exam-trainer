const sourceExercises = {};
const courseRecall = {};

function exerciseSheet(text) {
  return text.trim().split(/\n\s*\n/).map(entry => {
    const [header, ...steps] = entry.split("\n").map(line => line.trim());
    const [page, label, prompt, answer] = header.split("¦").map(part => part.trim());
    return { page: Number(page), label, prompt, answer, steps };
  });
}

function recallSheet(text) {
  return text.trim().split(/\n\s*\n/).map((entry, index) => {
    const [header, ...steps] = entry.split("\n").map(line => line.trim());
    const [prompt, answer] = header.split("¦").map(part => part.trim());
    return { label: String(index + 1), prompt, answer, steps };
  });
}
