type MarkdownNode = {
  type: string;
  value?: string;
  children?: MarkdownNode[];
};

/** Preserve authored single line breaks in published Markdown without affecting code. */
export function remarkPreserveLineBreaks() {
  return (tree: MarkdownNode) => {
    const visit = (parent: MarkdownNode) => {
      if (!parent.children) return;

      const next: MarkdownNode[] = [];
      for (const child of parent.children) {
        if (child.type === "text" && child.value?.includes("\n")) {
          const lines = child.value.split("\n");
          lines.forEach((line, index) => {
            if (line) next.push({ type: "text", value: line });
            if (index < lines.length - 1) next.push({ type: "break" });
          });
        } else {
          visit(child);
          next.push(child);
        }
      }
      parent.children = next;
    };

    visit(tree);
  };
}

const roleWords = new Set([
  "голос", "парочка", "пара", "мужчина", "женщина", "девушка", "парень",
  "официант", "метрдотель", "хор", "толпа", "все",
]);

function isSpeakerLabel(value: string) {
  const label = value.trim();
  if (!label || label.length > 64 || /[,.!?;()«»“”]/u.test(label)) return false;

  const words = label.split(/\s+/u);
  if (words.length > 6 || !/^\p{Lu}/u.test(words[0])) return false;

  // Short proper names, including multi-part names.
  if (words.length <= 2 && words.every((word) => /^\p{Lu}[\p{L}-]*$/u.test(word))) {
    return true;
  }

  // Descriptive speakers such as “Женский голос за столиком сзади”.
  const finalWord = words.at(-1)?.toLocaleLowerCase("ru-RU") ?? "";
  if (roleWords.has(finalWord)) return true;
  return words.length <= 6 && words.some((word) => roleWords.has(word.toLocaleLowerCase("ru-RU")));
}

/** Convert screenplay speaker labels to readable, dash-led dialogue paragraphs. */
export function normalizeScreenplayDialogue(markdown: string) {
  const lines = markdown.replace(/\r\n?/gu, "\n").split("\n");
  const result: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const inline = /^([^:\n]{1,64}):[ \t]*(.*)$/u.exec(line);
    if (inline && isSpeakerLabel(inline[1])) {
      const spoken = inline[2].replace(/^[—–-][ \t]*/u, "").trimStart();
      if (spoken) {
        result.push(`— ${inline[1].trim()}: ${spoken}`);
        continue;
      }

      let nextIndex = index + 1;
      while (nextIndex < lines.length && !lines[nextIndex].trim()) nextIndex += 1;
      const following = lines[nextIndex];
      const reply = following?.match(/^[ \t]*[—–-][ \t]*(.*)$/u);
      if (reply) {
        result.push(`— ${inline[1].trim()}: ${reply[1]}`);
        index = nextIndex;
        continue;
      }
    }

    result.push(line);
  }

  return result.join("\n");
}
