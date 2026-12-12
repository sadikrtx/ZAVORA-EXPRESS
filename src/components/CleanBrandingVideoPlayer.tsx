import React, { useState } from 'react';
import { detectAndSanitizeVideoSource, CleanVideoSourceType } from '../utils/businessRules';
import { Play, Volume2, VolumeX, Maximize2, Video, AlertCircle } from 'lucide-react';

interface CleanBrandingVideoPlayerProps {
  videoUrl?: string | null;
  videoSource?: string | null;
  title?: string;
  posterImage?: string;
  aspectRatio?: 'video' | 'vertical' | 'square';
  autoPlay?: boolean;
  className?: string;
}

export const CleanBrandingVideoPlayer: React.FC<CleanBrandingVideoPlayerProps> = ({
  videoUrl,
  videoSource,
  title = 'Product Video Showcase',
  posterImage,
  aspectRatio = 'video',
  autoPlay = false,
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(true);

  if (!videoUrl || !videoUrl.trim()) {
    return null;
  }

  const videoInfo = detectAndSanitizeVideoSource(videoUrl);
  if (!videoInfo.isValid && !videoUrl.startsWith('http')) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
        <AlertCircle className="w-5 h-5 mx-auto mb-1 text-slate-400" />
        ভিডিও লোড করা সম্ভব হয়নি। সঠিক ইউটিউব, গুগল ড্রাইভ, টিকটক বা ফেসবুক লিংক প্রদান করুন।
      </div>
    );
  }

  const aspectClass =
    aspectRatio === 'vertical'
      ? 'aspect-[9/16] max-w-sm mx-auto'
      : aspectRatio === 'square'
      ? 'aspect-square'
      : 'aspect-video';

  const embedUrl = videoInfo.cleanEmbedUrl || videoUrl;
  const sourceType = (videoSource || videoInfo.sourceType) as CleanVideoSourceType;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-black shadow-lg border border-slate-800 ${aspectClass} ${className}`}
      data-testid="clean-video-player-container"
    >
      {/* Platform Badge - Clean Minimalist indicator */}
      <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-medium text-white/90">
        <Video className="w-3 h-3 text-indigo-400" />
        <span>
          {sourceType === 'YOUTUBE'
            ? 'HD Video'
            : sourceType === 'GOOGLE_DRIVE'
            ? 'Cloud Media'
            : sourceType === 'TIKTOK'
            ? 'Shorts Reel'
            : sourceType === 'FACEBOOK'
            ? 'Video Clip'
            : 'Product Clip'}
        </span>
      </div>

      {/* Direct MP4 / HTML5 Video */}
      {sourceType === 'DIRECT' ? (
        <video
          src={videoUrl}
          poster={posterImage}
          controls
          playsInline
          muted={isMuted}
          autoPlay={autoPlay}
          className="w-full h-full object-cover"
        />
      ) : sourceType === 'GOOGLE_DRIVE' ? (
        // Google Drive Clean Iframe with overflow masking to hide standard drive chrome, title bar, and pop-out
        <div className="relative w-full h-full overflow-hidden bg-black select-none">
          <iframe
            src={embedUrl}
            title={title}
            className="w-full h-[calc(100%+60px)] -mt-[56px] border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
          <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-black/80 to-transparent pointer-events-none" />
        </div>
      ) : sourceType === 'YOUTUBE' ? (
        // YouTube No-Cookie Minimalist Embed without intrusive logos/watermarks
        <div className="relative w-full h-full">
          <iframe
            src={`${embedUrl}${autoPlay ? '&autoplay=1' : ''}`}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : sourceType === 'TIKTOK' ? (
        // TikTok sanitized embed frame
        <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
          <iframe
            src={embedUrl}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        // Facebook / Generic Clean Embed
        <div className="relative w-full h-full">
          <iframe
            src={embedUrl}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
};
