import type { StreamParser } from '@codemirror/language';

const KEYWORDS = new Set([
  // diagram markers & directives
  'startuml', 'enduml', 'startmindmap', 'endmindmap', 'startgantt', 'endgantt', 'startsalt', 'endsalt',
  'startjson', 'endjson', 'startyaml', 'endyaml', 'startwbs', 'endwbs', 'start', 'stop',
  'include', 'theme', 'pragma', 'define', 'procedure', 'function', 'variable', 'import',
  // declarations
  'actor', 'participant', 'boundary', 'control', 'entity', 'database', 'collections', 'queue', 'agent', 'artifact', 'card', 'cloud', 'component', 'file', 'folder', 'frame', 'hexagon', 'interface', 'node', 'package', 'rectangle', 'stack', 'storage', 'usecase',
  'class', 'abstract', 'enum', 'annotation', 'object', 'state', 'map', 'json', 'circle', 'diamond',
  // layout & style
  'title', 'header', 'footer', 'caption', 'legend', 'note', 'skinparam', 'hide', 'show', 'scale', 'left', 'right', 'top', 'bottom', 'center', 'together', 'direction', 'up', 'down', 'as', 'of', 'on', 'is', 'link', 'then', 'allowmixing', 'remove', 'restore',
  // control flow
  'if', 'else', 'elseif', 'endif', 'while', 'endwhile', 'repeat', 'backward', 'fork', 'again', 'endfork', 'forkagain', 'split', 'detach', 'kill', 'partition', 'swimlane', 'activity', 'group', 'ref', 'alt', 'opt', 'loop', 'par', 'break', 'critical', 'end',
  // sequence helpers
  'autonumber', 'activate', 'deactivate', 'create', 'destroy', 'return', 'box', 'newpage', 'delay', 'hnote', 'rnote', 'sprite',
  // gantt
  'project', 'starts', 'lasts', 'day', 'days', 'week', 'weeks', 'milestone', 'happens', 'saturday', 'sunday', 'closed', 'closed on', 'zoom', 'printscale',
  // boolean
  'true', 'false',
]);

const ARROW = /^(?:[<*o|])?(?:-{1,3}|\.{2,3}|={1,3})(?:left|right|up|down)?(?:[>|]{1,2}|\*|o|[<>])?/;

export const plantumlLanguage: StreamParser<Record<string, never>> = {
  name: 'plantuml',
  startState: () => ({}),
  token(stream) {
    if (stream.eatSpace()) return null;
    // single-line comment: ' ...
    if (stream.peek() === "'") { stream.skipToEnd(); return 'comment'; }
    // block comment: /' ... '/
    if (stream.match(/^\/'/)) {
      while (!stream.eol()) {
        if (stream.match(/^'\//)) return 'comment';
        stream.next();
      }
      return 'comment';
    }
    // directive / highlight / note keywords with a leading ! or #
    if (stream.match(/^![a-zA-Z_]+/)) return 'keyword';
    // quoted strings
    if (stream.peek() === '"') {
      stream.next();
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '"') break;
        if (ch === '\\') stream.next();
      }
      return 'string';
    }
    // arrows / relations (the PlantUML signature syntax): -->, ->>, ..>, <|--, *--, etc.
    if (/[-=.\-<>*|o]/.test(stream.peek() || '') && stream.match(ARROW)) {
      if (stream.current().length >= 2) return 'operator';
      stream.backUp(stream.current().length);
    }
    // @directives
    if (stream.peek() === '@') { stream.next(); while (/[a-zA-Z]/.test(stream.peek() || '')) stream.next(); return 'keyword'; }
    // hex colours
    if (stream.match(/^#[0-9a-fA-F]{3,8}\b/)) return 'atom';
    // numbers
    if (stream.match(/^[0-9]+(?:\.[0-9]+)?/)) return 'number';
    // words
    if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_'-]*/)) {
      const word = stream.current().toLowerCase();
      return KEYWORDS.has(word) ? 'keyword' : 'variable';
    }
    // braces & punctuation
    const ch = stream.next();
    if (ch === '{' || ch === '}' || ch === '[' || ch === ']' || ch === '(' || ch === ')') return 'bracket';
    if (ch === ':' || ch === ';' || ch === ',' || ch === '|') return 'punctuation';
    return null;
  },
};
