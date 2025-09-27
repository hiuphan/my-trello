import React, { useState } from "react";
import { signin } from "../api";

export default function Login({ setToken }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await signin(email, code);
      setToken(res.data.accessToken);
      localStorage.setItem("token", res.data.accessToken);
      alert("Logged in successfully!");
    } catch (err) {
      alert("Invalid email or code");
    }
  };

  return (
    <div>
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required />
        <input type="text" placeholder="Verification Code" value={code} onChange={e=>setCode(e.target.value)} required />
        <button type="submit">Login</button>
      </form>
    </div>
  );
}
