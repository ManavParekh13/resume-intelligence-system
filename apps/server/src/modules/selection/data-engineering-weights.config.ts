/**
 * Data Engineering Concepts & Weighting Configuration
 * 
 * Provides dedicated weighting for data-engineering concepts (ingestion, ETL/ELT,
 * pipelines, orchestration, data quality, data modelling, scheduling, warehouses/lakehouses)
 * so hands-on pipeline/ingestion work outranks generic analysis terms when the target role
 * is a Data Engineering position.
 */

export interface ConceptGroup {
  id: string;
  name: string;
  weight: number;
  terms: string[];
}

export interface DataEngineeringWeightsConfig {
  /** Boost added per matched concept group */
  conceptGroupWeight: number;
  /** Maximum cumulative bonus for data engineering concepts (uncapped or generous ceiling) */
  maxConceptScore: number;
  /** Role keywords indicating target role is a data engineering position */
  dataEngineeringRoleKeywords: string[];
  /** Core data engineering concept definitions */
  conceptGroups: ConceptGroup[];
}

export const DATA_ENGINEERING_WEIGHTS_CONFIG: DataEngineeringWeightsConfig = {
  conceptGroupWeight: 12,
  maxConceptScore: 50,
  dataEngineeringRoleKeywords: [
    'data engineer',
    'data engineering',
    'pipeline engineer',
    'etl developer',
    'big data engineer',
    'analytics engineer',
    'data platform engineer',
    'data infrastructure',
  ],
  conceptGroups: [
    {
      id: 'ingestion',
      name: 'Data Ingestion & Streaming',
      weight: 12,
      terms: [
        'ingestion',
        'ingest',
        'ingesting',
        'streaming ingestion',
        'batch ingestion',
        'cdc',
        'change data capture',
        'kafka',
        'kinesis',
        'pub/sub',
        'event stream',
        'data collection',
      ],
    },
    {
      id: 'etl_elt',
      name: 'ETL / ELT & Data Pipelines',
      weight: 14,
      terms: [
        'etl',
        'elt',
        'extract transform load',
        'pipeline',
        'pipelines',
        'data pipeline',
        'data pipelines',
        'data processing',
        'batch processing',
        'stream processing',
        'data transformation',
      ],
    },
    {
      id: 'orchestration',
      name: 'Orchestration & Workflow Scheduling',
      weight: 12,
      terms: [
        'orchestration',
        'orchestrate',
        'airflow',
        'dag',
        'dags',
        'prefect',
        'dagster',
        'workflow',
        'workflows',
        'scheduler',
        'scheduling',
        'cron',
        'luigi',
        'dataflow',
      ],
    },
    {
      id: 'data_quality',
      name: 'Data Quality & Validation',
      weight: 10,
      terms: [
        'data quality',
        'data validation',
        'great expectations',
        'deequ',
        'schema validation',
        'reconciliation',
        'idempotency',
        'idempotent',
        'anomaly detection',
        'data integrity',
      ],
    },
    {
      id: 'data_modelling',
      name: 'Data Modelling & Schema Design',
      weight: 12,
      terms: [
        'data modelling',
        'data modeling',
        'dimensional modeling',
        'dimensional modelling',
        'star schema',
        'snowflake schema',
        'fact table',
        'dimension table',
        'slowly changing dimensions',
        'scd',
        'normalization',
        'denormalization',
      ],
    },
    {
      id: 'warehouses_lakehouses',
      name: 'Data Warehousing & Lakehouses',
      weight: 12,
      terms: [
        'data warehouse',
        'lakehouse',
        'data lake',
        'snowflake',
        'bigquery',
        'redshift',
        'databricks',
        'delta lake',
        'iceberg',
        'hudi',
        'clickhouse',
      ],
    },
  ],
};

/**
 * Checks whether a given JD represents a Data Engineering position.
 */
export function isDataEngineeringJD(roleTitle?: string, responsibilities: string[] = []): boolean {
  const combined = [roleTitle || '', ...responsibilities].join(' ').toLowerCase();
  return DATA_ENGINEERING_WEIGHTS_CONFIG.dataEngineeringRoleKeywords.some((kw) =>
    combined.includes(kw)
  ) || (combined.includes('data') && (combined.includes('pipeline') || combined.includes('etl') || combined.includes('ingestion')));
}
