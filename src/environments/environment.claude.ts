// Used by Claude Code's own copy of the app (`ng serve --configuration claude --port 4300`),
// which runs next to the developer's copy (4200 → IIS Express 44384) and talks to its own API copy on 7201.
export const environment = {
  production: false,
  apiUrl: 'https://localhost:7201/api',
  rootUrl: 'https://localhost:7201/'
};
