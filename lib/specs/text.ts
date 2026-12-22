import type { Spec } from '@/lib/runner/types';
import * as T from '@/lib/ops/text';
import { f, textSpec } from './helpers';

const SAMPLE = 'The quick brown fox jumps over the lazy dog.';

export const TEXT_SPECS: Record<string, Spec> = {
  'uppercase': textSpec(SAMPLE, (c) => ({ text: T.changeCase(c.text, 'upper') })),
  'lowercase': textSpec(SAMPLE, (c) => ({ text: T.changeCase(c.text, 'lower') })),
  'title-case': textSpec(SAMPLE, (c) => ({ text: T.changeCase(c.text, 'title') })),
  'sentence-case': textSpec(SAMPLE, (c) => ({ text: T.changeCase(c.text, 'sentence') })),
  'camel-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'camel') })),
  'pascal-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'pascal') })),
  'snake-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'snake') })),
  'kebab-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'kebab') })),
  'constant-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'constant') })),
  'dot-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'dot') })),
  'path-case': textSpec('hello world example', (c) => ({ text: T.changeCase(c.text, 'path') })),
  'case-converter': textSpec(SAMPLE, (c) => ({ text: ['UPPER: ' + c.text.toUpperCase(), 'lower: ' + c.text.toLowerCase(), 'Title: ' + T.changeCase(c.text, 'title'), 'Sentence: ' + T.changeCase(c.text, 'sentence'), 'camel: ' + T.changeCase(c.text, 'camel'), 'snake: ' + T.changeCase(c.text, 'snake'), 'kebab: ' + T.changeCase(c.text, 'kebab')].join('\n') })),
  'character-counter': textSpec('', (c) => { const s = T.stats(c.text); return { text: Object.entries(s).map(([k, v]) => k + ': ' + v).join('\n') }; }),
  'latex-editor': textSpec(String.raw`\section*{Hello, LaTeX}
\begin{align}
E &= mc^2 \\
\int_{-\infty}^{\infty} e^{-x^2}\,dx &= \sqrt{\pi}
\end{align}`, async (c) => {
    const katex = await import('katex');
    const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tokens = c.text.split(/(\\section\*?\{[^}]*\}|\\subsection\*?\{[^}]*\})/g);
    let html = '';
    for (const token of tokens) {
      const sec = token.match(/^\\(sub)?section\*?\{([^}]*)\}$/);
      if (sec) { html += sec[1] ? '<h3>' + esc(sec[2]) + '</h3>' : '<h2>' + esc(sec[2]) + '</h2>'; continue; }
      if (!token.trim()) continue;
      html += katex.renderToString(token, { displayMode: true, throwOnError: false, strict: false, trust: false });
    }
    return { html, text: c.text };
  }),
  'word-counter': textSpec('', (c) => { const s = T.stats(c.text); return { text: 'words: ' + s.words + '\ncharacters: ' + s.chars + '\ncjk characters: ' + s.cjk }; }),
  'line-counter': textSpec('one\ntwo\nthree', (c) => { const s = T.stats(c.text); return { text: 'lines: ' + s.lines + '\nnon-empty: ' + c.text.split('\n').filter((l) => l.trim()).length }; }),
  'paragraph-counter': textSpec('First paragraph.\n\nSecond paragraph.', (c) => { const s = T.stats(c.text); return { text: 'paragraphs: ' + s.paragraphs + '\nsentences: ' + s.sentences }; }),
  'sentence-counter': textSpec('One. Two! Three?', (c) => { const s = T.stats(c.text); return { text: 'sentences: ' + s.sentences + '\nwords: ' + s.words }; }),
  'reading-time': textSpec(SAMPLE, (c) => { const s = T.stats(c.text); return { text: s.words + ' words = about ' + s.readingMinutes + ' min read' }; }),
  'text-analyzer': textSpec('', (c) => { const s = T.stats(c.text); return { text: Object.entries(s).map(([k, v]) => k + ': ' + v).join('\n') }; }),
  'text-cleaner': textSpec('  Hello   world  \n\n\nNext   line  ', (c) => ({ text: T.trimWhitespace(T.removeEmptyLines(c.text)) })),
  'trim-whitespace': textSpec('   padded   ', (c) => ({ text: T.trimWhitespace(c.text) })),
  'remove-extra-spaces': textSpec('too   many    spaces', (c) => ({ text: c.text.replace(/ {2,}/g, ' ') })),
  'remove-empty-lines': textSpec('a\n\n\nb', (c) => ({ text: T.removeEmptyLines(c.text) })),
  'remove-duplicate-lines': textSpec('a\nb\na\nc\nb', (c) => ({ text: T.dedupeLines(c.text) })),
  'duplicate-word-finder': textSpec('the cat and the dog', (c) => { const words = c.text.toLowerCase().match(/\b[\p{L}']+\b/gu) ?? []; const counts: Record<string, number> = {}; for (const w of words) counts[w] = (counts[w] ?? 0) + 1; return { text: Object.entries(counts).filter(([, n]) => n > 1).map(([w, n]) => w + ' x' + n).join('\n') || 'No repeated words' }; }),
  'repeated-phrase-finder': textSpec('one two one two three', (c) => { const words = c.text.split(/\s+/); const phrases: Record<string, number> = {}; for (let n = 2; n <= 3; n++) for (let i = 0; i + n <= words.length; i++) { const p = words.slice(i, i + n).join(' '); phrases[p] = (phrases[p] ?? 0) + 1; } return { text: Object.entries(phrases).filter(([, n]) => n > 1).map(([p, n]) => n + 'x ' + p).join('\n') || 'None' }; }),
  'sort-lines': textSpec('cherry\napple\nbanana', (c) => ({ text: T.sortLines(c.text, String(c.opts.dir ?? 'asc')) }), [f.select('dir', 'Order', [['asc', 'A to Z'], ['desc', 'Z to A']])]),
  'reverse-lines': textSpec('first\nsecond\nthird', (c) => ({ text: T.reverseLines(c.text) })),
  'shuffle-lines': textSpec('1\n2\n3\n4\n5', (c) => ({ text: T.shuffleLines(c.text) })),
  'slug-generator': textSpec('Hello World - 10 Tips!', (c) => ({ text: T.slugify(c.text) })),
  'extract-emails': textSpec('mail me at a@b.com or c@d.org', (c) => ({ text: T.extract(c.text, 'emails') })),
  'extract-urls': textSpec('see https://a.com/x and http://b.io', (c) => ({ text: T.extract(c.text, String(c.opts.kind ?? 'urls'), c.opts.unique !== false) }), [f.select('kind', 'Extract', [['urls', 'URLs'], ['emails', 'Emails'], ['hashtags', 'Hashtags'], ['mentions', 'Mentions'], ['numbers', 'Numbers'], ['phones', 'Phone numbers']]), f.check('unique', 'Unique only', true)]),
  'extract-hashtags': textSpec('#web #design hello #code', (c) => ({ text: T.extract(c.text, 'hashtags') })),
  'extract-mentions': textSpec('hi @alice and @bob.dev', (c) => ({ text: T.extract(c.text, 'mentions') })),
  'extract-numbers': textSpec('items 3 at 12.5 and -2', (c) => ({ text: T.extract(c.text, 'numbers') })),
  'extract-phone-numbers': textSpec('call +1 (555) 123-4567', (c) => ({ text: T.extract(c.text, 'phones') })),
  'find-replace': textSpec('foo bar foo', (c) => ({ text: c.text.split(String(c.opts.find ?? '')).join(String(c.opts.replace ?? '')) }), [f.text('find', 'Find', 'foo'), f.text('replace', 'Replace with', 'baz')]),
  'strip-html-tags': textSpec('<p>Hello <b>world</b></p>', (c) => ({ text: T.stripHtml(c.text) })),
  'html-to-markdown': textSpec('<h1>Title</h1><p>Hello <strong>world</strong></p>', (c) => { const mod = c.text.replace(/<h(\d)>([\s\S]*?)<\/h\1>/g, (_, n, t) => '#'.repeat(Number(n)) + ' ' + t).replace(/<strong>([\s\S]*?)<\/strong>/g, '**$1**').replace(/<em>([\s\S]*?)<\/em>/g, '*$1*').replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)').replace(/<li>([\s\S]*?)<\/li>/g, '- $1').replace(/<\/(p|div)>/g, '\n').replace(/<[^>]+>/g, ''); return { text: mod.replace(/\n{3,}/g, '\n\n').trim() }; }),
  'whitespace-visualizer': textSpec('a\tb  c', (c) => ({ text: c.text.replace(/ /g, '·').replace(/\t/g, '→\t') })),
  'line-numbers': textSpec('alpha\nbeta\ngamma', (c) => ({ text: c.text.split('\n').map((l, i) => String(i + 1).padStart(3) + '  ' + l).join('\n') })),
  'reverse-text': textSpec('hello', (c) => ({ text: [...c.text].reverse().join('') })),
  'smart-quotes': textSpec('"Hello" and \'world\'', (c) => ({ text: c.text.replace(/"([^"]*)"/g, '“$1”').replace(/'([^']*)'/g, '‘$1’') })),
  'bold-text-generator': textSpec('Bold text', (c) => ({ text: T.fancy(c.text, 'bold') })),
  'italic-text-generator': textSpec('Italic text', (c) => ({ text: T.fancy(c.text, 'italic') })),
  'strikethrough-text': textSpec('Strike me', (c) => ({ text: T.fancy(c.text, 'strikethrough') })),
  'cursive-text-generator': textSpec('Cursive', (c) => ({ text: T.fancy(c.text, 'cursive') })),
  'bubble-text': textSpec('Bubble', (c) => ({ text: T.fancy(c.text, 'bubble') })),
  'small-caps-text': textSpec('small caps', (c) => ({ text: T.fancy(c.text, 'small-caps') })),
  'upside-down-text': textSpec('hello', (c) => ({ text: T.fancy(c.text, 'upside-down') })),
  'fancy-text-generator': textSpec('fancy', (c) => ({ text: ['bold: ' + T.fancy(c.text, 'bold'), 'italic: ' + T.fancy(c.text, 'italic'), 'cursive: ' + T.fancy(c.text, 'cursive'), 'bubble: ' + T.fancy(c.text, 'bubble'), 'wide: ' + T.fancy(c.text, 'wide'), 'small caps: ' + T.fancy(c.text, 'small-caps')].join('\n') })),
  'fancy-to-plain-text': textSpec('𝐅𝐚𝐧𝐜𝐲', (c) => ({ text: c.text.normalize('NFKC') })),
  'lorem-ipsum': textSpec('', (c) => { const n = Number(c.opts.count ?? 3); return { text: Array.from({ length: Math.max(1, Math.min(200, n)) }, () => T.LOREM).join('\n\n') }; }, [f.num('count', 'Paragraphs', 3, 1, 200)]),
  'text-diff': textSpec('line one\nline two\nline three', (c) => { const rows = T.diffLines(c.text, String(c.opts.other ?? c.text)); return { text: rows.map((r) => (r.type === 'same' ? '  ' : r.type === 'add' ? '+ ' : '- ') + r.text).join('\n') }; }, [f.area('other', 'Second text', 'line one\nline 2\nline three')]),
  'markdown-diff': textSpec('# Title\n\nbody', (c) => { const rows = T.diffLines(c.text, String(c.opts.other ?? '')); return { text: rows.map((r) => (r.type === 'same' ? '  ' : r.type === 'add' ? '+ ' : '- ') + r.text).join('\n') }; }, [f.area('other', 'Second markdown', '# Title\n\nnew body')]),
  'markdown-preview': textSpec('# Hello\n\n- one\n- two\n\n**bold**', async (c) => { const { marked } = await import('marked'); const html = await marked.parse(c.text); return { html, text: '' }; }),
  'markdown-to-html': textSpec('# Hello\n\n**bold** and `code`', async (c) => { const { marked } = await import('marked'); return { text: await marked.parse(c.text) }; }),
  'markdown-formatter': textSpec('#Title\n\ntext    with   spaces', async (c) => { const { marked } = await import('marked'); const html = await marked.parse(c.text); return { html, text: 'preview rendered on the right' }; }),
  'markdown-toc': textSpec('# One\n## Two\n## Three', (c) => { const heads = c.text.split('\n').filter((l) => /^#{1,6}\s/.test(l)).map((l) => { const level = l.match(/^#+/)![0].length; const title = l.replace(/^#+\s*/, ''); return '  '.repeat(level - 1) + '- [' + title + '](#' + T.slugify(title) + ')'; }); return { text: heads.join('\n') || 'No headings found' }; }),
  'markdown-link-extractor': textSpec('[a](https://a.com) and [b](https://b.io)', (c) => ({ text: [...c.text.matchAll(/\[([^\]]*)\]\(([^)]+)\)/g)].map((m) => m[1] + ' -> ' + m[2]).join('\n') || 'No links' })),
};
