// Render both public profile pages from one local snapshot of DsLiner/dsliner.github.io.
// This script reads data only. It never runs code from the homepage or contacts GitHub.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

const [, , directory, mode = '--check'] = process.argv;
if (!directory || !['--check', '--write'].includes(mode)) {
  throw Error('Usage: node render.mjs ../dsliner.github.io [--check|--write]');
}
const load = name => JSON.parse(readFileSync(resolve(directory, name), 'utf8'));
const {projects, publications, intellectualProperty:{patents, software}} = load('content.json');
const locales = {en: load('locales/en.json'), ko: load('locales/ko.json')};
const home = 'https://dsliner.github.io/';
const github = 'https://github.com/DsLiner/';
const readme = lang => lang === 'ko' ? 'README.ko.md' : 'README.md';
const repoLink = (repo, lang) => github + repo + '/blob/main/' + readme(lang);
const thesis = publications.find(p => p.url?.endsWith('/200000746083'));
const highlights = [
  {
    doi: '10.1109/ACCESS.2025.3600862',
    en: 'We designed AI agents for warship simulations used in combat analysis and training.',
    ko: '함정 전투 시뮬레이션에서 에이전트가 상황에 맞는 행동을 학습하도록 설계했습니다.'
  },
  {
    doi: '10.1109/ICCVW69036.2025.00439',
    en: 'We used preference optimization to help multimodal models answer in the language the user requested.',
    ko: '멀티모달 모델이 사용자가 요청한 언어로 답하도록 선호도 최적화 방법을 연구했습니다.'
  }
];
const papers = highlights.map(item => {
  const paper = publications.find(p => p.doi === item.doi);
  if (!paper) throw Error('Review selected paper ' + item.doi);
  return {item, paper};
});
if (thesis?.type !== 'thesis' || !Number.isInteger(thesis.year)) throw Error('Check dissertation');
const folders = new Set(projects.map(p => p.folder));
if (!folders.has('ai-briefing') || !folders.has('diskcargo') || folders.size !== projects.length) {
  throw Error('Review project links before publishing');
}
function text(value) {
  if (typeof value !== 'string' || !value.trim() || /[\r\n]/.test(value)) throw Error('Missing or multiline label');
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\[\]*`]/g, '\\$&');
}
function url(value) {
  const parsed = new URL(value);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw Error('Check public link');
  return parsed.href.replaceAll('(', '%28').replaceAll(')', '%29');
}
const link = (label, href) => '[' + text(label) + '](' + url(href) + ')';
const hash = value => createHash('sha256').update(value).digest('hex');

// Use only credits from the named work. The source review happens before data entry.
const isKim = name => typeof name === 'string' && /^(김현근|Hyun-?geun Kim|Kim Hyun-?geun)$/i.test(name);
function checkCredits(names, id) {
  if (!Array.isArray(names) || names.some(name => typeof name !== 'string' || !name.trim()) ||
      names.filter(isKim).length !== 1) throw Error('Check named credit for ' + id);
}
for (const p of patents) checkCredits(p.inventors, p.application);
for (const s of software) {
  checkCredits(s.contributors, s.number);
  const source = new URL(s.creditUrl);
  if (source.protocol !== 'https:' || source.username || source.password) throw Error('Check public credits for ' + s.number);
  if (s.creditType === 'coauthor' && (source.origin !== 'https://www.cros.or.kr' ||
      source.searchParams.get('regId') !== s.number || s.contributors.length < 2)) {
    throw Error('Check co-author registration for ' + s.number);
  }
}

function ipLabels(lang) {
  const t = locales[lang].ip;
  const {counts, nav, title, patentsOnly} = t;
  const coauthors = software.every(s => s.creditType === 'coauthor');
  const count = (type, n) => counts[type][n === 1 ? 0 : 1].replace('{n}', String(n));
  const types = patents.map(p => p.grant ? 'grant' : p.decision ? 'decision' : 'publication');
  return {
    nav:software.length ? nav : patentsOnly,
    work:coauthors ? t.work : t.contributions,
    softwareNote:coauthors ? t.softwareNote : t.contributionsNote,
    title:software.length ? title : patentsOnly,
    patents:['grant','decision','publication'].filter(type => types.includes(type))
      .map(type => count(type, types.filter(t => t === type).length)).join(' · '),
    software:count('software', software.length)
  };
}

function profile(lang) {
  const ko = lang === 'ko';
  const t = locales[lang];
  const local = v => typeof v === 'string' ? v : v?.message ? t[v.message] : v?.[lang];
  const suffix = ko ? 'ko/' : '';
  const site = home + suffix;
  const labels = ipLabels(lang);
  const nav = [
    ...Object.keys(locales).map(c => c === lang ? '**' + text(t.language) + '**' : link(locales[c].language, repoLink('DsLiner', c))),
    link(t.readme.home, site),
    link(t.publications, site + '#publications'),
    link(labels.nav, site + '#ip')
  ];
  const sources = [
    link('Google Scholar', 'https://scholar.google.com/citations?user=rq7bsrAAAAAJ&hl=' + lang),
    link('ORCID', 'https://orcid.org/0000-0002-9688-3199'),
    link(t.rssLabel, home + (ko ? 'rss.ko.xml' : 'rss.xml'))
  ];
  const projectURL = p => url(p.url ? p.url[lang] : home + p.folder + '/' + suffix);
  const briefing = projectURL(projects.find(p => p.folder === 'ai-briefing'));
  const guide = path => new URL(path + '?lang=' + lang, briefing).href;
  const projectsMD = projects.map(p => {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(p.folder)) throw Error('Invalid project folder');
    const name = local(p.name);
    const href = projectURL(p);
    const status = p.status ? ' · ' + text(local(p.status)) : '';
    if (p.githubId) {
      if (href !== github + name) throw Error('Check GitHub project link');
      const label = value => text(value).replace(/[_~]/g, '\\$&');
      return '### [' + label(name) + '](' + href + ') · GitHub\n\n' + label(local(p.description));
    }
    const art = home + p.folder + '/assets/card-' + lang + '.webp';
    const thumbnail = '<a href="' + href.replaceAll('&', '&amp;') + '"><img align="right" width="22%" src="' + art + '" alt="' + text(name).replaceAll('"', '&quot;') + '"></a>';
    const lines = [thumbnail, '### ' + link(name, href) + status, text(local(p.description))];
    if (p.folder === 'ai-briefing') {
      const question = ko ? '기존 에이전트를 뜯어고치지 않고도 학습시킬 수 있을까?' : 'Can an existing agent learn from rewards without a complete rewrite?';
      lines.push('**Agent Lightning** · ' + link(question, guide('/paper/2508.03680')));
      lines.push(link(ko ? '브리핑 소스 코드' : 'Briefing source code', repoLink('research-briefing-papers', lang)) +
        ' · ' + link(t.topicsFeed, new URL(ko ? '/rss.xml' : '/rss.en.xml', briefing).href));
    }
    if (p.folder === 'diskcargo') lines.push(link(t.disk.engine, repoLink('DiskCargo-engine', lang)));
    return lines.join('\n\n') + '<br clear="all">';
  });
  if (papers.some(({paper}) => !Number.isInteger(paper.year))) throw Error('Check publication dates');
  const topics = Object.entries(t.topics).map(([id, label]) => link(label, guide('/topics/' + encodeURIComponent(id))));
  const research = papers.map(({item, paper}) => {
    const title = link(local(paper.title), 'https://doi.org/' + paper.doi);
    return '- ' + title + '<br>\n  *' + text(local(paper.venue)) + ' · ' + paper.year + '*<br>\n  ' + text(item[lang]);
  });
  const intro = ko ? '시뮬레이션 속 에이전트가 상황에 맞는 행동을 스스로 선택하도록 강화학습을 활용합니다.' :
    'I use reinforcement learning to teach agents how to make decisions in simulations.';
  const patentList = patents.map(p => {
    if (!/^10-\d{4}-\d{7}$/.test(p.application)) throw Error('Check patent number');
    const state = p.grant ? t.ip.grant : p.decision ? t.ip.decision : t.ip.publication;
    const year = (p.registered || p.decision || p.published).slice(0,4);
    return '- ' + text(year + ' · ' + state) + ' · ' + link(local(p.title), site + '#patent-' + p.application);
  });
  const softwareList = software.map(s => {
    if (!/^C-\d{4}-\d{6}$/.test(s.number)) throw Error('Check software registration');
    if (s.creditType === 'coauthor') {
      const authors = s.contributors.map(name => isKim(name) ? '**' + text(name) + '**' : text(name));
      return '- ' + link(local(s.title), site + '#software-' + s.number) + ' · ' + text(s.registered) +
        ' · ' + link(s.number, s.creditUrl) + '<br>\n  ' + text(t.ip.coauthors) + ' · ' + authors.join(', ');
    }
    const owner = text(local(s.owner)) + (s.nameChange ? ' → ' + text(local(s.nameChange.name)) +
      ' (' + text(t.ip.nameChange) + ' ' + text(s.nameChange.date) + ')' : '');
    return '- ' + link(local(s.title), site + '#software-' + s.number) + ' · ' + owner +
      '<br>\n  ' + text(local(s.role));
  });
  const output = [
    '# ' + (ko ? '김현근' : 'Hyun-geun Kim (김현근)') + ' · ' + link('Ph.D.', thesis.url),
    nav.join(' · '),
    '**' + text(t.intro) + '**',
    text(t.bio) + ' ' + intro,
    '## ' + link(t.projects, site + '#projects'),
    ...projectsMD,
    '**' + text(t.topicsHeading) + '**',
    topics.join(' · '),
    '## ' + text(t.publications),
    sources.join(' · '),
    research.join('\n\n'),
    link(local(thesis.title), thesis.url) + ' · ' + text(t.university) + ', Ph.D. (' + thesis.year + ')',
    link(ko ? '전체 연구 실적 ' + publications.length + '건 보기' : 'View all ' + publications.length + ' publications', site + '#publications'),
    '## ' + link(labels.title, site + '#ip'),
    '**' + text(t.ip.heading) + '** · ' + link(labels.patents, site + '#patents'),
    '<details>\n<summary>' + text(ko ? '특허 목록 보기' : 'View patent records') + '</summary>\n\n' +
      patentList.join('\n') + '\n\n</details>',
    ...(softwareList.length ? [
      '**' + text(labels.work) + '** · ' + link(labels.software, site + '#copyrights'),
      text(labels.softwareNote),
      softwareList.join('\n')
    ] : [])
  ].join('\n\n') + '\n';
  return output + '\n<!-- Generated by render.mjs · ' + hash(output) + ' -->\n';
}

// Validate both languages before writing either one. Preserve unreviewed edits.
const pages = Object.keys(locales).map(lang => {
  const path = new URL(readme(lang), import.meta.url);
  const next = profile(lang);
  const prev = existsSync(path) ? readFileSync(path, 'utf8') : null;
  if (prev !== null && prev !== next) {
    const match = /\n<!-- Generated by render\.mjs · ([a-f0-9]{64}) -->\n$/.exec(prev);
    if (!match || hash(prev.slice(0, match.index)) !== match[1]) throw Error('Review manual changes to ' + readme(lang));
  }
  return {path, next, changed: prev !== next};
});
for (const {path, next} of pages.filter(p => p.changed)) {
  if (mode === '--write') writeFileSync(path, next);
  else process.exitCode = 1;
  console.log(mode === '--write' ? 'Updated' : 'Out of date', path.pathname.split('/').pop());
}
