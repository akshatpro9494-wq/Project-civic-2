// Adapt only Codex's known compiled adapter. Abort the build if the source changes.
export function patchPortalAdapter(source) {
  function replace(oldText, newText) {
    if (!source.includes(oldText)) throw new Error('Portal adapter hotfix source mismatch: '+oldText.slice(0,90));
    source=source.replace(oldText,newText);
  }
  // Preserve IDs, field names, form ownership, exact action, method and section.
  // Browser translation legitimately changes the heading.
  const heading = source.match(/if \(!section \|\| section\.querySelector\("header h2"\)\?\.textContent\?\.trim\(\) !== "[^"\n]+"\) return;/);
  if (!heading) throw new Error('Portal heading guard not found');
  replace(heading[0], 'if (!section) return;');
  replace('if (doc.URL !== PORTAL_URL || !formSignature(doc)) {','if (doc.URL !== PORTAL_URL) {');
  replace('    const initialized = () => Boolean(widgetStructure(doc, "department") && widgetStructure(doc, "district"));\n','');
  replace('if (doc.URL !== PORTAL_URL || !formSignature(doc) || !initialized()) issues.add("FORM_INCOMPATIBLE");','if (doc.URL !== PORTAL_URL || !formSignature(doc)) issues.add("FORM_INCOMPATIBLE");');
  replace('const widgetDeadline = Math.min(deadline, Date.now() + 1800);\n      while (!interacted && !initialized() && Date.now() < widgetDeadline) await wait(150);','const formDeadline = Math.min(deadline, Date.now() + 6000);\n      while (!interacted && !formSignature(doc) && Date.now() < formDeadline) await wait(150);');
  // Do not mistake a placeholder for user data; preserve existing selections/text.
  replace('if (input.value.trim() && normalize(input.value) !== normalize(label)) {','const selected = select.selectedOptions[0];\n        const blankOption = !selected || !selected.value.trim() || selected.value === "0";\n        const placeholder = ["select", "चयन करे", "चयन करें", "--select--", "-- select --"].includes(normalize(input.value));\n        if ((!blankOption && selected !== option) || (input.value.trim() && normalize(input.value) !== normalize(label) && !(blankOption && placeholder))) {');
  return source;
}
