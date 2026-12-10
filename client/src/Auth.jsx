import { useState } from "react";
import { AUTH_URL } from "./config";

const Auth = ({ onAuth }) => {

    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        try {
            const res = await fetch(`${AUTH_URL}/${isLogin ? "login" : "register"}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, phone, password })
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.message || "Something went wrong");
                return;
            }

            if (isLogin) {
                onAuth(data.token);
            } else {
                setIsLogin(true);
                setError("Registered! Now log in.")
            }
        } catch (error) {
            setError("Server not reachable");
        }
    }

    return (
        <div>
            <form onSubmit={handleSubmit}>
                <h2>{isLogin ? "Login" : "Register"}</h2>

                {!isLogin && (
                    <input
                        type="text"
                        placeholder="Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                )}
                {!isLogin && (
                    <input
                        type="tel"
                        inputMode={numeric}
                        placeholder="Phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />
                )}
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                {error && <p className="error">{error}</p>}

                <button type="submit">{isLogin ? "Login" : "Register"}</button>
                <p onClick={() => setIsLogin(!isLogin)}>
                    {isLogin ? "New here? Register" : "Have an account? Login"}
                </p>
            </form>
        </div>
    )
}

export default Auth
