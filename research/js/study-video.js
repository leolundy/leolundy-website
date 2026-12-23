/* Optional study video: no third-party connection until the visitor chooses to watch. */
document.querySelectorAll(".video-host").forEach(host => {
 const link=host.querySelector(".video-play");
 if(!link || !/^[A-Za-z0-9_-]{11}$/.test(host.dataset.videoId)) return;
 link.addEventListener("click",event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
  event.preventDefault();
  const frame=document.createElement("iframe");
  frame.title="Study video on YouTube";
  frame.src="https://www.youtube-nocookie.com/embed/"+host.dataset.videoId;
  frame.allow="encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen=true;
  frame.referrerPolicy="strict-origin-when-cross-origin";
  host.replaceChildren(frame);
  frame.focus();
 });
});
