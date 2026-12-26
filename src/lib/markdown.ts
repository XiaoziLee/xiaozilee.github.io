import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({ html: false, xhtmlOut: true });

// Keep TeX out of Markdown's escape and emphasis rules. The local KaTeX
// renderer reads these delimiters from text nodes after the page loads.
md.core.ruler.after('block', 'display-math', ({ tokens, env }) => {
  if (!env.math) return;
  for (const [i, token] of tokens.entries()) {
    if (token.type !== 'inline' || tokens[i - 1]?.type !== 'paragraph_open') continue;
    const block = token.content.match(/^\$\$\s*([\s\S]*?)\s*\$\$$/);
    if (!block) continue;
    tokens[i - 1].hidden = tokens[i + 1].hidden = true;
    token.type = 'display_math';
    token.content = block[1];
  }
});
md.renderer.rules.display_math = (tokens, i) => '\\[' + md.utils.escapeHtml(tokens[i].content) + '\\]\n';
md.inline.ruler.before('escape', 'inline-math', (state, silent) => {
  if (!state.env.math || state.src[state.pos] !== '$') return false;
  const end = state.src.indexOf('$', state.pos + 1);
  if (end <= state.pos + 1 || end >= state.posMax) return false;
  if (!silent) state.push('text', '', 0).content = state.src.slice(state.pos, end + 1);
  state.pos = end + 1;
  return true;
});

// The original archive used smart punctuation. Only transform ordinary
// text tokens from those articles, leaving links, code and new posts alone.
md.renderer.rules.text = (tokens, index, _options, env) => {
  let text = tokens[index].content;
  if (env?.legacy) {
    text = text.replace(/(^|[\s(])"/g, '$1“').replaceAll('"', '”')
      .replaceAll("'", '’').replaceAll('...', '…');
  }
  return md.utils.escapeHtml(text);
};

export function markdown(source: string, math: boolean, legacy: boolean) {
  const env = { math, legacy };
  const tokens = md.parse(source, env);
  const ids = new Set<string>();
  tokens.forEach((token, index) => {
    if (token.type !== 'heading_open') return;
    const title = tokens[index + 1].content;
    const base = title.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-') || 'section';
    let id = base;
    for (let i = 1; ids.has(id); i++) id = base + '-' + i;
    ids.add(id);
    token.attrSet('id', id);
  });
  return md.renderer.render(tokens, md.options, env);
}

export function plainText(html: string) {
  return md.utils.unescapeAll(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}
