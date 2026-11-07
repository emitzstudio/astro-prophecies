import { forwardRef, type VideoHTMLAttributes } from "react";

/**
 * The only way a <video> is shown on this site. It hides the browser's Download button and the
 * right-click menu, and turns off picture-in-picture and remote playback.
 * This stops casual saving; a file the browser can play can still be captured by a determined person.
 */
export const ProtectedVideo = forwardRef<HTMLVideoElement, VideoHTMLAttributes<HTMLVideoElement>>(function ProtectedVideo(props, ref) {
  return (
    <video
      ref={ref}
      playsInline
      controls
      {...props}
      controlsList="nodownload noremoteplayback"
      disablePictureInPicture
      disableRemotePlayback
      onContextMenu={(e) => { e.preventDefault(); props.onContextMenu?.(e); }}
      onDragStart={(e) => e.preventDefault()}
    />
  );
});
