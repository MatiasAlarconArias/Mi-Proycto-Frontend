import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./FormLogin.css";
import Logo from "../../img/logo.webp";

export default function FormLogin() {
  const navigate = useNavigate();
  const [remember, setRemember] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Completa todos los campos.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || data.message || "Credenciales incorrectas.");
        return;
      }

      const token = data.data?.token ?? data.token;
      const user  = data.data?.user  ?? data.user;

      // Limpiar ambos storages antes de guardar para evitar conflictos con sesiones anteriores
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("token", token);
      if (user) storage.setItem("user", JSON.stringify(user));

      navigate("/dashboard");
    } catch {
      setError("No se pudo conectar al servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-root">
      <div className="login-card">
        <div className="logo-row">
          <img src={Logo} alt="SelfHR" className="login-logo" />
          <div className="logo-divider" />
          <span className="logo-label">Portal RRHH</span>
        </div>

        <h1>Bienvenido</h1>
        <p className="login-subtitle">Ingresa a tu cuenta para continuar</p>

        <div className="login-fields">
          <div className="login-field">
            <label htmlFor="email">Correo</label>
            <input
              id="email"
              type="email"
              placeholder="nombre@empresa.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="login-field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>
        </div>

        {error && <p className="login-error">{error}</p>}

        <div className="login-options">
          <label className="remember-wrap">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span className="custom-check" />
            <span className="remember-label">Recordarme</span>
          </label>
          <Link to="/recuperar-contrasena/codigo" className="forgot-link">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <button className="btn-login" onClick={handleLogin} disabled={loading}>
          {loading ? "Ingresando..." : "Iniciar sesión"}
        </button>

        <div className="login-card-footer">
          ¿Necesitas ayuda? <a href="#">Contacta a RRHH</a>
        </div>
      </div>
    </div>
  );
}
