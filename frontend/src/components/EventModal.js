import { useEffect, useState } from 'react';
import { addVideoComment, getVideoDetails, voteForVideo } from '../services/api';

function formatDate(value) {
  if (!value) return 'Unknown time';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

function formatPrecision(value) {
  if (!value) return 'Unknown';

  if (value === 'exact') return 'Exact';
  if (value === 'approximate') return 'Approximate';
  if (value === 'city') return 'City level';

  return String(value);
}

export default function EventModal({ event, user, authToken, onRequireAuth, onClose }) {
  const [videoDetails, setVideoDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [voting, setVoting] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [commentText, setCommentText] = useState('');

  const videoId = event?.first_video_id || null;

  useEffect(() => {
    let mounted = true;

    async function loadDetails() {
      if (!event || !videoId) {
        setVideoDetails(null);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const details = await getVideoDetails(videoId);
        if (mounted) {
          setVideoDetails(details);
        }
      } catch (requestError) {
        if (mounted) {
          setError(requestError.message || 'Failed to load video details.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadDetails();

    return () => {
      mounted = false;
    };
  }, [event, videoId]);

  if (!event) {
    return null;
  }

  const title = videoDetails?.title || event.title || 'Untitled event';
  const description = videoDetails?.description || event.description || 'No description provided yet.';
  const categoryName = videoDetails?.category?.name || 'Uncategorized';
  const uploadedAt = videoDetails?.created_at || event.start_time || event.created_at;
  const videoUrl = videoDetails?.video_url || event.first_video_url || event.video_url || null;
  const thumbnailUrl = videoDetails?.thumbnail_url || event.first_video_thumbnail || null;
  const locationPrecision = formatPrecision(videoDetails?.location?.precision);
  const votes = videoDetails?.votes || event.votes_summary || { real: 0, fake: 0, unsure: 0 };
  const comments = (() => {
    const list = Array.isArray(videoDetails?.comments) ? [...videoDetails.comments] : [];
    return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  })();

  const canInteract = Boolean(authToken && user && videoId);

  async function refreshDetails() {
    if (!videoId) {
      return;
    }

    const details = await getVideoDetails(videoId);
    setVideoDetails(details);
  }

  const handleVote = async (voteType) => {
    setActionError('');

    if (!canInteract) {
      onRequireAuth?.('login');
      return;
    }

    setVoting(true);

    try {
      await voteForVideo(videoId, voteType, authToken);
      await refreshDetails();
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to submit vote.');
    } finally {
      setVoting(false);
    }
  };

  const handleCommentSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    setActionError('');

    const nextComment = commentText.trim();
    if (!nextComment) {
      return;
    }

    if (!canInteract) {
      onRequireAuth?.('login');
      return;
    }

    setCommenting(true);

    try {
      await addVideoComment(videoId, nextComment, authToken);
      setCommentText('');
      await refreshDetails();
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to post comment.');
    } finally {
      setCommenting(false);
    }
  };

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="close-button" type="button" onClick={onClose}>
          Close
        </button>

        <div className="event-header">
          <div className="event-header-main">
            <h3>{title}</h3>
            <p className="event-description">{description}</p>
            <p className="event-category-line">
              <strong>Category:</strong> {categoryName}
            </p>
          </div>
        </div>

        {loading && <p className="muted">Loading event details…</p>}
        {error && <p className="form-error">{error}</p>}

        <div className="event-main-grid">
          <div className="event-video-pane">
            {videoUrl ? (
              <video controls className="video-element" src={videoUrl} poster={thumbnailUrl || undefined} />
            ) : (
              <div className="video-preview placeholder">No video source available.</div>
            )}
          </div>

          <aside className="event-side-pane">
            <div className="event-side-meta">
              <strong>Date uploaded</strong>
              <span>{formatDate(uploadedAt)}</span>
            </div>

            <h4>Votes (R/F/U)</h4>
            <div className="vote-summary-row">
              {votes.real} / {votes.fake} / {votes.unsure}
            </div>

            <div className="vote-actions">
              <button type="button" onClick={() => handleVote('real')} disabled={voting}>
                Vote Real
              </button>
              <button type="button" onClick={() => handleVote('fake')} disabled={voting}>
                Vote Fake
              </button>
              <button type="button" onClick={() => handleVote('unsure')} disabled={voting}>
                Vote Unsure
              </button>
            </div>

            <div className="event-side-meta">
              <strong>Approx. location</strong>
              <span>
                {event.average_latitude?.toFixed?.(4)}, {event.average_longitude?.toFixed?.(4)}
              </span>
            </div>
            <div className="event-side-meta">
              <strong>Location precision</strong>
              <span>{locationPrecision}</span>
            </div>
            <div className="event-side-meta">
              <strong>Event window</strong>
              <span>{formatDate(event.start_time)}</span>
              <span>{formatDate(event.end_time)}</span>
            </div>
          </aside>
        </div>

        {actionError && <p className="form-error">{actionError}</p>}

        <section className="event-comments">
          <div className="event-comments-header">
            <h4>{comments.length} Comments</h4>
          </div>

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <input
              type="text"
              value={commentText}
              placeholder="Add a comment..."
              onChange={(inputEvent) => setCommentText(inputEvent.target.value)}
            />
            <button type="submit" disabled={commenting}>
              {commenting ? 'Posting...' : 'Comment'}
            </button>
          </form>

          {!canInteract && (
            <p className="muted small">
              Login is required to vote and comment.{' '}
              <button type="button" className="link-button" onClick={() => onRequireAuth?.('login')}>
                Login
              </button>
            </p>
          )}

          <div className="comments-list">
            {comments.length === 0 && <p className="muted">No comments yet.</p>}

            {comments.map((comment) => (
              <article className="comment-item" key={comment.id}>
                <div className="comment-avatar">{comment.user.username?.[0]?.toUpperCase?.() || 'A'}</div>
                <div className="comment-body">
                  <div className="comment-head">
                    <strong>@{comment.user.username || 'anonymous'}</strong>
                    <span>{formatDate(comment.created_at)}</span>
                  </div>
                  <p>{comment.comment}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
