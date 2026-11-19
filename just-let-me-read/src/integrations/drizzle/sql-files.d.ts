// babel.config.js inlines each imported .sql file as its text.
declare module "*.sql" {
  const sql: string;
  export default sql;
}
