import { RequirementType } from '../../types';

export interface TaxonomyMeta {
  type: RequirementType;
  parent?: string;
  isFoundational?: boolean;
  isAdvanced?: boolean;
  cluster?: string;
}

export const REQUIREMENT_TAXONOMY: Record<string, TaxonomyMeta> = {
  // Parent Skills
  'SQL': { type: 'Parent Skill', parent: undefined, cluster: 'sql' },
  'Python': { type: 'Parent Skill', parent: undefined, cluster: 'python' },
  'Git': { type: 'Parent Skill', parent: undefined, cluster: 'git' },
  'REST APIs': { type: 'Parent Skill', parent: undefined, cluster: 'rest_api' },
  'REST API': { type: 'Parent Skill', parent: undefined, cluster: 'rest_api' },
  'Pandas': { type: 'Parent Skill', parent: 'Python', cluster: 'pandas' },
  'Spark': { type: 'Parent Skill', parent: undefined, cluster: 'spark' },
  'PySpark': { type: 'Parent Skill', parent: 'Spark', cluster: 'spark' },
  'Databricks': { type: 'Parent Skill', parent: undefined, cluster: 'databricks' },
  'Power BI': { type: 'Parent Skill', parent: undefined, cluster: 'power_bi' },
  'Azure': { type: 'Parent Skill', parent: undefined, cluster: 'azure' },
  'Cloud exposure': { type: 'Preferred Skill', parent: 'Cloud Platforms', cluster: 'cloud' },

  // SQL Children
  'SQL fundamentals': { type: 'Child Concept', parent: 'SQL', isFoundational: true, cluster: 'sql' },
  'Joins': { type: 'Child Concept', parent: 'SQL', isFoundational: false, cluster: 'sql' },
  'GROUP BY': { type: 'Child Concept', parent: 'SQL', isFoundational: false, cluster: 'sql' },
  'Subqueries': { type: 'Child Concept', parent: 'SQL', isFoundational: false, cluster: 'sql' },
  'Window functions': { type: 'Child Concept', parent: 'SQL', isFoundational: false, isAdvanced: true, cluster: 'sql' },
  'NULL handling': { type: 'Child Concept', parent: 'SQL', isFoundational: false, cluster: 'sql' },

  // Python & Data Processing Children
  'Python basics': { type: 'Child Concept', parent: 'Python', isFoundational: true, cluster: 'python' },
  'Reading CSV/JSON': { type: 'Child Concept', parent: 'Python', isFoundational: false, cluster: 'python' },
  'JSON parsing': { type: 'Child Concept', parent: 'Python', isFoundational: false, cluster: 'python' },
  'DataFrames': { type: 'Child Concept', parent: 'Pandas', isFoundational: true, cluster: 'pandas' },

  // REST API Children
  'Calling REST APIs': { type: 'Child Concept', parent: 'REST APIs', isFoundational: false, cluster: 'rest_api' },
  'REST API handling': { type: 'Child Concept', parent: 'REST APIs', isFoundational: false, cluster: 'rest_api' },
  'Pagination handling': { type: 'Child Concept', parent: 'REST APIs', isFoundational: false, cluster: 'rest_api' },
  'OData': { type: 'Child Concept', parent: 'REST APIs', isFoundational: false, isAdvanced: true, cluster: 'rest_api' },

  // Git Children
  'Branching and committing': { type: 'Child Concept', parent: 'Git', isFoundational: true, cluster: 'git' },
  'Pull requests': { type: 'Child Concept', parent: 'Git', isFoundational: true, cluster: 'git' },
  'Merge conflict resolution': { type: 'Child Concept', parent: 'Git', isFoundational: false, cluster: 'git' },

  // Data Modelling & Architecture
  'Data modelling basics': { type: 'Child Concept', parent: 'Data Modelling', isFoundational: true, cluster: 'data_modelling' },
  'Fact vs dimension tables': { type: 'Child Concept', parent: 'Data Modelling', isFoundational: false, isAdvanced: true, cluster: 'data_modelling' },
  'Star schema': { type: 'Child Concept', parent: 'Data Modelling', isFoundational: false, isAdvanced: true, cluster: 'data_modelling' },

  // Medallion & Lakehouse
  'Bronze/Silver/Gold medallion architecture': { type: 'Child Concept', parent: 'Medallion Architecture', isFoundational: false, isAdvanced: true, cluster: 'medallion' },
  'Medallion architecture': { type: 'Domain Concept', parent: 'Medallion Architecture', cluster: 'medallion' },
  'Bronze/Silver/Gold layers': { type: 'Domain Concept', parent: 'Medallion Architecture', cluster: 'medallion' },
  'Lakehouse concepts': { type: 'Domain Concept', parent: 'Lakehouse', cluster: 'lakehouse' },

  // Data Quality
  'Data quality': { type: 'Domain Concept', parent: 'Data Quality', cluster: 'data_quality' },
  'Data quality awareness': { type: 'Preferred Skill', parent: 'Data Quality', cluster: 'data_quality' },
  'Handling duplicates': { type: 'Child Concept', parent: 'Data Quality', cluster: 'data_quality' },
  'Schema changes': { type: 'Child Concept', parent: 'Data Quality', isAdvanced: true, cluster: 'data_quality' },
  'Late-arriving data': { type: 'Child Concept', parent: 'Data Quality', isAdvanced: true, cluster: 'data_quality' },

  // Spark / Databricks / Azure Tools
  'Spark / PySpark': { type: 'Preferred Skill', parent: 'Spark', cluster: 'spark' },
  'Databricks Notebooks': { type: 'Tool', parent: 'Databricks', cluster: 'databricks' },
  'Delta tables': { type: 'Child Concept', parent: 'Databricks', isAdvanced: true, cluster: 'databricks' },
  'Job scheduling': { type: 'Preferred Skill', parent: 'Data Engineering', cluster: 'data_engineering' },
  'Power BI basics': { type: 'Preferred Skill', parent: 'Power BI', cluster: 'power_bi' },
  'Power BI Data Modelling': { type: 'Preferred Skill', parent: 'Power BI', cluster: 'power_bi' },
  'Azure SQL': { type: 'Tool', parent: 'Azure', cluster: 'azure' },
  'Azure DevOps': { type: 'Tool', parent: 'Azure', cluster: 'azure' },
  'ADF (Azure Data Factory)': { type: 'Tool', parent: 'Azure', cluster: 'azure' },
  'ADLS Gen2 (Azure Data Lake Storage Gen2)': { type: 'Tool', parent: 'Azure', cluster: 'azure' },
  'CI/CD': { type: 'Domain Concept', parent: 'DevOps', cluster: 'devops' },

  // Soft Skills
  'Methodical debugging approach': { type: 'Soft Skill', parent: 'Problem Solving', cluster: 'debugging' },
  'Problem-solving': { type: 'Soft Skill', parent: undefined, cluster: 'soft' },
};
