import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: keeping sample data.'); process.exit(0); }
const query = `query($u:String!){user(login:$u){
 followers{totalCount} issues{totalCount} pullRequests{totalCount}
 contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
 repositories(first:100,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC,orderBy:{field:PUSHED_AT,direction:DESC}){totalCount nodes{
  name url description stargazerCount primaryLanguage{name}
  repositoryTopics(first:3){nodes{topic{name}}}
  languages(first:10){edges{size node{name}}}}}}}`;
const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `bearer ${token}` }, body: JSON.stringify({ query, variables: { u: cfg.username } }) });
const json = await res.json();
if (!res.ok || json.errors) { console.error(json.errors ?? json); process.exit(1); }
const u = json.data.user, c = u.contributionsCollection, repos = u.repositories.nodes;
const languages = {};
for (const r of repos) for (const e of r.languages.edges) languages[e.node.name] = (languages[e.node.name] || 0) + e.size;
const data = {
  commits: c.totalCommitContributions, prs: u.pullRequests.totalCount, issues: u.issues.totalCount,
  stars: repos.reduce((a, r) => a + r.stargazerCount, 0), repos: u.repositories.totalCount, followers: u.followers.totalCount,
  total: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => ({ date: d.date, n: d.contributionCount }))),
  languages,
  top: repos.filter(r => r.name !== cfg.username).sort((a, b) => b.stargazerCount - a.stargazerCount).slice(0, 4)
    .map(r => ({ name: r.name, link: r.url, text: r.description || '', language: r.primaryLanguage?.name || '', tags: r.repositoryTopics.nodes.map(t => t.topic.name) }))
};
fs.mkdirSync(new URL('./data/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('./data/github.json', import.meta.url), JSON.stringify(data));
