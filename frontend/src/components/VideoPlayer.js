import { useEffect, useState } from 'react';

export default function VideoPlayer({ event }) {
  const videos = event?.videos || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const fallbackVideoUrl = event?.first_video_url || event?.video_url || null;

  useEffect(() => {
    setActiveIndex(0);
  }, [event?.event_id]);

  if (!videos.length) {
    return (
      <section className="video-player-shell">
        {!fallbackVideoUrl && (
          <p className="muted">
            Inline multi-video playback is ready, but backend event-video list endpoint is not wired yet.
          </p>
        )}
        {fallbackVideoUrl && <video controls className="video-element" src={fallbackVideoUrl} />}
        {/*{event?.first_video_thumbnail && (*/}
        {/*  <img src={event.first_video_thumbnail} alt="Event preview" className="video-preview" />*/}
        {/*)}*/}
      </section>
    );
  }

  const activeVideo = videos[activeIndex];

  return (
    <section className="video-player-shell">
      <h4>Videos1</h4>

      <video controls className="video-element" src={activeVideo?.video_url} />

      <div className="video-list">
        {videos.map((video, index) => (
          <button key={video.id || `${video.title}-${index}`} type="button" onClick={() => setActiveIndex(index)}>
            {video.title || `Video ${index + 1}`}
          </button>
        ))}
      </div>
    </section>
  );
}
