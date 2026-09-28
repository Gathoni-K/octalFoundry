import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // adjust to your actual router
import { signIn } from "../lib/authClient";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

          <div className="relative w-full mb-6">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 pr-10 border rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 transition"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7s4-7 9-7a9.96 9.96 0 015.657 1.757M15 12a3 3 0 11-6 0 3 3 0 016 0zm2.121-5.121L4.929 19.07" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>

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