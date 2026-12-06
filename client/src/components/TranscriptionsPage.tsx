// FR-30: Transcription monitoring page
// FR-52: Added TranscriptionProgressBar for project-wide status
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getSocket } from '../hooks/useSocket';
import { OpenFolderButton } from './shared';
import { TranscriptModal } from './TranscriptModal';
import { TranscriptionProgressBar } from './TranscriptionProgressBar';
import { QUERY_KEYS } from '../constants/queryKeys';
import { API_URL } from '../config';
import { formatDuration, formatFileSize } from '../utils/formatting';
import { useConfig, useCancelTranscription } from '../hooks/useApi';
import {
  activeCancelState,
  pass2CancelState,
  FLIHUB_QUEUE_CANCEL,
  type CancelState,
} from '../utils/transcriptionCancel';
import type { TranscriptionsResponse, QueryTranscript } from '../../../shared/types';
import { usePolledQuery } from '../hooks/usePolledQuery';

export function TranscriptionsPage() {
  const queryClient = useQueryClient();
  const [streamingText, setStreamingText] = useState('');
  const [viewingTranscript, setViewingTranscript] = useState<string | null>(null);

  // Get active project
  const { data: config } = useConfig();
  const activeProject = config?.activeProject;

  // Fetch transcription state (jobs)
  const { data, refetch } = usePolledQuery<TranscriptionsResponse>({
    queryKey: QUERY_KEYS.transcriptions,
    queryFn: async (init) => {
      const res = await fetch(`${API_URL}/api/transcriptions`, init);
      return res.json();
    },
    pollMs: 5000, // Fallback polling
  });

  // Fetch transcript files for active project
  const { data: transcriptsData } = usePolledQuery<{
    success: boolean;
    transcripts: QueryTranscript[];
  }>({
    queryKey: ['project-transcripts', activeProject],
    queryFn: async (init) => {
      if (!activeProject) return { success: true, transcripts: [] };
      const res = await fetch(`${API_URL}/api/query/projects/${activeProject}/transcripts`, init);
      return res.json();
    },
    enabled: !!activeProject,
    pollMs: 10000, // Refresh every 10s
  });

  // Listen for socket events
  useEffect(() => {
    const socket = getSocket();

    const handleProgress = ({ text }: { jobId: string; text: string }) => {
      setStreamingText((prev) => prev + text);
    };

    const handleComplete = () => {
      setStreamingText('');
      refetch();
      // Also invalidate recordings to update status badges
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.recordings });
      // FR-52: Invalidate project stats to update progress bar
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.projects });
      // Invalidate project transcripts to update the list
      queryClient.invalidateQueries({ queryKey: ['project-transcripts', activeProject] });
    };

    const handleError = () => {
      setStreamingText('');
      refetch();
    };

    const handleStarted = () => {
      setStreamingText('');
      refetch();
    };

    const handleQueued = () => {
      refetch();
    };

    socket.on('transcription:progress', handleProgress);
    socket.on('transcription:complete', handleComplete);
    socket.on('transcription:error', handleError);
    socket.on('transcription:started', handleStarted);
    socket.on('transcription:queued', handleQueued);

    return () => {
      socket.off('transcription:progress', handleProgress);
      socket.off('transcription:complete', handleComplete);
      socket.off('transcription:error', handleError);
      socket.off('transcription:started', handleStarted);
      socket.off('transcription:queued', handleQueued);
    };
  }, [refetch, queryClient, activeProject]);

  const { active, queue, recent } = data || { active: null, queue: [], recent: [] };
  const pass2 = data?.pass2 ?? [];
  const transcripts = transcriptsData?.transcripts || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Transcriptions</h2>
        <OpenFolderButton folder="transcripts" label="Transcripts" />
      </div>

      {/* FR-52: Progress bar at top of page */}
      <TranscriptionProgressBar transcriptionData={data} />

      {/* Transcript Files for Active Project */}
      {activeProject && (
        <section>
          <h3 className="text-sm font-medium text-warm-muted mb-2">
            PROJECT TRANSCRIPTS
            <span className="text-warm-muted ml-1">
              ({activeProject}) {transcripts.length > 0 && `- ${transcripts.length} files`}
            </span>
          </h3>
          {transcripts.length === 0 ? (
            <div className="bg-surface border rounded-lg p-4 text-center text-warm-muted">
              <p className="text-sm">No transcripts yet</p>
              <p className="text-xs text-warm-muted mt-1">
                Transcripts will appear here after you rename recordings
              </p>
            </div>
          ) : (
            <div className="bg-surface border rounded-lg divide-y">
              {transcripts.map((transcript) => (
                <div
                  key={transcript.filename}
                  className="p-3 flex items-center justify-between hover:bg-surface-hover"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <span className="font-mono text-sm text-blue-600">
                      {transcript.chapter}-{transcript.sequence}
                    </span>
                    <span className="text-sm text-warm-secondary">{transcript.name}</span>
                    <span className="text-xs text-warm-muted">{formatFileSize(transcript.size)}</span>
                  </div>
                  {transcript.preview && (
                    <div className="text-xs text-warm-muted italic max-w-md truncate ml-4">
                      {transcript.preview}
                    </div>
                  )}
                  <button
                    onClick={() =>
                      setViewingTranscript(transcript.filename.replace('.txt', '.mov'))
                    }
                    className="text-xs text-blue-600 hover:text-blue-700 px-2 py-1 hover:bg-blue-50 rounded ml-3"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Active transcription */}
      {active && (
        <section>
          <h3 className="text-sm font-medium text-warm-muted mb-2">ACTIVE</h3>
          <div className="border rounded-lg p-4 bg-blue-50">
            <div className="flex items-center gap-3 mb-2">
              <span className="animate-pulse text-blue-600">&#9679;</span>
              <span className="font-medium">{active.videoFilename}</span>
              <span className="font-mono text-sm text-warm-muted">
                {formatDuration(active.duration)}
              </span>
              <span className="text-sm text-warm-muted">
                {active.size ? formatFileSize(active.size) : '-'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-warm-muted mb-3">
              <span>
                Started{' '}
                {active.startedAt ? new Date(active.startedAt).toLocaleTimeString() : 'just now'}
                {active.flitools && (
                  <span className="ml-2">
                    · FliTools: {active.flitools.status}
                    {active.flitools.phase ? ` (${active.flitools.phase})` : ''}
                  </span>
                )}
              </span>
              <CancelButton jobId={active.jobId} label={active.videoFilename} state={activeCancelState(active.flitools)} />
            </div>
            <div className="bg-surface rounded border p-3 max-h-48 overflow-y-auto font-mono text-sm whitespace-pre-wrap">
              {streamingText || active.streamedText || 'Processing...'}
              <span className="animate-pulse ml-0.5 text-blue-600">|</span>
            </div>
          </div>
        </section>
      )}

      {/* Queue */}
      {queue.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-warm-muted mb-2">
            QUEUE <span className="text-warm-muted">({queue.length} pending)</span>
          </h3>
          <div className="bg-surface border rounded-lg divide-y">
            {queue.map((job, index) => (
              <div key={job.jobId} className="p-3 flex items-center gap-3">
                <span className="text-warm-muted text-sm w-6">{index + 1}.</span>
                <span className="font-mono text-sm">{job.videoFilename}</span>
                <span className="font-mono text-sm text-warm-muted">
                  {formatDuration(job.duration)}
                </span>
                <span className="text-sm text-warm-muted">
                  {job.size ? formatFileSize(job.size) : '-'}
                </span>
                <span className="ml-auto">
                  <CancelButton jobId={job.jobId} label={job.videoFilename} state={FLIHUB_QUEUE_CANCEL} />
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FliTools' high-quality pass 2 (edit-grade), still queued or running there */}
      {pass2.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-warm-muted mb-2">
            HIGH-QUALITY PASS IN FLITOOLS <span className="text-warm-muted">({pass2.length})</span>
          </h3>
          <div className="bg-surface border rounded-lg divide-y">
            {pass2.map((job) => (
              <div key={job.jobId} className="p-3 flex items-center gap-3">
                <span className="font-mono text-sm">{job.videoFilename}</span>
                <span className="text-xs text-warm-muted">
                  {job.status}
                  {job.phase ? ` — ${job.phase}` : ''}
                </span>
                <span className="ml-auto">
                  <CancelButton jobId={job.jobId} label={`${job.videoFilename} (pass 2)`} state={pass2CancelState(job)} />
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent */}
      {recent.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-warm-muted mb-2">RECENT</h3>
          <div className="bg-surface border rounded-lg divide-y">
            {recent.map((job) => (
              <div key={job.jobId} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <StatusIcon status={job.status} />
                  <span className="font-mono text-sm">{job.videoFilename}</span>
                  <span className="font-mono text-sm text-warm-muted">
                    {formatDuration(job.duration)}
                  </span>
                  <span className="text-sm text-warm-muted">
                    {job.size ? formatFileSize(job.size) : '-'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {job.status === 'complete' && (
                    <button
                      onClick={() => setViewingTranscript(job.videoFilename)}
                      className="text-xs text-blue-600 hover:text-blue-700 px-2 py-1 hover:bg-blue-50 rounded"
                    >
                      View
                    </button>
                  )}
                  {job.status === 'error' && job.error && (
                    <span className="text-xs text-red-500" title={job.error}>
                      {job.error.length > 30 ? job.error.slice(0, 30) + '...' : job.error}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Transcript Modal */}
      {viewingTranscript && (
        <TranscriptModal filename={viewingTranscript} onClose={() => setViewingTranscript(null)} />
      )}
    </div>
  );
}

/** Cancel for one job. Disabled (with the reason beside it) when FliTools can't cancel it. */
function CancelButton({ jobId, label, state }: { jobId: string; label: string; state: CancelState }) {
  const cancel = useCancelTranscription();
  if (!state.can) {
    return (
      <span className="text-xs text-warm-muted" title={state.why} data-testid="cancel-disabled">
        <button disabled className="px-2 py-1 rounded border opacity-40 cursor-not-allowed mr-2">
          Cancel
        </button>
        {state.why}
      </span>
    );
  }
  return (
    <button
      title={state.why}
      disabled={cancel.isPending}
      onClick={() =>
        cancel.mutate(jobId, {
          onSuccess: (r) => {
            if (r.cancelled) toast.success(r.message ?? `Cancelled ${label}`);
            else toast.error(`${label}: not cancelled — ${r.reason ?? 'no reason given'}`);
          },
        })
      }
      className="text-xs text-red-600 hover:text-red-700 px-2 py-1 border border-red-200 hover:bg-red-50 rounded disabled:opacity-50"
    >
      {cancel.isPending ? 'Cancelling…' : 'Cancel'}
    </button>
  );
}

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'complete':
      return <span className="text-green-500">&#10003;</span>;
    case 'error':
      return <span className="text-red-500">&#10005;</span>;
    default:
      return <span className="text-warm-muted">&#9675;</span>;
  }
}
