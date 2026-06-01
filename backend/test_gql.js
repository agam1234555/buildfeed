import 'dotenv/config';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const query = `
{
  user(login: "jain-vansh") {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
`;
fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    'Authorization': `bearer ${GITHUB_TOKEN}`,
    'Content-Type': 'application/json',
    'User-Agent': 'BuildFeed-Test'
  },
  body: JSON.stringify({ query })
}).then(r => r.json()).then(d => {
  console.log(JSON.stringify(d).slice(0, 500));
}).catch(console.error);
