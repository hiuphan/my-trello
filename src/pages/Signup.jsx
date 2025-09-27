import React, { useState } from "react";
import { signup } from "../api";

export default function Signup() {
  const [email, setEmail] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      await signup(email);
      alert("Verification code sent to your email!");
    } catch (err) {
      alert("Error signing up");
    }
  };

  return (
    <div>
      <h2>Signup</h2>
      <form onSubmit={handleSignup}>
        <input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required />
        <button type="submit">Signup</button>
      </form>
    </div>
  );
}
