/**
 * Renders dialogue text with crisp 3D pixel keycap badges for control keywords.
 * Matches multi-character tokens like `SPACE/A` and `arrow keys` before single words.
 *
 * @param {string} text - The dialogue text to process
 * @param {object} kcStyle - CSS style object for the keycap badges
 * @param {object} [altStyle] - Optional distinct accent style for secondary hints like `buttons below`
 * @returns {Array} Array of strings and React elements
 */
const CONTROL_TOKEN_RE = /(SPACE\/A|arrow keys|buttons below|SPACE|WASD|ESC|ENTER)/gi;

export function renderControlText(text, kcStyle, altStyle) {
  if (!text) return text;
  const parts = text.split(CONTROL_TOKEN_RE);
  return parts.map((part, i) => {
    if (!part) return null;
    if (/^(SPACE\/A|arrow keys|SPACE|WASD|ESC|ENTER)$/i.test(part)) {
      return (
        <span key={i} style={kcStyle}>
          {part.toUpperCase()}
        </span>
      );
    }
    if (/^buttons below$/i.test(part)) {
      return (
        <span key={i} style={altStyle || kcStyle}>
          BUTTONS BELOW
        </span>
      );
    }
    return part;
  });
}

/** CSS keyframes for dialogue box animations */
export const DIALOG_KEYFRAMES = `
  @keyframes dialogSlideIn {
    from { transform: translateY(8px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
  @keyframes keycapGlow {
    0%, 100% { filter: brightness(1); }
    50% { filter: brightness(1.32); }
  }
`;
