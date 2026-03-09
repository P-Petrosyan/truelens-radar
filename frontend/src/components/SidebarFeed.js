import { useMemo, useState } from 'react';
import { voteForVideo } from '../services/api';

function formatDate(value) {
  if (!value) return 'Unknown time';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

export default function SidebarFeed({
  events,
  user,
  authToken,
  collapsed,
  onToggleCollapse,
  onSelectEvent,
  onRequireAuth,
  onVoteUpdated,
}) {
  const [previewEventId, setPreviewEventId] = useState(null);
  const [voteLoadingEventId, setVoteLoadingEventId] = useState(null);
  const [voteError, setVoteError] = useState('');
  const [voteOverrides, setVoteOverrides] = useState({});

  const canVote = Boolean(user && authToken);

  const resolvedEvents = useMemo(() => {
    return events.map((event) => ({
      ...event,
      votes_summary: voteOverrides[event.event_id] || event.votes_summary,
    }));
  }, [events, voteOverrides]);

  const handleVote = async (event, voteType) => {
    setVoteError('');

    if (!event.first_video_id) {
      setVoteError('This event has no linked video for voting yet.');
      return;
    }

    if (!canVote) {
      onRequireAuth?.('login');
      return;
    }

    setVoteLoadingEventId(event.event_id);

    try {
      const response = await voteForVideo(event.first_video_id, voteType, authToken);
      const counts = response?.data?.counts || { real: 0, fake: 0, unsure: 0 };

      setVoteOverrides((prev) => ({
        ...prev,
        [event.event_id]: {
          real: Number(counts.real || 0),
          fake: Number(counts.fake || 0),
          unsure: Number(counts.unsure || 0),
        },
      }));

      onVoteUpdated?.(event.event_id, counts);
    } catch (requestError) {
      setVoteError(requestError.message || 'Unable to submit vote from preview.');
    } finally {
      setVoteLoadingEventId(null);
    }
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <button className="sidebar-toggle" onClick={onToggleCollapse} type="button">
        {collapsed ? 'Open Feed' : 'Collapse'}
      </button>

      {!collapsed && (
        <div className="sidebar-content">
          <h2>Latest Events</h2>

          {resolvedEvents.length === 0 && <p className="muted">No events available.</p>}
          {voteError && <p className="form-error">{voteError}</p>}

          <ul className="event-list">
            {resolvedEvents.map((event) => (
              <li key={event.event_id}>
                <article className="event-card">
                  <button className="event-open-button" type="button" onClick={() => onSelectEvent(event)}>
                    {event.first_video_thumbnail ? (
                      <img src={event.first_video_thumbnail} alt={event.title} className="event-thumb" />
                    ) : (
                      <div className="event-thumb placeholder">No thumbnail</div>
                    )}
                    <div className="event-meta">
                      <strong>{event.title || 'Untitled event'}</strong>
                      <span>Videos: {event.number_of_videos_in_event}</span>
                      <span>
                        Votes R/F/U: {event.votes_summary?.real || 0}/{event.votes_summary?.fake || 0}/
                        {event.votes_summary?.unsure || 0}
                      </span>
                      <span>{formatDate(event.created_at)}</span>
                    </div>
                  </button>

                  <div className="event-card-actions">
                    <button
                      type="button"
                      onClick={() => setPreviewEventId((prev) => (prev === event.event_id ? null : event.event_id))}
                    >
                      {previewEventId === event.event_id ? 'Hide Preview' : 'Preview'}
                    </button>
                    <button type="button" onClick={() => handleVote(event, 'real')} disabled={voteLoadingEventId === event.event_id}>
                      Real
                    </button>
                    <button type="button" onClick={() => handleVote(event, 'fake')} disabled={voteLoadingEventId === event.event_id}>
                      Fake
                    </button>
                    <button type="button" onClick={() => handleVote(event, 'unsure')} disabled={voteLoadingEventId === event.event_id}>
                      Unsure
                    </button>
                  </div>

                  {previewEventId === event.event_id && (
                    <div className="event-preview">
                      {event.first_video_url ? (
                        <video controls className="event-preview-video" src={event.first_video_url} />
                      ) : (
                        <p className="muted">Preview video unavailable for this event.</p>
                      )}
                      {!canVote && (
                        <p className="muted small">
                          Login required to vote from preview.{' '}
                          <button type="button" className="link-button" onClick={() => onRequireAuth?.('login')}>
                            Login
                          </button>
                        </p>
                      )}
                    </div>
                  )}
                </article>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
