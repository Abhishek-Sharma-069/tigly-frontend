import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const inbox = import.meta.env.VITE_CONTACT_EMAIL;
  return <main className="studio">
    <header><a href="#" className="brand">tigly<span>●</span></a><nav><a href="#work">Work</a><a href="#team">Team</a><a href="#contact">Contact ↗</a></nav></header>
    <section className="hero">
      <div><h1>Meet a<br/><em>stranger.</em></h1><p>Looking for an Omegle alternative? Meet a stranger for a one-to-one video chat in your browser.</p>
        <form className="join" onSubmit={e => {e.preventDefault(); if (name.trim()) navigate("/room?name=" + encodeURIComponent(name.trim()));}}>
          <label htmlFor="name">Your display name</label><div><input id="name" required pattern=".*\S.*" maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="What should we call you?" /><button className="action yellow">Start chatting ↗</button></div>
        </form></div>
      <div className="poster" aria-hidden="true"><div className="bubble first">Hi!</div><div className="bubble second">Hey.</div></div>
    </section>
    <section id="work"><h2>Design studies.</h2><div className="studies">{[
      ["↗", "The first hello", "From name to live video", "A short entry form leads straight into camera setup. Matching begins when both camera and microphone are ready."],
      ["⇄", "The next stranger", "One tap between rooms", "Skip closes the current call while keeping your camera preview and mute settings ready for the next conversation."]
    ].map(([mark,title,summary,body]) => <details key={title}><summary><span className="study-art" aria-hidden="true">{mark}</span><strong>{title}</strong><span>{summary} +</span></summary><p>{body}</p></details>)}</div></section>
    <section id="team"><h2>Behind the room.</h2><div className="roles"><article><h3>Design</h3><p>The entry screen, motion, and controls you reach for mid-call.</p></article><article><h3>Engineering</h3><p>The matchmaking, signaling, and media connections behind each hello.</p></article></div></section>
    <section id="contact"><h2>Get in touch.</h2>
      <a className="action" href="https://www.linkedin.com/in/abhishek-sharma-069-i/">Abhishek Sharma on LinkedIn ↗</a>
      <form onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      window.location.href = "mailto:" + encodeURIComponent(inbox) + "?subject=Tigly%20feedback&body=" + encodeURIComponent(String(data.get("message")) + "\n\nFrom " + data.get("email"));
    }}><label>Your email<input type="email" name="email" required /></label><label>Message<textarea name="message" required rows={3}/></label>
    <button className="action yellow" disabled={!inbox}>Open email draft ↗</button>{!inbox && <p>The studio inbox is currently unavailable.</p>}</form></section>
  </main>;
}
