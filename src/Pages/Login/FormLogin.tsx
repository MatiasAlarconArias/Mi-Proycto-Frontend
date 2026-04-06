import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./FormLogin.css";
import Logo from "../../img/logo.webp";

export default function FormLogin() {
  const navigate = useNavigate();
  const [remember, setRemember] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
            />
          </div>
        </div>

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
          <a href="#" className="forgot-link">
            ¿Olvidaste tu contraseña?
          </a>
        </div>

        <button className="btn-login" onClick={() => navigate("/dashboard")}>
          Iniciar sesión
        </button>

        <div className="login-card-footer">
          ¿Necesitas ayuda? <a href="#">Contacta a RRHH</a>
        </div>
      </div>
    </div>
  );
}