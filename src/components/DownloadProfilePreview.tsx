import avatar from "@/assets/demo-bud-leo.jpg";
import cover from "@/assets/demo-afterglow-cover.jpg";

/** Public, fictional fixture: never reads account or presence data. */
export function DownloadProfilePreview() {
  return <div className="landing-profile-preview">
    <header><span>‹</span><span>FICTIONAL DEMO</span></header>
    <div className="landing-profile-identity">
      <img src={avatar} alt="Fictional listener Leo Vale" width={96} height={96} />
      <h3>Leo Vale</h3><p>@leovale</p>
      <span className="landing-profile-online">● Online · listening now</span>
      <p className="landing-profile-bio">Night drives, clean basslines.</p>
    </div>
    <h4>Playing on Cadence</h4>
    <div className="landing-profile-activity">
      <p className="landing-profile-online">LISTENING TO CADENCE</p>
      <div><img src={cover} alt="Afterglow artwork" width={64} height={64} /><span><strong>Afterglow</strong><small>Leo Vale · Night Signals</small><small>Playing now</small></span></div>
      <progress value={97} max={238} aria-label="1 minute 37 seconds of 3 minutes 58 seconds" /><p className="landing-profile-times"><span>1:37</span><span>3:58</span></p>
    </div>
    <div className="landing-profile-stats"><span><strong>284,920</strong><small>SCORE</small></span><span><strong>42</strong><small>DAY STREAK</small></span><span><strong>96%</strong><small>TASTE</small></span></div>
    <h4>Song of the day</h4><div className="landing-profile-song"><img src={cover} alt="" width={56} height={56} /><span><strong>Afterglow</strong><small>Leo Vale</small></span></div>
  </div>;
}