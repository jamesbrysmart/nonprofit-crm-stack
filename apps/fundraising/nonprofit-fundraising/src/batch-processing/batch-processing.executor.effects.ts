import type {
  FailedWriteback,
  RetryableWriteback,
  SuccessfulWriteback,
} from './batch-processing.executor.support';

export const finalizeBatchExecutionMetrics = ({
  successfulWritebacks,
  failedWritebacks,
  metrics,
}: {
  successfulWritebacks: SuccessfulWriteback[];
  failedWritebacks: (FailedWriteback | RetryableWriteback)[];
  metrics: {
    batchPathProcessed: number;
    batchPathFailed: number;
    rowFallbackProcessed: number;
    rowFallbackFailed: number;
  };
}) => {
  metrics.batchPathProcessed = successfulWritebacks.filter(
    (writeback) => writeback.executionPath === 'BATCH',
  ).length;
  metrics.batchPathFailed = failedWritebacks.filter(
    (writeback) => writeback.executionPath === 'BATCH',
  ).length;
  metrics.rowFallbackProcessed = successfulWritebacks.filter(
    (writeback) => writeback.executionPath === 'ROW_FALLBACK',
  ).length;
  metrics.rowFallbackFailed = failedWritebacks.filter(
    (writeback) => writeback.executionPath === 'ROW_FALLBACK',
  ).length;
};
