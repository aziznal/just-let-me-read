// The inline-import plugin turns each `import sql from "./migration.sql"` in
// database/migrations/migrations.js into the file's text, so the migrations ship inside the bundle.
// Docs: https://orm.drizzle.team/docs/connect-expo-sqlite
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [["inline-import", { extensions: [".sql"] }]],
  };
};
