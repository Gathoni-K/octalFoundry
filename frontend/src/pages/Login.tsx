import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // adjust to your actual router
import { signIn } from "../lib/authClient";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const result = await signIn(email, password);

    setLoading(false);

    if (!result.success) {
      alert(result.errorMessage ?? "Login failed. Please try again.");
      return;
    }

    navigate("/dashboard"); // adjust to your actual post-login route
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      <div className="w-1/2 bg-white flex flex-col justify-center px-12 py-16">
        <h1 className="text-4xl font-bold text-gray-900 mb-6">Welcome Back Scholar.</h1>
        <p className="text-lg text-gray-700 mb-8">
          Reclaim your focus with high-end tools built for professional-grade
          productivity and industrial-strength results.
        </p>
        <div className="flex space-x-8 text-gray-600">
          <div><p className="text-2xl font-bold">25k+</p><p>Active Scholars</p></div>
          <div><p className="text-2xl font-bold">98%</p><p>Focus Increase</p></div>
        </div>
      </div>

      <div className="w-1/2 flex items-center justify-center bg-gray-50">
        <form onSubmit={handleSubmit} className="bg-white shadow-lg rounded-lg p-10 w-96">
          <h2 className="text-2xl font-semibold mb-6">Log in to your account</h2>

          <input
            type="email"
            placeholder="Academic Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full mb-4 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full mb-6 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 text-white py-2 rounded hover:bg-orange-600 transition disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Log In"}
          </button>

          <p className="mt-4 text-sm text-gray-600">
            Don't have an account?{" "}
            <a href="/signup" className="text-orange-500 hover:underline">Sign up</a>
          </p>

          {/* OAuth buttons left as-is, non-functional — deferred, matches earlier decision on Google/Outlook sync */}
          <div className="mt-6">
            <button type="button" className="w-full mb-3 border py-2 rounded hover:bg-gray-100" disabled>
              Continue with Google
            </button>
            <button type="button" className="w-full border py-2 rounded hover:bg-gray-100" disabled>
              Continue with Edu ID
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;