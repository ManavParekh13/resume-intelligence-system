/**
 * Controlled Technical Canonical Synonyms & Aliases Map
 * Resolves common naming variations without over-normalizing unrelated terms.
 */
export const TECHNICAL_ALIAS_MAP: Record<string, string[]> = {
  // Languages & Foundations
  'c++': ['c++', 'cpp'],
  'c#': ['c#', 'csharp'],
  '.net': ['.net', 'dotnet'],
  'golang': ['golang', 'go'],
  'go': ['golang', 'go'],
  'rust': ['rust', 'rust lang', 'rustlang'],
  'rust lang': ['rust', 'rust lang', 'rustlang'],
  'python': ['python', 'python3', 'python 3'],
  'python basics': ['python', 'python basics', 'pandas', 'scripting'],
  'sql': ['sql', 'rdbms', 'relational database', 'queries', 'mysql', 'postgresql', 'sqlite'],
  'sql fundamentals': ['sql', 'sql fundamentals', 'rdbms', 'relational database', 'queries', 'mysql', 'postgresql', 'sqlite'],
  'joins': ['joins', 'join', 'inner join', 'left join', 'outer join'],
  'group by': ['group by', 'groupby', 'aggregations', 'aggregation', 'aggregation pipelines'],
  'subqueries': ['subqueries', 'subquery', 'nested query'],
  'window functions': ['window functions', 'window function', 'analytic function', 'row_number', 'rank', 'dense_rank', 'over ('],
  'null handling': ['null handling', 'handling null', 'null values', 'coalesce', 'ifnull'],
  'javascript': ['javascript', 'js'],
  'typescript': ['typescript', 'ts'],

  // Frameworks & Libraries
  'node.js': ['node.js', 'nodejs', 'node'],
  'next.js': ['next.js', 'nextjs'],
  'react': ['react', 'react.js', 'reactjs'],
  'vue': ['vue', 'vue.js', 'vuejs'],
  'fastapi': ['fastapi', 'rest api', 'rest apis'],
  'express': ['express', 'express.js', 'expressjs'],
  'pandas': ['pandas', 'dataframes', 'dataframe'],
  'dataframes': ['dataframes', 'dataframe', 'pandas'],
  'numpy': ['numpy'],
  'scikit-learn': ['scikit-learn', 'sklearn', 'machine learning'],

  // Databases & Storage
  'postgresql': ['postgresql', 'postgres', 'psql'],
  'mongodb': ['mongodb', 'mongo', 'nosql'],
  'redis': ['redis', 'caching', 'cache'],

  // APIs & Architecture
  'rest': ['rest', 'rest api', 'rest apis', 'restful api', 'restful apis', 'restful api design'],
  'rest api': ['rest api', 'rest apis', 'restful api', 'restful apis', 'restful api design', 'fastapi'],
  'rest apis': ['rest api', 'rest apis', 'restful api', 'restful apis', 'restful api design', 'fastapi'],
  'calling rest apis': ['calling rest apis', 'consume rest apis', 'consuming rest apis', 'rest api', 'rest apis', 'restful api', 'api sources', 'api endpoints'],
  'rest api handling': ['rest api handling', 'rest api', 'rest apis', 'restful api', 'fastapi'],
  'reading csv/json': ['reading csv/json', 'read csv', 'reading csv', 'reading json', 'csv/json', 'json', 'structured datasets', 'structured data', 'tabular'],
  'json parsing': ['json parsing', 'parsing json', 'json', 'threat intelligence records'],
  'pagination handling': ['pagination handling', 'pagination', 'paginated'],
  'api pagination': ['pagination', 'paginated', 'filtering logic'],
  'data quality': ['data quality', 'data quality anomalies', 'data integrity', 'validation', 'data cleaning', 'eda', 'exploratory data analysis'],
  'data quality awareness': ['data quality awareness', 'data quality', 'data quality anomalies', 'data integrity', 'validation', 'data cleaning', 'eda', 'exploratory data analysis'],
  'handling duplicates': ['handling duplicates', 'deduplication', 'preventing redundant', 'duplicate'],
  'data modelling basics': ['data modelling basics', 'data model', 'data modelling', 'schema', 'relational model', 'normalization', 'indexes', 'database systems'],

  // Tools, Cloud & DevOps
  'git': ['git', 'github', 'gitlab', 'version control'],
  'branching and committing': ['branching and committing', 'branching', 'committing', 'git', 'github', 'version control', 'pull requests'],
  'pull requests': ['pull requests', 'pull request', 'pr', 'prs'],
  'merge conflict resolution': ['merge conflict resolution', 'merge conflicts', 'conflict resolution'],
  'ci/cd': ['ci/cd', 'cicd', 'ci cd'],
  'aws lambda': ['aws lambda', 'lambda'],
  'docker': ['docker', 'containerization', 'containers'],
  'kubernetes': ['kubernetes', 'k8s'],
  'cloud exposure': ['cloud exposure', 'cloud', 'gcp', 'google cloud', 'google cloud platform', 'google cloud platform (gcp)', 'aws', 'azure', 'docker'],
  'cloud': ['cloud', 'gcp', 'google cloud', 'aws', 'azure'],
  'gcp': ['gcp', 'google cloud', 'google cloud platform', 'google cloud platform (gcp)'],
};

/**
 * Safe matching for tokens including C++, C#, .NET, Node.js, etc.
 */
export function matchesTermWithAliases(text: string, term: string, aliasMap: Record<string, string[]> = TECHNICAL_ALIAS_MAP): boolean {
  const lowerText = text.toLowerCase();
  const lowerTerm = term.toLowerCase().trim();

  const aliases = aliasMap[lowerTerm] || [lowerTerm];

  for (const alias of aliases) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    let pattern: RegExp;
    if (alias.startsWith('.')) {
      pattern = new RegExp(`(?:^|[\\s(,;:])${escaped}(?=[\\s),;:]|$)`, 'i');
    } else if (/[+#]$/.test(alias)) {
      pattern = new RegExp(`(?:^|[\\s(,;:])${escaped}(?=[\\s),;:]|$)`, 'i');
    } else {
      pattern = new RegExp(`\\b${escaped}\\b`, 'i');
    }

    if (pattern.test(lowerText)) {
      return true;
    }
  }

  return false;
}
